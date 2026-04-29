"""Audit log helper."""
from sqlalchemy.orm import Session
from . import models


def log_action(db: Session, *, user_id: int | None, user_name: str, action: str, resource: str = "", level: str = "info"):
    entry = models.AuditLog(user_id=user_id, user_name=user_name, action=action, resource=resource, level=level)
    db.add(entry)
    db.commit()
