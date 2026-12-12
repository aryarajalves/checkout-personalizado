"""
Script de migração: Adiciona a coluna 'require_shipping_address' na tabela 'products'.
Permite exigir endereço de entrega completo para produtos físicos em todas as formas de pagamento (Pix, Cartão, Cripto, etc.).
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import text
from app.core.database import engine

def run_migration():
    print("Iniciando migração: adicionando coluna 'require_shipping_address' em 'products'...")
    with engine.connect() as conn:
        dialect = engine.dialect.name
        
        if dialect == "sqlite":
            result = conn.execute(text("PRAGMA table_info(products);")).fetchall()
            cols = [r[1] for r in result]
            if "require_shipping_address" not in cols:
                conn.execute(text("ALTER TABLE products ADD COLUMN require_shipping_address BOOLEAN DEFAULT 0;"))
                print("Coluna 'require_shipping_address' adicionada em 'products' (SQLite).")
        else:
            conn.execute(text("ALTER TABLE products ADD COLUMN IF NOT EXISTS require_shipping_address BOOLEAN DEFAULT FALSE;"))
            print("Coluna 'require_shipping_address' adicionada em 'products' (PostgreSQL).")
            
        conn.commit()
    print("Migração concluída com sucesso!")

if __name__ == "__main__":
    run_migration()
