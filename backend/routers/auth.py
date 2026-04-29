"""Auth endpoints."""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..database import get_db
from .. import models
from ..auth import verify_password, create_access_token, hash_password, get_current_user
from ..audit import log_action

router = APIRouter(prefix="/auth", tags=["auth"])


class LoginRequest(BaseModel):
    email: str
    password: str


class RegisterRequest(BaseModel):
    email: str
    password: str
    name: str
    role: str = "client"
    company: str = ""


@router.post("/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == data.email).first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Email ou mot de passe incorrect")
    if user.status != "active":
        raise HTTPException(status_code=403, detail="Compte désactivé")

    token = create_access_token({"sub": str(user.id), "role": user.role})
    log_action(db, user_id=user.id, user_name=user.name, action="Connexion", resource="Système", level="info")
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "name": user.name,
            "roles": [user.role],
            "company": user.company,
            "status": user.status,
        },
    }


@router.post("/logout")
def logout(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    log_action(db, user_id=current_user.id, user_name=current_user.name, action="Déconnexion", resource="Système")
    return {"message": "Déconnecté"}


@router.post("/register")
def register(data: RegisterRequest, db: Session = Depends(get_db)):
    if db.query(models.User).filter(models.User.email == data.email).first():
        raise HTTPException(status_code=400, detail="Email déjà utilisé")
    user = models.User(
        email=data.email,
        password_hash=hash_password(data.password),
        name=data.name,
        role=data.role,
        company=data.company,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"message": "Compte créé", "id": user.id}
