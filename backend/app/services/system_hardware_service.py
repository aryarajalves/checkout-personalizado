import os
import time
import threading
from datetime import datetime, timezone, timedelta
from typing import Dict, Any, Optional
import httpx
from sqlalchemy.orm import Session

from app.core.logger import logger
from app.core.database import SessionLocal
from app.models.system_telemetry import DatabasePoolSettings


BRT = timezone(timedelta(hours=-3))


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def brasilia_now() -> datetime:
    return datetime.now(BRT)


class SystemHardwareTelemetry:
    """
    Monitor de recursos de hardware em tempo real (Memória RAM e CPU da VPS e Contêiner).
    Rastreia picos de consumo das últimas 24h em Horário de Brasília e dispara alertas via Webhook.
    """
    def __init__(self):
        self._lock = threading.Lock()
        self.peak_today_ram_percent: float = 0.0
        self.peak_today_ram_used_gb: float = 0.0
        self.peak_today_ram_at: Optional[str] = None

        self.peak_today_cpu_percent: float = 0.0
        self.peak_today_cpu_at: Optional[str] = None

        self.current_day: str = brasilia_now().strftime("%Y-%m-%d")

    def reset_if_new_day(self):
        today = brasilia_now().strftime("%Y-%m-%d")
        if today != self.current_day:
            with self._lock:
                self.current_day = today
                self.peak_today_ram_percent = 0.0
                self.peak_today_ram_used_gb = 0.0
                self.peak_today_ram_at = None
                self.peak_today_cpu_percent = 0.0
                self.peak_today_cpu_at = None

    def get_ram_metrics(self) -> Dict[str, Any]:
        """Obtém métricas de memória RAM da máquina host (VPS) e do contêiner Docker."""
        total_gb = 8.0
        available_gb = 5.0
        used_gb = 3.0
        usage_percent = 37.5
        container_used_mb = 0.0

        if os.path.exists("/proc/meminfo"):
            try:
                mem_info = {}
                with open("/proc/meminfo", "r") as f:
                    for line in f:
                        parts = line.strip().split(":")
                        if len(parts) == 2:
                            key = parts[0].strip()
                            val = parts[1].strip().split()[0]
                            mem_info[key] = float(val)

                if "MemTotal" in mem_info and "MemAvailable" in mem_info:
                    mem_total_kb = mem_info["MemTotal"]
                    mem_avail_kb = mem_info["MemAvailable"]
                    mem_used_kb = mem_total_kb - mem_avail_kb

                    total_gb = round(mem_total_kb / (1024 * 1024), 2)
                    available_gb = round(mem_avail_kb / (1024 * 1024), 2)
                    used_gb = round(mem_used_kb / (1024 * 1024), 2)
                    usage_percent = round((mem_used_kb / mem_total_kb) * 100, 1)
            except Exception as e:
                logger.error(f"[HARDWARE MONITOR] Erro ao ler /proc/meminfo: {e}")

        # Uso do contêiner isolado (cgroups v2)
        if os.path.exists("/sys/fs/cgroup/memory.current"):
            try:
                with open("/sys/fs/cgroup/memory.current", "r") as f:
                    cgroup_bytes = float(f.read().strip())
                    container_used_mb = round(cgroup_bytes / (1024 * 1024), 1)
            except Exception:
                pass

        return {
            "total_gb": total_gb,
            "used_gb": used_gb,
            "available_gb": available_gb,
            "usage_percent": usage_percent,
            "container_used_mb": container_used_mb,
        }

    def get_cpu_metrics(self) -> Dict[str, Any]:
        """Calcula o percentual de uso de CPU e total de núcleos (vCPUs)."""
        cores = os.cpu_count() or 2
        usage_percent = 15.0

        if os.path.exists("/proc/stat"):
            try:
                def get_ticks():
                    with open("/proc/stat", "r") as f:
                        fields = [float(col) for col in f.readline().strip().split()[1:]]
                    # work = user + nice + system + irq + softirq + steal
                    work = fields[0] + fields[1] + fields[2] + fields[5] + fields[6] + fields[7]
                    return work, sum(fields)

                w1, t1 = get_ticks()
                time.sleep(0.08)
                w2, t2 = get_ticks()
                delta_total = t2 - t1
                if delta_total > 0:
                    usage_percent = round(((w2 - w1) / delta_total) * 100, 1)
                    usage_percent = max(0.0, min(100.0, usage_percent))
            except Exception as e:
                logger.error(f"[HARDWARE MONITOR] Erro ao calcular CPU em /proc/stat: {e}")

        return {
            "cores": cores,
            "usage_percent": usage_percent,
        }

    def collect_and_check(self) -> Dict[str, Any]:
        """Coleta métricas atuais, atualiza picos diários e verifica se deve alertar."""
        self.reset_if_new_day()
        ram = self.get_ram_metrics()
        cpu = self.get_cpu_metrics()
        now_utc = utc_now()
        now_brt = brasilia_now()
        now_str = now_brt.strftime("%d/%m/%Y %H:%M:%S")

        with self._lock:
            # Atualiza pico de RAM com horário de Brasília
            if ram["usage_percent"] > self.peak_today_ram_percent:
                self.peak_today_ram_percent = ram["usage_percent"]
                self.peak_today_ram_used_gb = ram["used_gb"]
                self.peak_today_ram_at = now_str

            # Atualiza pico de CPU com horário de Brasília
            if cpu["usage_percent"] > self.peak_today_cpu_percent:
                self.peak_today_cpu_percent = cpu["usage_percent"]
                self.peak_today_cpu_at = now_str

        # Dispara verificação de alertas assíncrona
        threading.Thread(
            target=self._check_resource_alerts,
            args=(ram, cpu, now_utc),
            daemon=True
        ).start()

        return {
            "ram": ram,
            "cpu": cpu,
            "peak_today": {
                "ram_percent": self.peak_today_ram_percent,
                "ram_used_gb": self.peak_today_ram_used_gb,
                "ram_recorded_at": self.peak_today_ram_at or "Aguardando picos",
                "cpu_percent": self.peak_today_cpu_percent,
                "cpu_recorded_at": self.peak_today_cpu_at or "Aguardando picos",
            }
        }

    def _check_resource_alerts(self, ram: Dict[str, Any], cpu: Dict[str, Any], now: datetime):
        db: Session = SessionLocal()
        try:
            settings = db.query(DatabasePoolSettings).filter(DatabasePoolSettings.id == 1).first()
            if not settings or not settings.is_resource_alert_enabled or not settings.webhook_url:
                return

            cooldown = timedelta(minutes=settings.cooldown_minutes)

            # 1. Verificação de Alerta de RAM
            ram_threshold = settings.ram_alert_threshold_percent
            if ram["usage_percent"] >= ram_threshold:
                can_alert = True
                if settings.last_ram_alert_sent_at:
                    last_sent = settings.last_ram_alert_sent_at
                    if last_sent.tzinfo is None:
                        last_sent = last_sent.replace(tzinfo=timezone.utc)
                    if now - last_sent < cooldown:
                        can_alert = False

                if can_alert:
                    payload = {
                        "event": "system_ram_warning",
                        "title": "⚠️ Alerta de Memória: VPS Hostinger",
                        "message": f"Uso de Memória RAM atingiu {ram['usage_percent']}% ({ram['used_gb']} GB de {ram['total_gb']} GB em uso).",
                        "threshold_configured": ram_threshold,
                        "current_percent": ram["usage_percent"],
                        "total_gb": ram["total_gb"],
                        "used_gb": ram["used_gb"],
                        "available_gb": ram["available_gb"],
                        "container_used_mb": ram["container_used_mb"],
                        "timestamp": now.isoformat(),
                        "recommendation": "Considere liberar memória ou aumentar o plano da VPS na Hostinger para evitar o OOM Killer."
                    }
                    if self._send_webhook(settings.webhook_url, payload):
                        settings.last_ram_alert_sent_at = now
                        settings.last_ram_status = "warning"
                        db.commit()
                        logger.warning(f"[HARDWARE ALERT] Webhook de alerta de RAM disparado: {ram['usage_percent']}%.")

            elif settings.last_ram_status == "warning" and settings.send_recovery_alert:
                if ram["usage_percent"] <= max(ram_threshold - 15, 50):
                    payload = {
                        "event": "system_ram_normalized",
                        "title": "✅ Memória RAM Normalizada: VPS Hostinger",
                        "message": f"O uso de RAM recuou para {ram['usage_percent']}% ({ram['available_gb']} GB disponíveis).",
                        "current_percent": ram["usage_percent"],
                        "total_gb": ram["total_gb"],
                        "used_gb": ram["used_gb"],
                        "available_gb": ram["available_gb"],
                        "timestamp": now.isoformat(),
                        "recommendation": "O consumo de memória estabilizou nos parâmetros seguros."
                    }
                    self._send_webhook(settings.webhook_url, payload)
                    settings.last_ram_status = "normal"
                    db.commit()
                    logger.info(f"[HARDWARE ALERT] Webhook de recuperação de RAM enviado: {ram['usage_percent']}%.")

            # 2. Verificação de Alerta de CPU
            cpu_threshold = settings.cpu_alert_threshold_percent
            if cpu["usage_percent"] >= cpu_threshold:
                can_alert = True
                if settings.last_cpu_alert_sent_at:
                    last_sent = settings.last_cpu_alert_sent_at
                    if last_sent.tzinfo is None:
                        last_sent = last_sent.replace(tzinfo=timezone.utc)
                    if now - last_sent < cooldown:
                        can_alert = False

                if can_alert:
                    payload = {
                        "event": "system_cpu_warning",
                        "title": "⚠️ Alerta de Processador (CPU): VPS Hostinger",
                        "message": f"Uso de CPU atingiu {cpu['usage_percent']}% nos {cpu['cores']} núcleos.",
                        "threshold_configured": cpu_threshold,
                        "current_percent": cpu["usage_percent"],
                        "cores": cpu["cores"],
                        "timestamp": now.isoformat(),
                        "recommendation": "Alto consumo contínuo de CPU detectado. Verifique requisições ou processos concorrentes."
                    }
                    if self._send_webhook(settings.webhook_url, payload):
                        settings.last_cpu_alert_sent_at = now
                        settings.last_cpu_status = "warning"
                        db.commit()
                        logger.warning(f"[HARDWARE ALERT] Webhook de alerta de CPU disparado: {cpu['usage_percent']}%.")

            elif settings.last_cpu_status == "warning" and settings.send_recovery_alert:
                if cpu["usage_percent"] <= max(cpu_threshold - 20, 40):
                    payload = {
                        "event": "system_cpu_normalized",
                        "title": "✅ Processamento (CPU) Normalizado: VPS Hostinger",
                        "message": f"O uso de CPU recuou para {cpu['usage_percent']}%.",
                        "current_percent": cpu["usage_percent"],
                        "timestamp": now.isoformat(),
                        "recommendation": "O uso de CPU voltou aos níveis normais."
                    }
                    self._send_webhook(settings.webhook_url, payload)
                    settings.last_cpu_status = "normal"
                    db.commit()
                    logger.info(f"[HARDWARE ALERT] Webhook de recuperação de CPU enviado: {cpu['usage_percent']}%.")

        except Exception as e:
            logger.error(f"[HARDWARE ALERT] Erro ao processar alertas de hardware: {e}")
        finally:
            db.close()

    def _send_webhook(self, url: str, payload: Dict[str, Any]) -> bool:
        try:
            headers = {"Content-Type": "application/json", "User-Agent": "Checkout-Hardware-Monitor/1.0"}
            with httpx.Client(timeout=5.0) as client:
                res = client.post(url, json=payload, headers=headers)
                return res.status_code in [200, 201, 202, 204]
        except Exception as e:
            logger.error(f"[HARDWARE MONITOR] Falha ao disparar webhook para {url}: {e}")
            return False


# Singleton global de telemetria de hardware
hardware_telemetry = SystemHardwareTelemetry()
