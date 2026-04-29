"""Seed initial — crée un tenant + 3 utilisateurs de démo (admin, partenaire, client).

Idempotent : ne crée rien si les utilisateurs existent déjà.

Usage :
    # Via docker (recommandé pour la formation) :
    docker compose exec api python -m scripts.seed_demo

    # Hors docker (depuis la racine du projet, venv activé) :
    python -m scripts.seed_demo
"""
from __future__ import annotations

import sys
from uuid import uuid4

from sqlalchemy import select

from src.faas.auth.password import hash_password
from src.faas.domain.models.tenant import Tenant
from src.faas.domain.models.user import User
from src.faas.infra.db import get_session_factory


# Identifiants démo (volontairement triviaux pour la formation)
DEMO_TENANT_NAME = "FaaS Capital — Démo"
DEMO_USERS: list[dict[str, str]] = [
    {"email": "admin@faas.local",      "password": "admin1234",       "role": "administrateur"},
    {"email": "partenaire@faas.local", "password": "partenaire1234",  "role": "partenaire"},
    {"email": "client@faas.local",     "password": "client1234",      "role": "client"},
]


def main() -> int:
    session_factory = get_session_factory()
    with session_factory() as session:
        # Tenant : recherche ou création
        tenant = session.execute(
            select(Tenant).where(Tenant.nom == DEMO_TENANT_NAME)
        ).scalar_one_or_none()
        if tenant is None:
            tenant = Tenant(id=uuid4(), nom=DEMO_TENANT_NAME, statut="ACTIF")
            session.add(tenant)
            session.flush()
            print(f"[seed] tenant créé : {tenant.id} — {tenant.nom}")
        else:
            print(f"[seed] tenant existant : {tenant.id} — {tenant.nom}")

        # Utilisateurs : un par rôle
        created = 0
        skipped = 0
        for spec in DEMO_USERS:
            existing = session.execute(
                select(User).where(User.email == spec["email"])
            ).scalar_one_or_none()
            if existing is not None:
                print(f"[seed] user existant   : {spec['email']} ({spec['role']})")
                skipped += 1
                continue
            user = User(
                id=uuid4(),
                email=spec["email"],
                password_hash=hash_password(spec["password"]),
                role=spec["role"],
                tenant_id=tenant.id,
                statut="ACTIF",
            )
            session.add(user)
            created += 1
            print(f"[seed] user créé       : {spec['email']} / {spec['password']} ({spec['role']})")

        session.commit()

    print()
    print(f"[seed] terminé — créés: {created}, existants: {skipped}")
    print()
    print("Identifiants de démo (à utiliser sur /client/login) :")
    for spec in DEMO_USERS:
        print(f"  {spec['role']:15s} → {spec['email']}  /  {spec['password']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
