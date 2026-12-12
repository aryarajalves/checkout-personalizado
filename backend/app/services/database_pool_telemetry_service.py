import os
import json
import threading
from datetime import datetime, timezone, timedelta
from typing import Dict, Any, List, Optional
import httpx
from sqlalchemy import event
from sqlalchemy.orm import Session

from app.core.logger import logger
from app.core.database import engine, SessionLocal
from app.models.system_telemetry import DatabasePoolSettings


BRT = timezone(timedelta(hours=-3))
_local = threading.local()


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def brasilia_now() -> datetime:
    return datetime.now(BRT)


class DatabasePoolTelemetry:
    """
    Rastreador em memória e despachante de alertas para a saturação do pool de conexões.
    Registra picos em tempo real no Horário de Brasília e notifica via Webhook quando o limite for ultrapassado.
    Utiliza cache em memória para configurações, evitando loops recursivos de conexões no PostgreSQL.
    """
    def __init__(self):
        self._lock = threading.Lock()
        self.peak_today_connections: int = 0
        self.peak_today_percent: float = 0.0
        self.peak_today_at: Optional[str] = None
        self.current_day: str = brasilia_now().strftime("%Y-%m-%d")
        self.hourly_peaks: Dict[str, Dict[str, Any]] = {} # "DD/MM/YYYY HH:00" -> stats
        self._is_listener_registered: bool = False
        self._cached_settings: Optional[Dict[str, Any]] = None
        self._is_checking_alert: bool = False

    def update_cached_settings(self, settings: DatabasePoolSettings):
        with self._lock:
            self._cached_settings = {
                "alert_threshold_percent": settings.alert_threshold_percent,
                "webhook_url": settings.webhook_url,
                "is_alert_enabled": settings.is_alert_enabled,
                "cooldown_minutes": settings.cooldown_minutes,
                "send_recovery_alert": settings.send_recovery_alert,
                "last_alert_sent_at": settings.last_alert_sent_at,
                "last_alert_status": settings.last_alert_status,
            }

    def reset_if_new_day(self):
        today = brasilia_now().strftime("%Y-%m-%d")
        if today != self.current_day:
            with self._lock:
                self.current_day = today
                self.peak_today_connections = 0
                self.peak_today_percent = 0.0
                self.peak_today_at = None

    def get_live_metrics(self) -> Dict[str, Any]:
        pool = getattr(engine, "pool", None)
        max_overflow = int(os.getenv("DB_MAX_OVERFLOW", "30"))
        if not pool or not hasattr(pool, "checkedout"):
            return {
                "is_supported": False,
                "pool_size": 20,
                "max_overflow": max_overflow,
                "total_capacity": 50,
                "checked_out": 0,
                "checked_in": 0,
                "overflow": 0,
                "usage_percent": 0.0,
                "status": "normal"
            }

        size = pool.size()
        checked_out = pool.checkedout()
        checked_in = pool.checkedin()
        overflow = getattr(pool, "overflow", lambda: 0)()
        total_capacity = size + max(max_overflow, 0)
        effective_capacity = total_capacity if total_capacity > 0 else 50
        usage_percent = round((checked_out / effective_capacity) * 100, 1)

        return {
            "is_supported": True,
            "pool_size": size,
            "max_overflow": max_overflow,
            "total_capacity": total_capacity,
            "checked_out": checked_out,
            "checked_in": checked_in,
            "overflow": overflow,
            "usage_percent": usage_percent,
            "status": "normal"
        }

    def record_usage(self, checked_out: int, pool_size: int):
        self.reset_if_new_day()
        max_overflow = int(os.getenv("DB_MAX_OVERFLOW", "30"))
        total_capacity = (pool_size if pool_size > 0 else 20) + max_overflow
        usage_percent = round((checked_out / total_capacity) * 100, 1)
        now_utc = utc_now()
        now_brt = brasilia_now()
        hour_key = now_brt.strftime("%d/%m/%Y %H:00")

        with self._lock:
            # Atualiza pico diário com horário de Brasília
            if checked_out > self.peak_today_connections:
                self.peak_today_connections = checked_out
                self.peak_today_percent = usage_percent
                self.peak_today_at = now_brt.strftime("%d/%m/%Y %H:%M:%S")

            # Atualiza pico horário (mantém últimas 24h)
            if hour_key not in self.hourly_peaks or checked_out > self.hourly_peaks[hour_key]["peak_connections"]:
                self.hourly_peaks[hour_key] = {
                    "hour": hour_key,
                    "peak_connections": checked_out,
                    "peak_percent": usage_percent,
                    "timestamp": now_brt.strftime("%H:%M:%S")
                }

            # Limpa horas com mais de 24 horas
            if len(self.hourly_peaks) > 24:
                sorted_keys = sorted(self.hourly_peaks.keys())
                for old_key in sorted_keys[:-24]:
                    self.hourly_peaks.pop(old_key, None)

        # Filtro em memória: NÃO abre thread nem consulta banco se a carga estiver normal
        cached = self._cached_settings
        if cached is not None:
            threshold = cached.get("alert_threshold_percent", 60)
            status = cached.get("last_alert_status", "normal")
            is_enabled = cached.get("is_alert_enabled", True)
            webhook_url = cached.get("webhook_url")

            if not is_enabled or not webhook_url:
                return

            needs_warning = usage_percent >= threshold
            needs_recovery = (status == "warning" and usage_percent <= max(threshold - 10, 20) and cached.get("send_recovery_alert", True))
            if not needs_warning and not needs_recovery:
                return

        # Garante que no máximo 1 thread de alerta execute por vez
        with self._lock:
            if self._is_checking_alert:
                return
            self._is_checking_alert = True

        threading.Thread(
            target=self._check_and_dispatch_alerts,
            args=(checked_out, total_capacity, usage_percent, now_utc),
            daemon=True
        ).start()

    def _check_and_dispatch_alerts(self, checked_out: int, pool_size: int, usage_percent: float, now: datetime):
        _local.in_telemetry_check = True
        db: Session = SessionLocal()
        try:
            settings = db.query(DatabasePoolSettings).filter(DatabasePoolSettings.id == 1).first()
            if not settings:
                return

            self.update_cached_settings(settings)
            if not settings.is_alert_enabled or not settings.webhook_url:
                return

            threshold = settings.alert_threshold_percent
            cooldown_delta = timedelta(minutes=settings.cooldown_minutes)

            # Caso 1: Uso ultrapassou o limiar de alerta configurado
            if usage_percent >= threshold:
                can_alert = True
                if settings.last_alert_sent_at:
                    last_sent = settings.last_alert_sent_at
                    if last_sent.tzinfo is None:
                        last_sent = last_sent.replace(tzinfo=timezone.utc)
                    if now - last_sent < cooldown_delta:
                        can_alert = False

                if can_alert:
                    payload = {
                        "event": "database_pool_warning",
                        "title": "⚠️ Alerta de Capacidade: Conexões do PostgreSQL",
                        "message": f"O pool de conexões atingiu {usage_percent}% ({checked_out} de {pool_size} ativas).",
                        "threshold_configured": threshold,
                        "current_usage_percent": usage_percent,
                        "active_connections": checked_out,
                        "pool_size": pool_size,
                        "max_overflow": int(os.getenv("DB_MAX_OVERFLOW", "30")),
                        "timestamp": now.isoformat(),
                        "recommendation": "Se o pico persistir, considere aumentar DB_POOL_SIZE no .env da VPS."
                    }
                    success = self._send_webhook(settings.webhook_url, payload)
                    if success:
                        settings.last_alert_sent_at = now
                        settings.last_alert_status = "warning"
                        db.commit()
                        self.update_cached_settings(settings)
                        logger.warning(f"[POOL TELEMETRY] Webhook de alerta enviado com sucesso: {usage_percent}% de uso.")

            # Caso 2: Uso normalizou (recuperado) após um estado de warning
            elif settings.last_alert_status == "warning" and settings.send_recovery_alert:
                # Normalizou quando cai pelo menos 10% abaixo do limiar ou abaixo de 30%
                recovery_threshold = max(threshold - 10, 20)
                if usage_percent <= recovery_threshold:
                    payload = {
                        "event": "database_pool_normalized",
                        "title": "✅ Tráfego Normalizado: Conexões do PostgreSQL",
                        "message": f"O uso do pool recuou para {usage_percent}% ({checked_out} de {pool_size} ativas).",
                        "threshold_configured": threshold,
                        "current_usage_percent": usage_percent,
                        "active_connections": checked_out,
                        "pool_size": pool_size,
                        "timestamp": now.isoformat(),
                        "recommendation": "O tráfego estabilizou e a capacidade do banco voltou aos níveis normais."
                    }
                    self._send_webhook(settings.webhook_url, payload)
                    settings.last_alert_status = "normal"
                    db.commit()
                    self.update_cached_settings(settings)
                    logger.info(f"[POOL TELEMETRY] Webhook de recuperação enviado com sucesso: pool normalizado em {usage_percent}%.")

        except Exception as e:
            logger.error(f"[POOL TELEMETRY] Erro ao processar alertas de saturação do pool: {e}")
        finally:
            try:
                db.rollback()
            except Exception:
                pass
            db.close()
            _local.in_telemetry_check = False
            with self._lock:
                self._is_checking_alert = False

    def _send_webhook(self, url: str, payload: Dict[str, Any]) -> bool:
        try:
            headers = {"Content-Type": "application/json", "User-Agent": "Checkout-Pool-Monitor/1.0"}
            with httpx.Client(timeout=5.0) as client:
                res = client.post(url, json=payload, headers=headers)
                return res.status_code in [200, 201, 202, 204]
        except Exception as e:
            logger.error(f"[POOL TELEMETRY] Falha ao disparar webhook para {url}: {e}")
            return False

    def test_webhook(self, url: str) -> Dict[str, Any]:
        """Dispara um webhook de teste instantâneo para validar a integração."""
        now = utc_now()
        live = self.get_live_metrics()
        payload = {
            "event": "database_pool_test",
            "title": "🧪 Teste de Webhook: Monitor de Banco de Dados",
            "message": "Seu webhook de monitoramento de conexões do PostgreSQL está conectado e funcionando perfeitamente!",
            "active_connections": live["checked_out"],
            "pool_size": live["pool_size"],
            "current_usage_percent": live["usage_percent"],
            "timestamp": now.isoformat(),
            "status": "success"
        }
        try:
            headers = {"Content-Type": "application/json", "User-Agent": "Checkout-Pool-Monitor/1.0"}
            with httpx.Client(timeout=5.0) as client:
                res = client.post(url, json=payload, headers=headers)
                if res.status_code in [200, 201, 202, 204]:
                    return {"success": True, "status_code": res.status_code, "message": "Webhook de teste entregue com sucesso!"}
                return {"success": False, "status_code": res.status_code, "message": f"O servidor de destino respondeu com status {res.status_code}."}
        except Exception as e:
            return {"success": False, "status_code": 0, "message": f"Falha na conexão: {str(e)}"}

    def register_listeners(self):
        """Registra os ouvintes nativos do SQLAlchemy apenas uma vez."""
        if self._is_listener_registered:
            return

        @event.listens_for(engine, "checkout")
        def on_checkout(dbapi_connection, connection_record, connection_proxy):
            if getattr(_local, "in_telemetry_check", False):
                return
            pool = getattr(engine, "pool", None)
            if pool and hasattr(pool, "checkedout"):
                self.record_usage(pool.checkedout(), pool.size())

        self._is_listener_registered = True
        logger.info("[POOL TELEMETRY] Ouvintes de checkout do SQLAlchemy registrados com sucesso.")


# Instância global Singleton
pool_telemetry = DatabasePoolTelemetry()


def get_pool_settings(db: Session) -> DatabasePoolSettings:
    settings = db.query(DatabasePoolSettings).filter(DatabasePoolSettings.id == 1).first()
    if not settings:
        settings = DatabasePoolSettings(
            id=1,
            alert_threshold_percent=60,
            is_alert_enabled=True,
            cooldown_minutes=15,
            send_recovery_alert=True,
            last_alert_status="normal"
        )
        db.add(settings)
        db.commit()
        db.refresh(settings)
    pool_telemetry.update_cached_settings(settings)
    return settings
