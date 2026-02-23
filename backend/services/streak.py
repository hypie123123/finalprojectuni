from datetime import date, timedelta
from sqlalchemy.orm import Session
from models import UserStreak

def update_login_streak(db: Session, user_id: int) -> UserStreak:
    today = date.today()

    streak = db.query(UserStreak).filter(UserStreak.user_id == user_id).first()
    if not streak:
        streak = UserStreak(
            user_id=user_id,
            current_streak=1,
            best_streak=1,
            last_login_date=today,
        )
        db.add(streak)
        db.commit()
        db.refresh(streak)
        return streak

    if streak.last_login_date == today:
        return streak

    if streak.last_login_date == (today - timedelta(days=1)):
        streak.current_streak += 1
    else:
        streak.current_streak = 1

    if streak.current_streak > streak.best_streak:
        streak.best_streak = streak.current_streak

    streak.last_login_date = today
    db.commit()
    db.refresh(streak)
    return streak
