from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from app.core.logger import logger
from app.core.rate_limit import RateLimitExceeded
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import engine, Base, SessionLocal
from app.core.security import get_password_hash
from app.models.user import User
from app.models.backup import BackupSchedule, BackupHistory
from app.models.gateway import GatewaySetting, SplitRecipient
from app.models.product import Product, ProductSplitRule
from app.models.order import Order
from app.models.coupon import Coupon
from app.models.webhook import ProductWebhook, WebhookDispatchLog
from app.models.ab_test import ABTest
from app.models.buyer_portal import BuyerAccessCode
from app.models.system_telemetry import DatabasePoolSettings
from app.services.database_pool_telemetry_service import pool_telemetry
from app.api.v1.api import api_router
from app.services.scheduler import setup_scheduler, scheduler

def init_superadmin():
    db: Session = SessionLocal()
    try:
        superadmin = db.query(User).filter(User.role == "superadmin").first()
        if not superadmin:
            # Check if email is used or create initial superadmin
            existing_email = db.query(User).filter(User.email == settings.SUPERADMIN_EMAIL).first()
            if not existing_email:
                superadmin = User(
                    email=settings.SUPERADMIN_EMAIL,
                    name=settings.SUPERADMIN_NAME,
                    hashed_password=get_password_hash(settings.SUPERADMIN_PASSWORD),
                    role="superadmin",
                    is_active=True
                )
                db.add(superadmin)
                db.commit()
            else:
                existing_email.role = "superadmin"
                existing_email.hashed_password = get_password_hash(settings.SUPERADMIN_PASSWORD)
                existing_email.name = settings.SUPERADMIN_NAME
                db.commit()
        else:
            # Superadmin exists: sync email, name and password from env if user updated .env
            superadmin.email = settings.SUPERADMIN_EMAIL
            superadmin.name = settings.SUPERADMIN_NAME
            superadmin.hashed_password = get_password_hash(settings.SUPERADMIN_PASSWORD)
            superadmin.is_active = True
            db.commit()
    finally:
        db.close()

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables
    Base.metadata.create_all(bind=engine)
    # Ensure columns exist on already created tables
    with engine.connect() as conn:
        from sqlalchemy import text
        try:
            if engine.dialect.name == "postgresql":
                conn.execute(text("ALTER TABLE invites ADD COLUMN IF NOT EXISTS used_by_email VARCHAR;"))
                conn.execute(text("ALTER TABLE custom_proposals ADD COLUMN IF NOT EXISTS consultant_whatsapp VARCHAR(40);"))
                conn.execute(text("ALTER TABLE custom_proposals ADD COLUMN IF NOT EXISTS fallback_offer_url VARCHAR(500);"))
            else:
                cols_p = {r[1] for r in conn.execute(text("PRAGMA table_info(custom_proposals);")).fetchall()}
                if "consultant_whatsapp" not in cols_p:
                    conn.execute(text("ALTER TABLE custom_proposals ADD COLUMN consultant_whatsapp VARCHAR(40);"))
                if "fallback_offer_url" not in cols_p:
                    conn.execute(text("ALTER TABLE custom_proposals ADD COLUMN fallback_offer_url VARCHAR(500);"))
            conn.commit()
        except Exception:
            pass
    # Seed initial superadmin from env
    init_superadmin()
    if settings.SECRET_KEY == "supersecret-jwt-key-projeto-base-981273491":
        logger.warning("⚠️ [SEGURANÇA] SECRET_KEY padrão detectada! Em produção, defina uma chave segura no .env.")
    # Inicializa agendador de backup automático em background
    setup_scheduler()
    pool_telemetry.register_listeners()
    yield
    # Finaliza scheduler se estiver rodando
    if scheduler.running:
        scheduler.shutdown()

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"^https?://.*" if settings.ALLOWED_CORS_ORIGINS.strip() == "*" else None,
    allow_origins=[] if settings.ALLOWED_CORS_ORIGINS.strip() == "*" else [o.strip() for o in settings.ALLOWED_CORS_ORIGINS.split(",") if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

@app.exception_handler(RateLimitExceeded)
async def rate_limit_handler(request: Request, exc: RateLimitExceeded):
    logger.warning(f"Rate limit excedido em {request.method} {request.url.path}: {exc.detail}")
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail},
        headers={"Retry-After": str(exc.retry_after)}
    )

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Erro inesperado em {request.method} {request.url.path}: {exc}")
    return JSONResponse(
        status_code=500,
        content={"detail": "Erro interno do servidor. Tente novamente mais tarde."}
    )

app.include_router(api_router, prefix=settings.API_V1_STR)

@app.get("/health")
def health_check():
    return {"status": "ok", "app": settings.PROJECT_NAME}

@app.get("/")
def root():
    return {"message": f"Bem-vindo ao {settings.PROJECT_NAME}"}
