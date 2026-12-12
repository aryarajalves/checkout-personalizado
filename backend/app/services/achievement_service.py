from datetime import datetime, timezone, timedelta
from typing import List, Optional, Tuple, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, or_
from app.models.achievement import Achievement, SystemSoundSetting
from app.models.order import Order
from app.models.product import Product
from app.schemas.achievement import (
    AchievementItem,
    NextTierProgress,
    DailyMetrics,
    SoundSettingsResponse,
    SoundSettingsUpdate,
    AchievementsSummaryResponse,
    CheckUnlockResponse,
)
from app.core.logger import logger

TIER_RANKS = [
    {"code": "revenue_1k", "title": "Primeiros Passos (1k)", "tier": "bronze", "target": 1000.0},
    {"code": "revenue_10k", "title": "Cinco Dígitos (10k)", "tier": "silver", "target": 10000.0},
    {"code": "revenue_100k", "title": "Clube dos 6 Dígitos (100k)", "tier": "gold", "target": 100000.0},
    {"code": "revenue_1m", "title": "Milionário (1M)", "tier": "diamond", "target": 1000000.0},
    {"code": "revenue_10m", "title": "Império Digital / Titan (10M)", "tier": "crown", "target": 10000000.0},
]

class AchievementService:

    @staticmethod
    def get_or_create_sound_settings(db: Session) -> SystemSoundSetting:
        settings = db.query(SystemSoundSetting).first()
        if not settings:
            settings = SystemSoundSetting(
                sales_sound_default="chaching",
                daily_sales_target=5000.0,
                enable_sound=True
            )
            db.add(settings)
            db.commit()
            db.refresh(settings)
        return settings

    @staticmethod
    def get_sound_settings(db: Session) -> SoundSettingsResponse:
        settings = AchievementService.get_or_create_sound_settings(db)
        return SoundSettingsResponse(
            sales_sound_default=settings.sales_sound_default,
            daily_sales_target=settings.daily_sales_target,
            enable_sound=settings.enable_sound
        )

    @staticmethod
    def update_sound_settings(db: Session, update_data: SoundSettingsUpdate) -> SoundSettingsResponse:
        settings = AchievementService.get_or_create_sound_settings(db)
        if update_data.sales_sound_default is not None:
            settings.sales_sound_default = update_data.sales_sound_default
        if update_data.daily_sales_target is not None:
            settings.daily_sales_target = update_data.daily_sales_target
        if update_data.enable_sound is not None:
            settings.enable_sound = update_data.enable_sound
        db.commit()
        db.refresh(settings)
        return SoundSettingsResponse(
            sales_sound_default=settings.sales_sound_default,
            daily_sales_target=settings.daily_sales_target,
            enable_sound=settings.enable_sound
        )

    @staticmethod
    def get_summary(db: Session) -> AchievementsSummaryResponse:
        now = datetime.now(timezone.utc)
        start_of_today = datetime(now.year, now.month, now.day, tzinfo=timezone.utc)

        # 1. Total faturamento bruto e total pedidos pagos
        paid_statuses = ["paid", "approved", "delivered"]
        gross_rev = db.query(func.coalesce(func.sum(Order.amount_brl), 0.0)).filter(
            Order.status.in_(paid_statuses)
        ).scalar() or 0.0
        total_paid_orders = db.query(func.count(Order.id)).filter(
            Order.status.in_(paid_statuses)
        ).scalar() or 0

        # 2. Métricas do dia de hoje
        today_orders_query = db.query(Order).filter(
            Order.status.in_(paid_statuses),
            or_(
                and_(Order.paid_at.isnot(None), Order.paid_at >= start_of_today),
                and_(Order.paid_at.is_(None), Order.created_at >= start_of_today)
            )
        )
        sales_count_today = today_orders_query.count()
        sales_rev_today = db.query(func.coalesce(func.sum(Order.amount_brl), 0.0)).filter(
            Order.status.in_(paid_statuses),
            or_(
                and_(Order.paid_at.isnot(None), Order.paid_at >= start_of_today),
                and_(Order.paid_at.is_(None), Order.created_at >= start_of_today)
            )
        ).scalar() or 0.0

        # Sound settings
        sound_settings_model = AchievementService.get_or_create_sound_settings(db)
        daily_target = sound_settings_model.daily_sales_target
        target_reached = sales_rev_today >= daily_target and daily_target > 0

        # 3. Conquistas Especiais - Cálculo de progresso
        pix_paid_count = db.query(func.count(Order.id)).filter(
            Order.status.in_(paid_statuses),
            Order.payment_method == "pix"
        ).scalar() or 0

        rescued_sales_count = db.query(func.count(Order.id)).filter(
            Order.status.in_(paid_statuses),
            or_(
                Order.hybrid_type.isnot(None),
                Order.payment_method == "pix"
            )
        ).scalar() or 0

        # Contagem de pedidos com order bump (amount_brl maior que o produto base ou upsell/order bump)
        bumps_count = db.query(func.count(Order.id)).filter(
            Order.status.in_(paid_statuses),
            or_(Order.order_type == "upsell", Order.order_type == "downsell", Order.amount_brl > 100.0)
        ).scalar() or 0

        # Dia dourado: Maior faturamento em um único dia
        daily_sums = db.query(
            func.date(func.coalesce(Order.paid_at, Order.created_at)).label("sale_date"),
            func.sum(Order.amount_brl).label("daily_total")
        ).filter(
            Order.status.in_(paid_statuses)
        ).group_by(func.date(func.coalesce(Order.paid_at, Order.created_at))).all()

        max_daily_revenue = max([d.daily_total for d in daily_sums], default=0.0) if daily_sums else 0.0

        # 4. Sincronizar e carregar conquistas do banco
        all_achievements = db.query(Achievement).order_by(Achievement.id).all()
        updated_any = False

        revenue_items: List[AchievementItem] = []
        special_items: List[AchievementItem] = []

        for ach in all_achievements:
            cur_val = 0.0
            if ach.category == "revenue":
                cur_val = gross_rev
            elif ach.code == "first_pix":
                cur_val = float(pix_paid_count)
            elif ach.code == "bumps_50":
                cur_val = float(bumps_count)
            elif ach.code == "rescued_card_sale":
                cur_val = float(rescued_sales_count)
            elif ach.code == "golden_day_10k":
                cur_val = float(max_daily_revenue)

            should_unlock = cur_val >= ach.target_value
            if should_unlock and not ach.unlocked:
                ach.unlocked = True
                ach.unlocked_at = now
                updated_any = True

            pct = min(100.0, (cur_val / ach.target_value * 100.0)) if ach.target_value > 0 else 0.0

            item = AchievementItem(
                id=ach.id,
                code=ach.code,
                title=ach.title,
                description=ach.description,
                category=ach.category,
                tier=ach.tier,
                target_value=ach.target_value,
                current_value=round(cur_val, 2),
                progress_percent=round(pct, 1),
                icon=ach.icon,
                unlocked=ach.unlocked,
                unlocked_at=ach.unlocked_at
            )

            if ach.category == "revenue":
                revenue_items.append(item)
            else:
                special_items.append(item)

        if updated_any:
            db.commit()

        # 5. Cálculo do NextTierProgress
        current_tier = "Iniciante"
        current_tier_title = "Iniciante AuraPay"
        next_tier = TIER_RANKS[0]["tier"]
        next_tier_title = TIER_RANKS[0]["title"]
        target_rev = TIER_RANKS[0]["target"]
        remaining_rev = max(0.0, target_rev - gross_rev)
        pct_next = min(100.0, (gross_rev / target_rev) * 100.0) if target_rev > 0 else 0.0

        for i, rank in enumerate(TIER_RANKS):
            if gross_rev >= rank["target"]:
                current_tier = rank["tier"]
                current_tier_title = rank["title"]
                if i + 1 < len(TIER_RANKS):
                    next_rank = TIER_RANKS[i + 1]
                    next_tier = next_rank["tier"]
                    next_tier_title = next_rank["title"]
                    target_rev = next_rank["target"]
                    remaining_rev = max(0.0, target_rev - gross_rev)
                    pct_next = min(100.0, (gross_rev / target_rev) * 100.0)
                else:
                    next_tier = None
                    next_tier_title = "Nível Máximo Atingido"
                    target_rev = rank["target"]
                    remaining_rev = 0.0
                    pct_next = 100.0

        next_progress = NextTierProgress(
            current_tier=current_tier,
            current_tier_title=current_tier_title,
            next_tier=next_tier,
            next_tier_title=next_tier_title,
            current_revenue=round(gross_rev, 2),
            target_revenue=round(target_rev, 2),
            remaining_revenue=round(remaining_rev, 2),
            progress_percent=round(pct_next, 1)
        )

        # Trigger sonoro especial do dia se bater meta
        milestone_trigger = None
        if sales_count_today == 1:
            milestone_trigger = "first_sale_today"
        elif sales_count_today in [10, 50, 100]:
            milestone_trigger = f"{sales_count_today}th_sale_today"
        elif target_reached:
            milestone_trigger = "target_hit_today"

        daily_metrics = DailyMetrics(
            sales_count_today=sales_count_today,
            sales_revenue_today=round(sales_rev_today, 2),
            daily_sales_target=round(daily_target, 2),
            target_reached=target_reached,
            milestone_sound_trigger=milestone_trigger
        )

        return AchievementsSummaryResponse(
            total_gross_revenue=round(gross_rev, 2),
            total_paid_orders=total_paid_orders,
            next_tier_progress=next_progress,
            daily_metrics=daily_metrics,
            revenue_achievements=revenue_items,
            special_achievements=special_items,
            sound_settings=SoundSettingsResponse(
                sales_sound_default=sound_settings_model.sales_sound_default,
                daily_sales_target=sound_settings_model.daily_sales_target,
                enable_sound=sound_settings_model.enable_sound
            )
        )

    @staticmethod
    def get_sale_sound_for_product(db: Session, product_id: Optional[int] = None) -> Tuple[str, Optional[str]]:
        """
        Retorna (sound_code, sound_url) baseado nas configurações do produto ou som global.
        """
        settings = AchievementService.get_or_create_sound_settings(db)
        if not settings.enable_sound:
            return "none", None

        default_sound = settings.sales_sound_default or "chaching"

        if product_id:
            product = db.query(Product).filter(Product.id == product_id).first()
            if product and getattr(product, "sales_sound", None) and product.sales_sound != "default":
                if product.sales_sound == "custom" and getattr(product, "sales_sound_url", None):
                    return "custom", product.sales_sound_url
                return product.sales_sound, None

        return default_sound, None
