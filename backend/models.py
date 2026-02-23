from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, Text, DateTime, Date, Float

from database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)

    # your current subscription flag (keep it)
    is_pro = Column(Boolean, default=False)

    # registration date
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class WorkoutPlan(Base):
    __tablename__ = "workout_plans"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, index=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    goal = Column(String, nullable=False)
    equipment = Column(String, nullable=False)
    level = Column(String, nullable=False)
    days_per_week = Column(Integer, nullable=False)

    plan_json = Column(Text, nullable=False)


class UserProfile(Base):
    """
    Stores user body + personal info so they can generate plans without re-entering data.
    1 row per user (user_id is the primary key).
    """
    __tablename__ = "user_profiles"

    user_id = Column(Integer, primary_key=True, index=True) 

    birthdate = Column(Date, nullable=True)
    gender = Column(String, nullable=True)  # e.g. "male", "female", "other"

    height_cm = Column(Integer, nullable=True)
    weight_kg = Column(Float, nullable=True)

    # Optional defaults for plan generation
    activity_level = Column(String, nullable=True)  # "low", "moderate", "high"
    goal = Column(String, nullable=True)            # "fat_loss", "muscle_gain", "maintain"

    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class UserStreak(Base):
    """
    Tracks login streaks.
    Update this on successful login (or token refresh, if you prefer).
    """
    __tablename__ = "user_streaks"

    user_id = Column(Integer, primary_key=True, index=True) 

    current_streak = Column(Integer, default=0, nullable=False)
    best_streak = Column(Integer, default=0, nullable=False)

    last_login_date = Column(Date, nullable=True)

    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class UserSubscription(Base):
    """
    Optional: more detailed subscription state.
    You can keep using is_pro, but this helps when you add Stripe etc.
    """
    __tablename__ = "user_subscriptions"

    user_id = Column(Integer, primary_key=True, index=True)  

    plan = Column(String, default="free", nullable=False)       # free / pro / etc
    status = Column(String, default="active", nullable=False)   # active / trial / canceled
    current_period_end = Column(DateTime, nullable=True)
    provider = Column(String, nullable=True)                    # stripe / manual / etc

    updated_at = Column(DateTime, default=datetime.utcnow, nullable=False)

from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

class Plan(Base):
    __tablename__ = "plans"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)

    payload_json = Column(Text, nullable=False)   # what user answered
    plan_json = Column(Text, nullable=False)      # generated plan result

    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    user = relationship("User", backref="plans")
