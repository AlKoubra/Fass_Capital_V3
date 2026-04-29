"""Modèles SQLAlchemy — FaaS Capital."""
from __future__ import annotations

from datetime import datetime, date
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, Date, Text, ForeignKey
from sqlalchemy.orm import relationship

from .database import Base


def now():
    return datetime.utcnow()


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    name = Column(String, nullable=False)
    role = Column(String, nullable=False)  # admin | partner | client
    status = Column(String, default="active")
    company = Column(String, default="")
    created_at = Column(DateTime, default=now)

    tickets = relationship("Ticket", back_populates="user", cascade="all, delete-orphan")
    analyses = relationship("Analysis", back_populates="user", cascade="all, delete-orphan")
    invoices = relationship("Invoice", back_populates="user", cascade="all, delete-orphan")
    partner_clients = relationship("PartnerClient", back_populates="partner", cascade="all, delete-orphan")
    commissions = relationship("Commission", back_populates="partner", cascade="all, delete-orphan")
    reports = relationship("Report", back_populates="partner", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="user")


class Ticket(Base):
    __tablename__ = "tickets"
    id = Column(Integer, primary_key=True, index=True)
    ref = Column(String, unique=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String, nullable=False)
    description = Column(Text, default="")
    priority = Column(String, default="medium")  # low | medium | high
    status = Column(String, default="open")  # open | in_progress | resolved
    created_at = Column(DateTime, default=now)
    updated_at = Column(DateTime, default=now, onupdate=now)

    user = relationship("User", back_populates="tickets")


class Analysis(Base):
    __tablename__ = "analyses"
    id = Column(Integer, primary_key=True, index=True)
    ref = Column(String, unique=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    type = Column(String, nullable=False)
    status = Column(String, default="pending")  # pending | in_progress | completed
    result = Column(String, default="")
    confidence = Column(Float, default=0.0)
    details = Column(Text, default="")
    created_at = Column(DateTime, default=now)

    user = relationship("User", back_populates="analyses")


class PartnerClient(Base):
    __tablename__ = "partner_clients"
    id = Column(Integer, primary_key=True, index=True)
    ref = Column(String, unique=True, index=True)
    partner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)
    email = Column(String, default="")
    phone = Column(String, default="")
    status = Column(String, default="active")
    account_value = Column(Float, default=0.0)
    health_score = Column(Float, default=7.0)
    last_activity = Column(Date, default=date.today)
    created_at = Column(DateTime, default=now)

    partner = relationship("User", back_populates="partner_clients")


class Commission(Base):
    __tablename__ = "commissions"
    id = Column(Integer, primary_key=True, index=True)
    partner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    month = Column(String, nullable=False)
    amount = Column(Float, default=0.0)
    rate = Column(Float, default=0.025)
    active_clients = Column(Integer, default=0)
    status = Column(String, default="paid")  # paid | pending

    partner = relationship("User", back_populates="commissions")


class Report(Base):
    __tablename__ = "reports"
    id = Column(Integer, primary_key=True, index=True)
    ref = Column(String, unique=True, index=True)
    partner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)
    type = Column(String, default="Activité")
    format = Column(String, default="PDF")
    size = Column(String, default="1.0 MB")
    created_at = Column(DateTime, default=now)

    partner = relationship("User", back_populates="reports")


class Invoice(Base):
    __tablename__ = "invoices"
    id = Column(Integer, primary_key=True, index=True)
    ref = Column(String, unique=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    numero = Column(String, nullable=False)
    debiteur = Column(String, nullable=False)
    debiteur_email = Column(String, default="")
    montant = Column(Float, nullable=False)
    echeance_jours = Column(Integer, default=30)
    date_emission = Column(String, nullable=False)
    description = Column(Text, default="")
    status = Column(String, default="soumise")  # soumise | en_examen | approuvee | rejetee
    partner_notes = Column(Text, default="")
    analyse_ia = Column(Text, default="")  # JSON pipeline agents
    created_at = Column(DateTime, default=now)
    updated_at = Column(DateTime, default=now, onupdate=now)

    user = relationship("User", back_populates="invoices")


class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    user_name = Column(String, default="System")
    action = Column(String, nullable=False)
    resource = Column(String, default="")
    level = Column(String, default="info")  # info | warning | error
    created_at = Column(DateTime, default=now)

    user = relationship("User", back_populates="audit_logs")


class Setting(Base):
    __tablename__ = "settings"
    key = Column(String, primary_key=True)
    value = Column(Text, default="")
