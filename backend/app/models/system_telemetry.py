from sqlalchemy import Column, Integer, String, Boolean, DateTime
from datetime import datetime, timezone
from app.core.database import Base


def utc_now():
    return datetime.now(timezone.utc)


class DatabasePoolSettings(Base):
    """
    Configurações de alerta e monitoramento de saturação do pool de conexões do PostgreSQL
    e de recursos de hardware do servidor (Memória RAM e CPU da VPS).
    """
    __tablename__ = "database_pool_settings"

    id = Column(Integer, primary_key=True, default=1)
    # Alertas de Pool de Conexões (Banco)
    alert_threshold_percent = Column(Integer, default=60, nullable=False) # Ex: 60, 70, 80
    webhook_url = Column(String(500), nullable=True) # Destino do webhook (Discord, n8n, Slack, etc.)
    is_alert_enabled = Column(Boolean, default=True, nullable=False)
    cooldown_minutes = Column(Integer, default=15, nullable=False) # Anti-spam entre disparos
    send_recovery_alert = Column(Boolean, default=True, nullable=False) # Notificar retorno à normalidade
    last_alert_sent_at = Column(DateTime(timezone=True), nullable=True)
    last_alert_status = Column(String(50), default="normal", nullable=False) # 'normal', 'warning'

    # Alertas de Recursos de Hardware (RAM e CPU)
    ram_alert_threshold_percent = Column(Integer, default=80, nullable=False) # Ex: 80% de RAM
    cpu_alert_threshold_percent = Column(Integer, default=85, nullable=False) # Ex: 85% de CPU
    is_resource_alert_enabled = Column(Boolean, default=True, nullable=False)
    last_ram_alert_sent_at = Column(DateTime(timezone=True), nullable=True)
    last_cpu_alert_sent_at = Column(DateTime(timezone=True), nullable=True)
    last_ram_status = Column(String(50), default="normal", nullable=False) # 'normal', 'warning'
    last_cpu_status = Column(String(50), default="normal", nullable=False) # 'normal', 'warning'

    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)
