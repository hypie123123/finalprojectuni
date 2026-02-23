import json
from dotenv import load_dotenv
from schemas import ChangePasswordRequest

from ai_coach import generate_coach_plan

load_dotenv()

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from datetime import date
from database import engine
from models import Base, User, WorkoutPlan, UserProfile, UserStreak

try:
    from models import UserSubscription
except Exception:
    UserSubscription = None  # type: ignore

from deps import get_db
from schemas import (
    SignupRequest,
    LoginRequest,
    AuthResponse,
    FoodCheckRequest,
    WorkoutPlanRequest,
    ProfileUpdateRequest,
    ProfileResponse,
    StreakResponse,
)
from auth import hash_password, verify_password, create_access_token
from security import get_current_user

from services.streak import update_login_streak


def build_workout_plan(goal: str, days: int, equipment: str, level: str, minutes: int):
    goal = goal.lower().strip()
    days = max(3, min(6, days))
    equipment = equipment.lower().strip()
    level = level.lower().strip()
    minutes = max(15, min(90, minutes))

    if equipment == "dumbbells":
        push = ["DB Bench Press", "DB Shoulder Press", "Push-Ups"]
        pull = ["1-Arm DB Row", "DB Reverse Fly", "Bicep Curls"]
        legs = ["Goblet Squat", "DB RDL", "DB Lunges"]
        core = ["Plank", "Dead Bug", "Russian Twists"]
    elif equipment == "bands":
        push = ["Band Chest Press", "Band Shoulder Press", "Push-Ups"]
        pull = ["Band Rows", "Band Face Pulls", "Band Curls"]
        legs = ["Band Squats", "Band RDL", "Band Glute Bridge"]
        core = ["Plank", "Dead Bug", "Mountain Climbers"]
    else:
        push = ["Push-Ups", "Pike Push-Ups", "Dips (Chair)"]
        pull = ["Towel Rows (Door)", "Reverse Snow Angels", "Isometric Row Hold"]
        legs = ["Bodyweight Squats", "Split Squats", "Hip Thrusts"]
        core = ["Plank", "Dead Bug", "Leg Raises"]

    if level == "intermediate":
        sets = 4
        rep_range = "8-12"
        rest = "60-90s"
    else:
        sets = 3
        rep_range = "10-15"
        rest = "60s"

    finisher = None
    if goal == "fat_loss":
        finisher = f"Finisher: 8-12 min brisk cardio OR HIIT (30s on/30s off) within {minutes} min session."
    elif goal == "muscle_gain":
        finisher = "Finisher: Optional 1-2 extra sets for your weakest muscle group."

    templates = {
        3: ["Full Body A", "Full Body B", "Full Body C"],
        4: ["Upper A", "Lower A", "Upper B", "Lower B"],
        5: ["Push", "Pull", "Legs", "Upper", "Lower"],
        6: ["Push A", "Pull A", "Legs A", "Push B", "Pull B", "Legs B"],
    }
    split = templates[days]

    def mk_day(name, ex_list):
        return {
            "day_name": name,
            "exercises": [
                {"name": ex_list[0], "sets": sets, "reps": rep_range, "rest": rest},
                {"name": ex_list[1], "sets": sets, "reps": rep_range, "rest": rest},
                {"name": ex_list[2], "sets": sets, "reps": rep_range, "rest": rest},
                {"name": core[0], "sets": 3, "reps": "30-45s", "rest": "30s"},
            ],
        }

    weekly = []
    for name in split:
        if "Upper" in name or "Push" in name:
            weekly.append(mk_day(name, push))
        elif "Lower" in name or "Legs" in name:
            weekly.append(mk_day(name, legs))
        elif "Pull" in name:
            weekly.append(mk_day(name, pull))
        else:
            weekly.append(
                {
                    "day_name": name,
                    "exercises": [
                        {"name": legs[0], "sets": sets, "reps": rep_range, "rest": rest},
                        {"name": push[0], "sets": sets, "reps": rep_range, "rest": rest},
                        {"name": pull[0], "sets": sets, "reps": rep_range, "rest": rest},
                        {"name": core[0], "sets": 3, "reps": "30-45s", "rest": "30s"},
                    ],
                }
            )

    return {
        "days_per_week": days,
        "equipment": equipment,
        "level": level,
        "goal": goal,
        "notes": [
            "Warm up 5 minutes (light cardio + mobility).",
            "Pick a weight where last reps are challenging but clean.",
            "Progression: when you hit top reps for all sets, increase difficulty next time.",
        ],
        "finisher": finisher,
        "weekly_plan": weekly,
    }


