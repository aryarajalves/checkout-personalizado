"""
Script de migração para Alertas de Hardware (Memória RAM e CPU) na tabela database_pool_settings.
Adiciona colunas para limiares de alerta de RAM, CPU e status de disparo.
Suporta PostgreSQL e SQLite de forma idempotente.
"""
import sys
import os
from sqlalchemy import text

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from app.core.database import engine
from app.core.logger import logger


def run_migration():
    logger.info("Iniciando migração de colunas de monitoramento de RAM e CPU...")
    with engine.connect() as conn:
        dialect = engine.dialect.name
        logger.info(f"Dialeto detectado: {dialect}")

        columns = [
            ("ram_alert_threshold_percent", "INTEGER NOT NULL DEFAULT 80"),
            ("cpu_alert_threshold_percent", "INTEGER NOT NULL DEFAULT 85"),
            ("is_resource_alert_enabled", "BOOLEAN NOT NULL DEFAULT TRUE"),
            ("last_ram_alert_sent_at", "TIMESTAMP WITH TIME ZONE" if dialect == "postgresql" else "TIMESTAMP"),
            ("last_cpu_alert_sent_at", "TIMESTAMP WITH TIME ZONE" if dialect == "postgresql" else "TIMESTAMP"),
            ("last_ram_status", "VARCHAR(50) NOT NULL DEFAULT 'normal'"),
            ("last_cpu_status", "VARCHAR(50) NOT NULL DEFAULT 'normal'")
        ]

        for col_name, col_def in columns:
            try:
                if dialect == "postgresql":
                    conn.execute(text(f"ALTER TABLE database_pool_settings ADD COLUMN IF NOT EXISTS {col_name} {col_def};"))
                else:
                    conn.execute(text(f"ALTER TABLE database_pool_settings ADD COLUMN {col_name} {col_def};"))
                conn.commit()
                logger.info(f"Coluna {col_name} adicionada/verificada com sucesso.")
            except Exception as e:
                logger.info(f"Coluna {col_name} já existe ou não precisou ser alterada ({e}).")

    logger.info("Migração de colunas de hardware concluída.")


if __name__ == "__main__":
    run_migration()
