"""
Endpoints de API para Telemetria e Alertas de Pool de Conexões do PostgreSQL.
Permite visualizar métricas em tempo real, picos diários e configurar alertas via Webhook.
"""
from typing import Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.user import User
from app.api.v1.endpoints.users import require_superadmin
from app.schemas.system_telemetry import (
    DatabasePoolSettingsUpdate,
    DatabasePoolTestWebhookRequest,
    DatabasePoolTelemetryResponse,
)
from app.services.database_pool_telemetry_service import (
    pool_telemetry,
    get_pool_settings,
)
from app.services.system_hardware_service import hardware_telemetry

router = APIRouter(prefix="/system/database-pool", tags=["Database Pool Telemetry"])


@router.get("", response_model=DatabasePoolTelemetryResponse)
def get_database_pool_telemetry(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_superadmin)
):
    """
    Retorna métricas em tempo real do pool de conexões do PostgreSQL,
    o maior pico registrado nas últimas 24h e as configurações de alerta por webhook.
    """
    settings = get_pool_settings(db)
    live = pool_telemetry.get_live_metrics()
    threshold = settings.alert_threshold_percent

    current_status = "warning" if live["usage_percent"] >= threshold else "normal"
    live["status"] = current_status

    peak_status = "warning" if pool_telemetry.peak_today_percent >= threshold else "normal"
    peak_today = {
        "connections": pool_telemetry.peak_today_connections,
        "usage_percent": pool_telemetry.peak_today_percent,
        "recorded_at": pool_telemetry.peak_today_at or "Nenhum pico registrado hoje",
        "status": peak_status
    }

    # Ordena histórico recente (últimas 24 horas)
    sorted_history = sorted(
        pool_telemetry.hourly_peaks.values(),
        key=lambda x: x.get("hour", "")
    )

    settings_dict = {
        "alert_threshold_percent": settings.alert_threshold_percent,
        "webhook_url": settings.webhook_url or "",
        "is_alert_enabled": settings.is_alert_enabled,
        "cooldown_minutes": settings.cooldown_minutes,
        "send_recovery_alert": settings.send_recovery_alert,
        "last_alert_sent_at": settings.last_alert_sent_at.isoformat() if settings.last_alert_sent_at else None,
        "last_alert_status": settings.last_alert_status,
        "ram_alert_threshold_percent": settings.ram_alert_threshold_percent,
        "cpu_alert_threshold_percent": settings.cpu_alert_threshold_percent,
        "is_resource_alert_enabled": settings.is_resource_alert_enabled,
    }

    # Coleta telemetria de hardware (RAM da VPS e CPU)
    hardware_data = hardware_telemetry.collect_and_check()

    return {
        "current": live,
        "peak_today": peak_today,
        "history_24h": sorted_history,
        "settings": settings_dict,
        "hardware": hardware_data
    }


@router.put("/settings")
def update_database_pool_settings(
    update_data: DatabasePoolSettingsUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_superadmin)
):
    """
    Atualiza as configurações de alerta de saturação do pool de conexões e recursos de hardware.
    """
    settings = get_pool_settings(db)

    if update_data.alert_threshold_percent is not None:
        settings.alert_threshold_percent = update_data.alert_threshold_percent
    if update_data.webhook_url is not None:
        settings.webhook_url = update_data.webhook_url.strip() if update_data.webhook_url.strip() else None
    if update_data.is_alert_enabled is not None:
        settings.is_alert_enabled = update_data.is_alert_enabled
    if update_data.cooldown_minutes is not None:
        settings.cooldown_minutes = update_data.cooldown_minutes
    if update_data.send_recovery_alert is not None:
        settings.send_recovery_alert = update_data.send_recovery_alert
    if update_data.ram_alert_threshold_percent is not None:
        settings.ram_alert_threshold_percent = update_data.ram_alert_threshold_percent
    if update_data.cpu_alert_threshold_percent is not None:
        settings.cpu_alert_threshold_percent = update_data.cpu_alert_threshold_percent
    if update_data.is_resource_alert_enabled is not None:
        settings.is_resource_alert_enabled = update_data.is_resource_alert_enabled

    db.commit()
    db.refresh(settings)
    pool_telemetry.update_cached_settings(settings)

    return {
        "message": "Configurações de alerta salvas com sucesso!",
        "settings": {
            "alert_threshold_percent": settings.alert_threshold_percent,
            "webhook_url": settings.webhook_url or "",
            "is_alert_enabled": settings.is_alert_enabled,
            "cooldown_minutes": settings.cooldown_minutes,
            "send_recovery_alert": settings.send_recovery_alert,
            "ram_alert_threshold_percent": settings.ram_alert_threshold_percent,
            "cpu_alert_threshold_percent": settings.cpu_alert_threshold_percent,
            "is_resource_alert_enabled": settings.is_resource_alert_enabled,
        }
    }


@router.post("/test-webhook")
def test_database_pool_webhook(
    request: DatabasePoolTestWebhookRequest,
    current_user: User = Depends(require_superadmin)
):
    """
    Dispara um payload de teste para a URL de webhook informada.
    """
    url = request.webhook_url.strip()
    if not url.startswith("http://") and not url.startswith("https://"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A URL do webhook deve começar com http:// ou https://"
        )

    result = pool_telemetry.test_webhook(url)
    if not result["success"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=result["message"]
        )

    return result
