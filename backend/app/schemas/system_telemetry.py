from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field


class DatabasePoolSettingsUpdate(BaseModel):
    alert_threshold_percent: Optional[int] = Field(None, ge=10, le=100, description="Porcentagem de saturação da pool do banco para disparar alerta (10% a 100%)")
    webhook_url: Optional[str] = Field(None, description="URL do webhook para envio dos alertas")
    is_alert_enabled: Optional[bool] = Field(None, description="Se o alerta de saturação está ativo")
    cooldown_minutes: Optional[int] = Field(None, ge=1, le=1440, description="Minutos de silêncio entre alertas para evitar flood")
    send_recovery_alert: Optional[bool] = Field(None, description="Se deve enviar aviso quando a carga normalizar")
    # Alertas de Recursos (Hardware)
    ram_alert_threshold_percent: Optional[int] = Field(None, ge=20, le=98, description="Porcentagem de RAM para disparar alerta (20% a 98%)")
    cpu_alert_threshold_percent: Optional[int] = Field(None, ge=20, le=100, description="Porcentagem de CPU para disparar alerta (20% a 100%)")
    is_resource_alert_enabled: Optional[bool] = Field(None, description="Se o alerta de hardware (RAM/CPU) está ativo")


class DatabasePoolTestWebhookRequest(BaseModel):
    webhook_url: str = Field(..., description="URL para disparar o webhook de teste")


class DatabasePoolTelemetryResponse(BaseModel):
    current: Dict[str, Any]
    peak_today: Dict[str, Any]
    history_24h: List[Dict[str, Any]]
    settings: Dict[str, Any]
    hardware: Optional[Dict[str, Any]] = None
