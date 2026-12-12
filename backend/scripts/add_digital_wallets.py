"""
Script de migração: Adiciona suporte a Carteiras Digitais no Mobile (Apple Pay & Google Pay) (#19).
- Adiciona em 'products': 'enable_digital_wallets' (BOOLEAN DEFAULT TRUE)
- Adiciona em 'orders': 'wallet_type' (VARCHAR(30) NULL)
- Adiciona em 'order_payments': 'wallet_type' (VARCHAR(30) NULL)
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import text
from app.core.database import engine

def run_migration():
    print("Iniciando migração de Carteiras Digitais (Apple Pay & Google Pay)...")
    with engine.connect() as conn:
        dialect = engine.dialect.name

        if dialect == "sqlite":
            # SQLite check
            res_prod = conn.execute(text("PRAGMA table_info(products);")).fetchall()
            prod_cols = [r[1] for r in res_prod]
            if "enable_digital_wallets" not in prod_cols:
                conn.execute(text("ALTER TABLE products ADD COLUMN enable_digital_wallets BOOLEAN DEFAULT 1;"))
                print("Coluna 'enable_digital_wallets' adicionada em 'products'.")

            res_ord = conn.execute(text("PRAGMA table_info(orders);")).fetchall()
            ord_cols = [r[1] for r in res_ord]
            if "wallet_type" not in ord_cols:
                conn.execute(text("ALTER TABLE orders ADD COLUMN wallet_type VARCHAR(30) NULL;"))
                print("Coluna 'wallet_type' adicionada em 'orders'.")

            res_pay = conn.execute(text("PRAGMA table_info(order_payments);")).fetchall()
            pay_cols = [r[1] for r in res_pay]
            if "wallet_type" not in pay_cols:
                conn.execute(text("ALTER TABLE order_payments ADD COLUMN wallet_type VARCHAR(30) NULL;"))
                print("Coluna 'wallet_type' adicionada em 'order_payments'.")
        else:
            # PostgreSQL
            conn.execute(text("""
                ALTER TABLE products 
                ADD COLUMN IF NOT EXISTS enable_digital_wallets BOOLEAN DEFAULT TRUE;
            """))
            print("Coluna 'enable_digital_wallets' adicionada/verificada em 'products'.")

            conn.execute(text("""
                ALTER TABLE orders 
                ADD COLUMN IF NOT EXISTS wallet_type VARCHAR(30) NULL;
            """))
            print("Coluna 'wallet_type' adicionada/verificada em 'orders'.")

            conn.execute(text("""
                ALTER TABLE order_payments 
                ADD COLUMN IF NOT EXISTS wallet_type VARCHAR(30) NULL;
            """))
            print("Coluna 'wallet_type' adicionada/verificada em 'order_payments'.")

        conn.commit()
        print("Migração de Carteiras Digitais concluída com sucesso!")

if __name__ == "__main__":
    run_migration()