app = FastAPI(title="HomeFit AI Coach")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/auth/signup", response_model=AuthResponse)
def signup(payload: SignupRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    try:
        pw_hash = hash_password(payload.password)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    user = User(email=payload.email, password_hash=pw_hash, is_pro=False)
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": str(user.id), "email": user.email})
    return {"access_token": token, "token_type": "bearer"}


@app.post("/auth/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    update_login_streak(db, user.id)

    token = create_access_token({"sub": str(user.id), "email": user.email})
    return {"access_token": token, "token_type": "bearer"}


@app.get("/me")
def me(user: User = Depends(get_current_user)):
    return {"id": user.id, "email": user.email, "is_pro": user.is_pro}


@app.get("/profile", response_model=ProfileResponse)
def get_profile(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first()

    plan = "pro" if user.is_pro else "free"
    status = "active"
    current_period_end = None

    if UserSubscription is not None:
        sub = db.query(UserSubscription).filter(UserSubscription.user_id == user.id).first()
        if sub:
            plan = sub.plan or plan
            status = sub.status or status
            current_period_end = sub.current_period_end

    return {
        "user_id": user.id,
        "email": user.email,
        "is_pro": user.is_pro,
        "registration_date": user.created_at,

        "birthdate": profile.birthdate if profile else None,
        "gender": profile.gender if profile else None,
        "height_cm": profile.height_cm if profile else None,
        "weight_kg": profile.weight_kg if profile else None,
        "activity_level": profile.activity_level if profile else None,
        "goal": profile.goal if profile else None,

        "plan": plan,
        "status": status,
        "current_period_end": current_period_end,
    }


@app.put("/profile", response_model=ProfileResponse)
def update_profile(payload: ProfileUpdateRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first()

    if not profile:
        profile = UserProfile(user_id=user.id)
        db.add(profile)

    if payload.birthdate is not None:
        profile.birthdate = payload.birthdate
    if payload.gender is not None:
        profile.gender = payload.gender
    if payload.height_cm is not None:
        profile.height_cm = payload.height_cm
    if payload.weight_kg is not None:
        profile.weight_kg = payload.weight_kg
    if payload.activity_level is not None:
        profile.activity_level = payload.activity_level
    if payload.goal is not None:
        profile.goal = payload.goal

    db.commit()
    db.refresh(profile)

    plan = "pro" if user.is_pro else "free"
    status = "active"
    current_period_end = None

    if UserSubscription is not None:
        sub = db.query(UserSubscription).filter(UserSubscription.user_id == user.id).first()
        if sub:
            plan = sub.plan or plan
            status = sub.status or status
            current_period_end = sub.current_period_end

    return {
        "user_id": user.id,
        "email": user.email,
        "is_pro": user.is_pro,
        "registration_date": user.created_at,

        "birthdate": profile.birthdate,
        "gender": profile.gender,
        "height_cm": profile.height_cm,
        "weight_kg": profile.weight_kg,
        "activity_level": profile.activity_level,
        "goal": profile.goal,

        "plan": plan,
        "status": status,
        "current_period_end": current_period_end,
    }


@app.get("/streak", response_model=StreakResponse)
def get_streak(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    streak = db.query(UserStreak).filter(UserStreak.user_id == user.id).first()
    if not streak:
        # Not logged in before / streak not created yet
        return {"current_streak": 0, "best_streak": 0, "last_login_date": None}

    return {
        "current_streak": streak.current_streak,
        "best_streak": streak.best_streak,
        "last_login_date": streak.last_login_date,
    }


# ---------------------------
# Existing AI endpoints
# ---------------------------

@app.post("/ai/food-check")
def food_check(payload: FoodCheckRequest, user: User = Depends(get_current_user)):
    food = payload.food.lower().strip()
    goal = payload.goal.lower().strip()

    high_cal = ["pizza", "burger", "fries", "donut", "cake", "ice cream"]
    proteins = ["chicken", "eggs", "tuna", "yogurt", "beef", "fish"]

    verdict = "yes"
    portion = "normal portion"
    tips = []

    if any(x in food for x in high_cal):
        verdict = "yes, but limit it"
        portion = "small portion"
        tips.append("This food is calorie-dense.")

    if any(x in food for x in proteins):
        tips.append("Good protein choice for muscle and satiety.")

    if goal == "fat_loss" and verdict != "yes":
        tips.append("Balance the rest of the day with high-protein, low-cal meals.")
    elif goal == "muscle_gain":
        tips.append("This can fit well if you meet your protein targets.")
    else:
        tips.append("As long as it fits your daily calories, it's okay.")

    return {
        "food": payload.food,
        "goal": goal,
        "verdict": verdict,
        "recommended_portion": portion,
        "tips": tips[:3],
    }


@app.post("/ai/workout-plan")
def workout_plan(payload: WorkoutPlanRequest, user: User = Depends(get_current_user)):
    return build_workout_plan(
        goal=payload.goal,
        days=payload.days_per_week,
        equipment=payload.equipment,
        level=payload.level,
        minutes=payload.minutes,
    )


@app.post("/ai/workout-plan/save")
def workout_plan_save(payload: WorkoutPlanRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    plan = build_workout_plan(
        goal=payload.goal,
        days=payload.days_per_week,
        equipment=payload.equipment,
        level=payload.level,
        minutes=payload.minutes,
    )

    row = WorkoutPlan(
        user_id=user.id,
        goal=plan["goal"],
        equipment=plan["equipment"],
        level=plan["level"],
        days_per_week=plan["days_per_week"],
        plan_json=json.dumps(plan),
    )
    db.add(row)
    db.commit()
    db.refresh(row)

    return {"saved": True, "plan_id": row.id, "plan": plan}


@app.get("/plans/latest")
def latest_plan(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    row = (
        db.query(WorkoutPlan)
        .filter(WorkoutPlan.user_id == user.id)
        .order_by(WorkoutPlan.created_at.desc())
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="No plan found")

    return json.loads(row.plan_json)


@app.post("/ai/coach/generate")
def ai_coach_generate(
    payload: dict,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    plan = generate_coach_plan(payload)

    row = WorkoutPlan(
        user_id=user.id,
        goal=payload.get("body_style", "lean"),
        equipment=payload.get("equipment", "dumbbells"),
        level=payload.get("level", "beginner"),
        days_per_week=payload.get("days_per_week", 4),
        plan_json=json.dumps(plan),
    )

    db.add(row)
    db.commit()
    db.refresh(row)

    return plan



@app.post("/auth/change-password")
def change_password(
    payload: ChangePasswordRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if not verify_password(payload.old_password, user.password_hash):
        raise HTTPException(status_code=400, detail="Old password is incorrect")

    if payload.old_password == payload.new_password:
        raise HTTPException(status_code=400, detail="New password must be different")

    user.password_hash = hash_password(payload.new_password)
    db.add(user)
    db.commit()
    return {"changed": True}

@app.get("/profile")
def get_profile(user: User = Depends(get_current_user)):
    return {
        "id": user.id,
        "email": user.email,
        "is_pro": user.is_pro,

        "created_at": user.created_at.isoformat() if getattr(user, "created_at", None) else None,
        "last_login_at": user.last_login_at.isoformat() if getattr(user, "last_login_at", None) else None,
        "streak_count": int(getattr(user, "streak_count", 0) or 0),

        "birthdate": user.birthdate.isoformat() if getattr(user, "birthdate", None) else None,
        "gender": getattr(user, "gender", None),
        "height_cm": getattr(user, "height_cm", None),
        "weight_kg": getattr(user, "weight_kg", None),
    }


@app.put("/profile")
def update_profile(payload: dict, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    bd = payload.get("birthdate")
    if bd:
        try:
            user.birthdate = date.fromisoformat(bd)
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid birthdate (use YYYY-MM-DD)")
    else:
        user.birthdate = None

    user.gender = payload.get("gender") or None

    hc = payload.get("height_cm")
    user.height_cm = int(hc) if hc not in (None, "") else None

    wk = payload.get("weight_kg")
    user.weight_kg = int(wk) if wk not in (None, "") else None

    db.add(user)
    db.commit()
    db.refresh(user)

    return {
        "id": user.id,
        "email": user.email,
        "is_pro": user.is_pro,

        "created_at": user.created_at.isoformat() if getattr(user, "created_at", None) else None,
        "last_login_at": user.last_login_at.isoformat() if getattr(user, "last_login_at", None) else None,
        "streak_count": int(getattr(user, "streak_count", 0) or 0),

        "birthdate": user.birthdate.isoformat() if getattr(user, "birthdate", None) else None,
        "gender": getattr(user, "gender", None),
        "height_cm": getattr(user, "height_cm", None),
        "weight_kg": getattr(user, "weight_kg", None),
    }