"""
Script de migração: Adiciona suporte à Emissão Automática de Notas Fiscais (eNotas Gateway) com Agendamento Pós-Garantia.
- Cria a tabela 'fiscal_settings' (configuração do eNotas, garantia padrão, código municipal, CNAE, ambiente)
- Cria a tabela 'order_invoices' (histórico de notas fiscais, status, agendamento, PDF e XML)
- Adiciona em 'products': 'warranty_days' (INTEGER DEFAULT 7) e 'enable_invoice_emission' (BOOLEAN DEFAULT TRUE)
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import text
from app.core.database import engine

def run_migration():
    print("Iniciando migração de Emissão Automática de Notas Fiscais (eNotas Gateway)...")
    with engine.connect() as conn:
        dialect = engine.dialect.name

        if dialect == "sqlite":
            # 1. Tabela fiscal_settings
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS fiscal_settings (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    provider VARCHAR(50) NOT NULL DEFAULT 'enotas',
                    api_key VARCHAR(255) NULL,
                    company_id VARCHAR(100) NULL,
                    enable_auto_emission BOOLEAN NOT NULL DEFAULT 1,
                    default_warranty_days INTEGER NOT NULL DEFAULT 7,
                    municipal_service_code VARCHAR(50) NULL DEFAULT '01.07',
                    cnae_code VARCHAR(50) NULL DEFAULT '8599-6/04',
                    service_description VARCHAR(255) NULL DEFAULT 'Acesso a curso e treinamento online',
                    deduct_refunds BOOLEAN NOT NULL DEFAULT 1,
                    environment VARCHAR(20) NOT NULL DEFAULT 'production',
                    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
            """))

            # 2. Tabela order_invoices
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS order_invoices (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    order_id INTEGER NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
                    provider VARCHAR(30) NOT NULL DEFAULT 'enotas',
                    external_invoice_id VARCHAR(100) NULL,
                    status VARCHAR(30) NOT NULL DEFAULT 'scheduled',
                    invoice_number VARCHAR(50) NULL,
                    verification_code VARCHAR(50) NULL,
                    amount_brl REAL NOT NULL DEFAULT 0.0,
                    scheduled_for DATETIME NOT NULL,
                    issued_at DATETIME NULL,
                    canceled_at DATETIME NULL,
                    pdf_url VARCHAR(500) NULL,
                    xml_url VARCHAR(500) NULL,
                    error_message TEXT NULL,
                    buyer_name VARCHAR(150) NOT NULL,
                    buyer_document VARCHAR(30) NULL,
                    buyer_email VARCHAR(150) NOT NULL,
                    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
            """))

            # 3. Colunas em products
            res_prod = conn.execute(text("PRAGMA table_info(products);")).fetchall()
            prod_cols = [r[1] for r in res_prod]
            if "warranty_days" not in prod_cols:
                conn.execute(text("ALTER TABLE products ADD COLUMN warranty_days INTEGER DEFAULT 7;"))
                print("Coluna 'warranty_days' adicionada em 'products'.")
            if "enable_invoice_emission" not in prod_cols:
                conn.execute(text("ALTER TABLE products ADD COLUMN enable_invoice_emission BOOLEAN DEFAULT 1;"))
                print("Coluna 'enable_invoice_emission' adicionada em 'products'.")

        else:
            # PostgreSQL
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS fiscal_settings (
                    id SERIAL PRIMARY KEY,
                    provider VARCHAR(50) NOT NULL DEFAULT 'enotas',
                    api_key VARCHAR(255) NULL,
                    company_id VARCHAR(100) NULL,
                    enable_auto_emission BOOLEAN NOT NULL DEFAULT TRUE,
                    default_warranty_days INTEGER NOT NULL DEFAULT 7,
                    municipal_service_code VARCHAR(50) NULL DEFAULT '01.07',
                    cnae_code VARCHAR(50) NULL DEFAULT '8599-6/04',
                    service_description VARCHAR(255) NULL DEFAULT 'Acesso a curso e treinamento online',
                    deduct_refunds BOOLEAN NOT NULL DEFAULT TRUE,
                    environment VARCHAR(20) NOT NULL DEFAULT 'production',
                    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
                    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
                );
            """))

            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS order_invoices (
                    id SERIAL PRIMARY KEY,
                    order_id INTEGER NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
                    provider VARCHAR(30) NOT NULL DEFAULT 'enotas',
                    external_invoice_id VARCHAR(100) NULL,
                    status VARCHAR(30) NOT NULL DEFAULT 'scheduled',
                    invoice_number VARCHAR(50) NULL,
                    verification_code VARCHAR(50) NULL,
                    amount_brl DOUBLE PRECISION NOT NULL DEFAULT 0.0,
                    scheduled_for TIMESTAMP WITH TIME ZONE NOT NULL,
                    issued_at TIMESTAMP WITH TIME ZONE NULL,
                    canceled_at TIMESTAMP WITH TIME ZONE NULL,
                    pdf_url VARCHAR(500) NULL,
                    xml_url VARCHAR(500) NULL,
                    error_message TEXT NULL,
                    buyer_name VARCHAR(150) NOT NULL,
                    buyer_document VARCHAR(30) NULL,
                    buyer_email VARCHAR(150) NOT NULL,
                    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
                    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
                );
            """))

            conn.execute(text("""
                CREATE INDEX IF NOT EXISTS idx_order_invoices_status ON order_invoices(status);
                CREATE INDEX IF NOT EXISTS idx_order_invoices_scheduled_for ON order_invoices(scheduled_for);
            """))

            conn.execute(text("""
                ALTER TABLE products 
                ADD COLUMN IF NOT EXISTS warranty_days INTEGER DEFAULT 7;
            """))

            conn.execute(text("""
                ALTER TABLE products 
                ADD COLUMN IF NOT EXISTS enable_invoice_emission BOOLEAN DEFAULT TRUE;
            """))

        conn.commit()
    print("Migração de Notas Fiscais (eNotas) concluída com sucesso!")

if __name__ == "__main__":
    run_migration()
