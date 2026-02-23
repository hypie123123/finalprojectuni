from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import date, datetime


class SignupRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=64)

class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=64)

class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"

class FoodCheckRequest(BaseModel):
    food: str
    goal: str = "fat_loss"  # fat_loss | maintain | muscle_gain

class WorkoutPlanRequest(BaseModel):
    goal: str = "fat_loss"
    days_per_week: int = 3
    equipment: str = "none"   # none | dumbbells | bands
    level: str = "beginner"   # beginner | intermediate
    minutes: int = 30

# ----------------------------
# Profile Update (PUT /profile)
# ----------------------------
class ProfileUpdateRequest(BaseModel):
    birthdate: Optional[date] = None
    gender: Optional[str] = None

    height_cm: Optional[int] = Field(default=None, ge=80, le=250)
    weight_kg: Optional[float] = Field(default=None, ge=25, le=300)

    activity_level: Optional[str] = None  # low | moderate | high
    goal: Optional[str] = None            # fat_loss | maintain | muscle_gain


# ----------------------------
# Profile Response (GET /profile)
# ----------------------------
class ProfileResponse(BaseModel):
    user_id: int
    email: EmailStr
    is_pro: bool
    registration_date: datetime

    birthdate: Optional[date] = None
    gender: Optional[str] = None

    height_cm: Optional[int] = None
    weight_kg: Optional[float] = None

    activity_level: Optional[str] = None
    goal: Optional[str] = None

    plan: Optional[str] = None
    status: Optional[str] = None
    current_period_end: Optional[datetime] = None


# ----------------------------
# Streak Response (GET /streak)
# ----------------------------
class StreakResponse(BaseModel):
    current_streak: int
    best_streak: int
    last_login_date: Optional[date] = None

class ChangePasswordRequest(BaseModel):
    old_password: str = Field(min_length=8, max_length=64)
    new_password: str = Field(min_length=8, max_length=64)
