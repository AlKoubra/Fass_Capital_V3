"""FaaS Capital — API FastAPI."""
from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import Base, engine
from .routers import auth, clients, partners, admin
from .seed import seed

# Crée les tables et injecte les données démo au démarrage
Base.metadata.create_all(bind=engine)
seed()

app = FastAPI(title="FaaS Capital API", version="1.0.0", docs_url="/api/docs", redoc_url="/api/redoc", openapi_url="/api/openapi.json")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174", "http://localhost:5175", "http://localhost:5176", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api")
app.include_router(clients.router, prefix="/api")
app.include_router(partners.router, prefix="/api")
app.include_router(admin.router, prefix="/api")


@app.get("/health")
def health():
    return {"status": "ok", "service": "FaaS Capital API"}


@app.get("/api")
def api_root():
    return {"message": "FaaS Capital API", "docs": "/api/docs"}
