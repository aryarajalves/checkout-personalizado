"""
Script de migração para Configurações e Alertas de Pool de Conexões do PostgreSQL.
Cria a tabela database_pool_settings e insere a configuração padrão singleton (id=1).
Suporta PostgreSQL e SQLite de forma idempotente.
"""
import sys
import os
from sqlalchemy import text

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from app.core.database import engine
from app.core.logger import logger


def run_migration():
    logger.info("Iniciando migração de Configurações de Pool de Banco de Dados...")
    with engine.connect() as conn:
        dialect = engine.dialect.name
        logger.info(f"Dialeto detectado: {dialect}")

        if dialect == "postgresql":
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS database_pool_settings (
                    id SERIAL PRIMARY KEY,
                    alert_threshold_percent INTEGER NOT NULL DEFAULT 60,
                    webhook_url VARCHAR(500),
                    is_alert_enabled BOOLEAN NOT NULL DEFAULT TRUE,
                    cooldown_minutes INTEGER NOT NULL DEFAULT 15,
                    send_recovery_alert BOOLEAN NOT NULL DEFAULT TRUE,
                    last_alert_sent_at TIMESTAMP WITH TIME ZONE,
                    last_alert_status VARCHAR(50) NOT NULL DEFAULT 'normal',
                    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
            """))
            # Inserir registro singleton padrão se não existir
            conn.execute(text("""
                INSERT INTO database_pool_settings (id, alert_threshold_percent, is_alert_enabled, cooldown_minutes, send_recovery_alert, last_alert_status)
                VALUES (1, 60, TRUE, 15, TRUE, 'normal')
                ON CONFLICT (id) DO NOTHING;
            """))
            conn.commit()
            logger.info("Tabela database_pool_settings criada/sincronizada com sucesso no PostgreSQL.")

        else: # SQLite
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS database_pool_settings (
                    id INTEGER PRIMARY KEY,
                    alert_threshold_percent INTEGER NOT NULL DEFAULT 60,
                    webhook_url VARCHAR(500),
                    is_alert_enabled BOOLEAN NOT NULL DEFAULT 1,
                    cooldown_minutes INTEGER NOT NULL DEFAULT 15,
                    send_recovery_alert BOOLEAN NOT NULL DEFAULT 1,
                    last_alert_sent_at TIMESTAMP,
                    last_alert_status VARCHAR(50) NOT NULL DEFAULT 'normal',
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
            """))
            conn.execute(text("""
                INSERT OR IGNORE INTO database_pool_settings (id, alert_threshold_percent, is_alert_enabled, cooldown_minutes, send_recovery_alert, last_alert_status)
                VALUES (1, 60, 1, 15, 1, 'normal');
            """))
            conn.commit()
            logger.info("Tabela database_pool_settings criada/sincronizada com sucesso no SQLite.")


if __name__ == "__main__":
    run_migration()
