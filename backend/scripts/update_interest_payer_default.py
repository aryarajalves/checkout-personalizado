"""
Script de migração: Atualiza o valor default da coluna 'interest_payer' para 'producer' na tabela 'products'.
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import text
from app.core.database import engine

def run_migration():
    print("Iniciando migração: atualizando default de 'interest_payer' para 'producer' em 'products'...")
    with engine.connect() as conn:
        dialect = engine.dialect.name
        
        if dialect == "sqlite":
            result = conn.execute(text("PRAGMA table_info(products);")).fetchall()
            cols = [r[1] for r in result]
            if "interest_payer" not in cols:
                conn.execute(text("ALTER TABLE products ADD COLUMN interest_payer VARCHAR(20) DEFAULT 'producer';"))
                print("Coluna 'interest_payer' adicionada com default 'producer' (SQLite).")
            else:
                print("Coluna 'interest_payer' já existente no SQLite.")
        else:
            conn.execute(text("ALTER TABLE products ALTER COLUMN interest_payer SET DEFAULT 'producer';"))
            print("Default de 'interest_payer' alterado para 'producer' (PostgreSQL).")
            
        conn.commit()
    print("Migração de default de interest_payer concluída com sucesso!")

if __name__ == "__main__":
    run_migration()
