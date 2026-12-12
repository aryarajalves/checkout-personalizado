"""
Endpoints para Sistema de Conquistas (AuraPay), Placas de Faturamento e Sons de Vendas.
"""
from typing import Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.api.v1.endpoints.users import get_current_user
from app.models.user import User
from app.schemas.achievement import (
    AchievementsSummaryResponse,
    SoundSettingsResponse,
    SoundSettingsUpdate,
    CheckUnlockResponse
)
from app.services.achievement_service import AchievementService

router = APIRouter()

@router.get("", response_model=AchievementsSummaryResponse)
def get_achievements_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retorna o resumo completo de conquistas AuraPay, progresso rumo à próxima placa,
    métricas de vendas hoje, configurações de som e trilha de faturamento.
    """
    return AchievementService.get_summary(db)

@router.get("/settings", response_model=SoundSettingsResponse)
def get_sound_settings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retorna as configurações globais de som e meta diária."""
    return AchievementService.get_sound_settings(db)

@router.put("/settings", response_model=SoundSettingsResponse)
def update_sound_settings(
    settings_in: SoundSettingsUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Atualiza as configurações de som de vendas e meta diária."""
    return AchievementService.update_sound_settings(db, settings_in)

@router.get("/sale-sound", response_model=dict)
def get_sale_sound_trigger(
    product_id: Optional[int] = Query(None, description="ID do produto vendido"),
    db: Session = Depends(get_db)
):
    """Retorna o som configurado para o produto ou o padrão do sistema."""
    sound_code, sound_url = AchievementService.get_sale_sound_for_product(db, product_id)
    return {
        "sound_code": sound_code,
        "sound_url": sound_url
    }
