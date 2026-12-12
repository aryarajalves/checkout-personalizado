"""
Script de migração idempotente para adicionar consultant_whatsapp e fallback_offer_url
na tabela custom_proposals (PostgreSQL e SQLite).
"""
from sqlalchemy import text
from app.core.database import engine
from app.core.logger import logger


def run_migration():
    dialect = engine.dialect.name
    with engine.connect() as conn:
        if dialect == "postgresql":
            conn.execute(text("ALTER TABLE custom_proposals ADD COLUMN IF NOT EXISTS consultant_whatsapp VARCHAR(40);"))
            conn.execute(text("ALTER TABLE custom_proposals ADD COLUMN IF NOT EXISTS fallback_offer_url VARCHAR(500);"))
        else:
            cols = {row[1] for row in conn.execute(text("PRAGMA table_info(custom_proposals);")).fetchall()}
            if "consultant_whatsapp" not in cols:
                conn.execute(text("ALTER TABLE custom_proposals ADD COLUMN consultant_whatsapp VARCHAR(40);"))
            if "fallback_offer_url" not in cols:
                conn.execute(text("ALTER TABLE custom_proposals ADD COLUMN fallback_offer_url VARCHAR(500);"))
        conn.commit()
    logger.info("Migração 2026_12_12_add_proposal_expired_fields concluída com sucesso.")


if __name__ == "__main__":
    run_migration()
