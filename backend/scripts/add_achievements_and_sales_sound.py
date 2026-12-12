"""
Script de migração: Adiciona suporte ao Sistema de Conquistas (AuraPay) e Sons de Vendas.
- Adiciona colunas em 'products': 'sales_sound', 'sales_sound_url'
- Cria a tabela 'achievements' com o catálogo e progresso de conquistas/placas
- Cria a tabela 'system_sound_settings' para gerenciar som padrão e meta diária
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import text
from app.core.database import engine

INITIAL_ACHIEVEMENTS = [
    {
        "code": "revenue_1k",
        "title": "Primeiros Passos",
        "description": "Atingir R$ 1.000 em faturamento bruto de vendas",
        "category": "revenue",
        "tier": "bronze",
        "target_value": 1000.0,
        "icon": "bronze",
    },
    {
        "code": "revenue_10k",
        "title": "Cinco Dígitos",
        "description": "Atingir R$ 10.000 em faturamento bruto de vendas",
        "category": "revenue",
        "tier": "silver",
        "target_value": 10000.0,
        "icon": "silver",
    },
    {
        "code": "revenue_100k",
        "title": "Clube dos 6 Dígitos",
        "description": "Atingir R$ 100.000 em faturamento bruto de vendas",
        "category": "revenue",
        "tier": "gold",
        "target_value": 100000.0,
        "icon": "gold",
    },
    {
        "code": "revenue_1m",
        "title": "Milionário (7 Dígitos)",
        "description": "Atingir R$ 1.000.000 em faturamento bruto de vendas",
        "category": "revenue",
        "tier": "diamond",
        "target_value": 1000000.0,
        "icon": "diamond",
    },
    {
        "code": "revenue_10m",
        "title": "Império Digital / Titan (8D)",
        "description": "Atingir R$ 10.000.000 em faturamento bruto de vendas",
        "category": "revenue",
        "tier": "crown",
        "target_value": 10000000.0,
        "icon": "crown",
    },
    {
        "code": "first_pix",
        "title": "O Primeiro Pix Ninguém Esquece",
        "description": "Primeira venda aprovada via Pix no checkout",
        "category": "special",
        "tier": "special",
        "target_value": 1.0,
        "icon": "pix",
    },
    {
        "code": "bumps_50",
        "title": "Máquina de Bumps",
        "description": "50 pedidos aprovados com Order Bump adicionado",
        "category": "special",
        "tier": "special",
        "target_value": 50.0,
        "icon": "lightning",
    },
    {
        "code": "rescued_card_sale",
        "title": "Venda Resgatada",
        "description": "Primeira venda salva pelo Fallback Inteligente de Cartão Recusado",
        "category": "special",
        "tier": "special",
        "target_value": 1.0,
        "icon": "shield",
    },
    {
        "code": "golden_day_10k",
        "title": "Dia Dourado",
        "description": "Bater R$ 10.000 em vendas em um único dia",
        "category": "special",
        "tier": "special",
        "target_value": 10000.0,
        "icon": "rocket",
    },
]

def run_migration():
    print("Iniciando migração: Conquistas AuraPay e Sons de Vendas...")
    with engine.connect() as conn:
        dialect = engine.dialect.name

        if dialect == "sqlite":
            # products
            result = conn.execute(text("PRAGMA table_info(products);")).fetchall()
            cols = [r[1] for r in result]
            if "sales_sound" not in cols:
                conn.execute(text("ALTER TABLE products ADD COLUMN sales_sound VARCHAR(50) DEFAULT 'default';"))
                print("Coluna 'sales_sound' adicionada em 'products'.")
            if "sales_sound_url" not in cols:
                conn.execute(text("ALTER TABLE products ADD COLUMN sales_sound_url VARCHAR(500);"))
                print("Coluna 'sales_sound_url' adicionada em 'products'.")

            # achievements
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS achievements (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    code VARCHAR(50) NOT NULL UNIQUE,
                    title VARCHAR(100) NOT NULL,
                    description VARCHAR(255) NOT NULL,
                    category VARCHAR(30) NOT NULL,
                    tier VARCHAR(30) NOT NULL,
                    target_value FLOAT NOT NULL,
                    icon VARCHAR(50) NOT NULL,
                    unlocked BOOLEAN DEFAULT 0,
                    unlocked_at TIMESTAMP,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
            """))
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_achievements_code ON achievements(code);"))
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_achievements_category ON achievements(category);"))

            # system_sound_settings
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS system_sound_settings (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    sales_sound_default VARCHAR(50) DEFAULT 'chaching',
                    daily_sales_target FLOAT DEFAULT 5000.0,
                    enable_sound BOOLEAN DEFAULT 1,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
            """))

        else:
            # PostgreSQL
            conn.execute(text("""
                ALTER TABLE products
                ADD COLUMN IF NOT EXISTS sales_sound VARCHAR(50) DEFAULT 'default',
                ADD COLUMN IF NOT EXISTS sales_sound_url VARCHAR(500);
            """))

            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS achievements (
                    id SERIAL PRIMARY KEY,
                    code VARCHAR(50) NOT NULL UNIQUE,
                    title VARCHAR(100) NOT NULL,
                    description VARCHAR(255) NOT NULL,
                    category VARCHAR(30) NOT NULL,
                    tier VARCHAR(30) NOT NULL,
                    target_value FLOAT NOT NULL,
                    icon VARCHAR(50) NOT NULL,
                    unlocked BOOLEAN DEFAULT FALSE,
                    unlocked_at TIMESTAMP,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
            """))
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_achievements_code ON achievements(code);"))
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_achievements_category ON achievements(category);"))

            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS system_sound_settings (
                    id SERIAL PRIMARY KEY,
                    sales_sound_default VARCHAR(50) DEFAULT 'chaching',
                    daily_sales_target FLOAT DEFAULT 5000.0,
                    enable_sound BOOLEAN DEFAULT TRUE,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
            """))

        # Seed initial achievements se não existirem
        for ach in INITIAL_ACHIEVEMENTS:
            check = conn.execute(
                text("SELECT id FROM achievements WHERE code = :code"),
                {"code": ach["code"]}
            ).fetchone()
            if not check:
                conn.execute(
                    text("""
                        INSERT INTO achievements (code, title, description, category, tier, target_value, icon, unlocked)
                        VALUES (:code, :title, :description, :category, :tier, :target_value, :icon, :unlocked)
                    """),
                    {
                        "code": ach["code"],
                        "title": ach["title"],
                        "description": ach["description"],
                        "category": ach["category"],
                        "tier": ach["tier"],
                        "target_value": ach["target_value"],
                        "icon": ach["icon"],
                        "unlocked": False,
                    }
                )

        # Seed sound settings se não existir
        check_settings = conn.execute(text("SELECT id FROM system_sound_settings LIMIT 1;")).fetchone()
        if not check_settings:
            conn.execute(text("""
                INSERT INTO system_sound_settings (sales_sound_default, daily_sales_target, enable_sound)
                VALUES ('chaching', 5000.0, True);
            """))

        conn.commit()
        print("Migração concluída com sucesso!")

if __name__ == "__main__":
    run_migration()
