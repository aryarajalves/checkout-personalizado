from sqlalchemy import Column, Integer, String, Boolean, DateTime, Float
from datetime import datetime, timezone
from app.core.database import Base

def utc_now():
    return datetime.now(timezone.utc)

class Achievement(Base):
    __tablename__ = "achievements"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(50), unique=True, index=True, nullable=False)
    title = Column(String(100), nullable=False)
    description = Column(String(255), nullable=False)
    category = Column(String(30), nullable=False, index=True) # 'revenue', 'special'
    tier = Column(String(30), nullable=False) # 'bronze', 'silver', 'gold', 'diamond', 'crown', 'special'
    target_value = Column(Float, nullable=False, default=0.0)
    icon = Column(String(50), nullable=False)
    unlocked = Column(Boolean, default=False, nullable=False)
    unlocked_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utc_now)

class SystemSoundSetting(Base):
    __tablename__ = "system_sound_settings"

    id = Column(Integer, primary_key=True, index=True)
    sales_sound_default = Column(String(50), default="chaching", nullable=False) # 'chaching', 'coins', 'bell', 'level_up', 'fanfare'
    daily_sales_target = Column(Float, default=5000.0, nullable=False)
    enable_sound = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)
