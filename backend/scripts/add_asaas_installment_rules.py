"""
Script de migração: Adiciona suporte a regras completas de parcelamento no Carnê Asaas.
- Adiciona em 'products': 'asaas_free_installments_count' (INTEGER DEFAULT 1)
- Adiciona em 'products': 'asaas_interest_payer' (VARCHAR(20) DEFAULT 'producer')
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import text
from app.core.database import engine

def run_migration():
    print("Iniciando migração de regras de parcelamento sem juros do Carnê Asaas...")
    with engine.connect() as conn:
        dialect = engine.dialect.name

        if dialect == "sqlite":
            res_prod = conn.execute(text("PRAGMA table_info(products);")).fetchall()
            prod_cols = [r[1] for r in res_prod]
            if "asaas_free_installments_count" not in prod_cols:
                conn.execute(text("ALTER TABLE products ADD COLUMN asaas_free_installments_count INTEGER DEFAULT 1;"))
                print("Coluna 'asaas_free_installments_count' adicionada em 'products'.")
            if "asaas_interest_payer" not in prod_cols:
                conn.execute(text("ALTER TABLE products ADD COLUMN asaas_interest_payer VARCHAR(20) DEFAULT 'producer';"))
                print("Coluna 'asaas_interest_payer' adicionada em 'products'.")
        else:
            conn.execute(text("""
                ALTER TABLE products 
                ADD COLUMN IF NOT EXISTS asaas_free_installments_count INTEGER DEFAULT 1;
            """))
            print("Coluna 'asaas_free_installments_count' adicionada/verificada em 'products'.")

            conn.execute(text("""
                ALTER TABLE products 
                ADD COLUMN IF NOT EXISTS asaas_interest_payer VARCHAR(20) DEFAULT 'producer';
            """))
            print("Coluna 'asaas_interest_payer' adicionada/verificada em 'products'.")

        conn.commit()
        print("Migração de regras de parcelamento do Carnê Asaas concluída com sucesso!")

if __name__ == "__main__":
    run_migration()
