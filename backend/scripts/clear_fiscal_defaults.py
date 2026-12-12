"""
Script de migração: Remove os valores default pré-preenchidos das colunas de configuração fiscal
na tabela 'fiscal_settings' (municipal_service_code, cnae_code, service_description) e limpa
dados residuais para que os campos iniciem vazios por padrão.
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import text
from app.core.database import engine

def run_migration():
    print("Iniciando migração: limpando defaults pré-preenchidos em 'fiscal_settings'...")
    with engine.connect() as conn:
        dialect = engine.dialect.name
        
        if dialect != "sqlite":
            conn.execute(text("ALTER TABLE fiscal_settings ALTER COLUMN municipal_service_code DROP DEFAULT;"))
            conn.execute(text("ALTER TABLE fiscal_settings ALTER COLUMN cnae_code DROP DEFAULT;"))
            conn.execute(text("ALTER TABLE fiscal_settings ALTER COLUMN service_description DROP DEFAULT;"))
            print("Defaults removidos das colunas no PostgreSQL.")
            
        conn.execute(text("""
            UPDATE fiscal_settings 
            SET municipal_service_code = NULL, 
                cnae_code = NULL, 
                service_description = NULL, 
                company_id = NULL, 
                api_key = NULL;
        """))
        print("Registros residuais em 'fiscal_settings' limpos com sucesso.")
        conn.commit()
    print("Migração de limpeza de configurações fiscais concluída com sucesso!")

if __name__ == "__main__":
    run_migration()
