from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List
from datetime import datetime

class AchievementItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    title: str
    description: str
    category: str # 'revenue' | 'special'
    tier: str # 'bronze' | 'silver' | 'gold' | 'diamond' | 'crown' | 'special'
    target_value: float
    current_value: float = 0.0
    progress_percent: float = 0.0
    icon: str
    unlocked: bool = False
    unlocked_at: Optional[datetime] = None

class NextTierProgress(BaseModel):
    current_tier: str
    current_tier_title: str
    next_tier: Optional[str] = None
    next_tier_title: Optional[str] = None
    current_revenue: float
    target_revenue: float
    remaining_revenue: float
    progress_percent: float

class DailyMetrics(BaseModel):
    sales_count_today: int
    sales_revenue_today: float
    daily_sales_target: float
    target_reached: bool
    milestone_sound_trigger: Optional[str] = None # 'first_sale_today', 'tenth_sale_today', 'target_hit_today'

class SoundSettingsResponse(BaseModel):
    sales_sound_default: str = "chaching"
    daily_sales_target: float = 5000.0
    enable_sound: bool = True

class SoundSettingsUpdate(BaseModel):
    sales_sound_default: Optional[str] = Field(None, description="Som padrão: 'chaching', 'coins', 'bell', 'level_up', 'fanfare'")
    daily_sales_target: Optional[float] = Field(None, ge=0.0, description="Meta diária de faturamento em R$")
    enable_sound: Optional[bool] = None

class AchievementsSummaryResponse(BaseModel):
    total_gross_revenue: float
    total_paid_orders: int
    next_tier_progress: NextTierProgress
    daily_metrics: DailyMetrics
    revenue_achievements: List[AchievementItem]
    special_achievements: List[AchievementItem]
    sound_settings: SoundSettingsResponse

class CheckUnlockResponse(BaseModel):
    newly_unlocked: List[AchievementItem]
    sound_to_play: str = "chaching"
    sound_url: Optional[str] = None
    is_milestone: bool = False
    milestone_title: Optional[str] = None
