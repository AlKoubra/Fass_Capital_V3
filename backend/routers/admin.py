"""Admin routes — users, stats, audit, settings."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..database import get_db
from .. import models
from ..auth import require_role, hash_password
from ..audit import log_action

router = APIRouter(prefix="/admin", tags=["admin"])


def _user_out(u: models.User) -> dict:
    return {"id": u.id, "name": u.name, "email": u.email, "role": u.role, "status": u.status, "company": u.company or "",
            "createdAt": u.created_at.isoformat() if u.created_at else ""}


# ── Stats ──────────────────────────────────────────────────────────────────

@router.get("/stats")
def get_stats(current_user: models.User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    total_users = db.query(models.User).count()
    active_users = db.query(models.User).filter(models.User.status == "active").count()
    total_tickets = db.query(models.Ticket).count()
    open_tickets = db.query(models.Ticket).filter(models.Ticket.status == "open").count()
    return {
        "totalUsers": total_users,
        "activeUsers": active_users,
        "totalTickets": total_tickets,
        "openTickets": open_tickets,
        "systemStatus": "OK",
        "activeSessions": active_users,
    }


# ── Users ──────────────────────────────────────────────────────────────────

class UserCreate(BaseModel):
    name: str
    email: str
    password: str
    role: str = "client"
    status: str = "active"
    company: str = ""


class UserUpdate(BaseModel):
    name: str | None = None
    email: str | None = None
    password: str | None = None
    role: str | None = None
    status: str | None = None
    company: str | None = None


@router.get("/users")
def get_users(current_user: models.User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    users = db.query(models.User).order_by(models.User.created_at).all()
    return [_user_out(u) for u in users]


@router.post("/users")
def create_user(data: UserCreate, current_user: models.User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    if db.query(models.User).filter(models.User.email == data.email).first():
        raise HTTPException(400, "Email déjà utilisé")
    user = models.User(email=data.email, password_hash=hash_password(data.password), name=data.name, role=data.role, status=data.status, company=data.company)
    db.add(user)
    db.commit()
    db.refresh(user)
    log_action(db, user_id=current_user.id, user_name=current_user.name, action="Utilisateur créé", resource=user.email, level="info")
    return _user_out(user)


@router.put("/users/{user_id}")
def update_user(user_id: int, data: UserUpdate, current_user: models.User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(404, "Utilisateur introuvable")
    update = data.model_dump(exclude_none=True)
    if "password" in update:
        user.password_hash = hash_password(update.pop("password"))
    for k, v in update.items():
        setattr(user, k, v)
    db.commit()
    db.refresh(user)
    log_action(db, user_id=current_user.id, user_name=current_user.name, action="Utilisateur modifié", resource=user.email, level="info")
    return _user_out(user)


@router.delete("/users/{user_id}")
def delete_user(user_id: int, current_user: models.User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(404, "Utilisateur introuvable")
    if user.id == current_user.id:
        raise HTTPException(400, "Impossible de supprimer son propre compte")
    email = user.email
    db.delete(user)
    db.commit()
    log_action(db, user_id=current_user.id, user_name=current_user.name, action="Utilisateur supprimé", resource=email, level="warning")
    return {"message": "Utilisateur supprimé"}


# ── Audit ──────────────────────────────────────────────────────────────────

@router.get("/audit")
def get_audit(current_user: models.User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    logs = db.query(models.AuditLog).order_by(models.AuditLog.created_at.desc()).limit(200).all()
    return [
        {"id": l.id, "user": l.user_name, "action": l.action, "resource": l.resource,
         "level": l.level, "timestamp": l.created_at.strftime("%Y-%m-%d %H:%M") if l.created_at else ""}
        for l in logs
    ]


# ── Settings ───────────────────────────────────────────────────────────────

SETTING_DEFAULTS = {
    "appName": "FaaS Capital",
    "maxUsers": "5000",
    "apiTimeout": "30",
    "maintenanceMode": "false",
    "emailNotifications": "true",
    "logLevel": "INFO",
}


@router.get("/settings")
def get_settings(current_user: models.User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    rows = {s.key: s.value for s in db.query(models.Setting).all()}
    result = {}
    for k, default in SETTING_DEFAULTS.items():
        val = rows.get(k, default)
        if val in ("true", "false"):
            result[k] = val == "true"
        elif val.isdigit():
            result[k] = int(val)
        else:
            result[k] = val
    return result


@router.put("/settings")
def update_settings(data: dict, current_user: models.User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    for k, v in data.items():
        setting = db.query(models.Setting).filter(models.Setting.key == k).first()
        if setting:
            setting.value = str(v)
        else:
            db.add(models.Setting(key=k, value=str(v)))
    db.commit()
    log_action(db, user_id=current_user.id, user_name=current_user.name, action="Paramètres modifiés", resource="Système")
    return {"message": "Paramètres enregistrés"}
