#!/usr/bin/env bash
# Vérifie que la machine du stagiaire est prête pour la formation FaaS Capital.
# À exécuter LA VEILLE de la formation. ~10-15 min selon la connexion.
#
# Usage :
#   bash formation_stagiaires/starter/setup_check.sh
#
# Aucun effet de bord destructeur : ne supprime rien, ne modifie pas .env.

set -euo pipefail

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

ok()   { echo -e "${GREEN}✓${NC} $*"; }
warn() { echo -e "${YELLOW}⚠${NC} $*"; }
fail() { echo -e "${RED}✗${NC} $*"; FAILED=1; }

FAILED=0

echo "════════════════════════════════════════════════════════════"
echo " FaaS Capital — Setup check pour la formation"
echo "════════════════════════════════════════════════════════════"
echo

# ── 1. Outils requis ───────────────────────────────────────────────
echo "1. Outils en ligne de commande"

command -v git >/dev/null  && ok "git $(git --version | awk '{print $3}')"  || fail "git non installé"
command -v docker >/dev/null && ok "docker $(docker --version | awk '{print $3}' | tr -d ',')" || fail "docker non installé — https://docker.com"
command -v curl >/dev/null && ok "curl"  || fail "curl non installé"
command -v make >/dev/null && ok "make"  || warn "make absent (optionnel)"
command -v jq >/dev/null   && ok "jq"     || warn "jq absent (optionnel pour les démos)"
command -v python3 >/dev/null && ok "python3 $(python3 --version | awk '{print $2}')" || warn "python3 absent (optionnel hors Docker)"

if command -v docker >/dev/null; then
  if docker compose version >/dev/null 2>&1; then
    ok "docker compose $(docker compose version --short)"
  else
    fail "docker compose v2 non disponible — Docker Desktop doit être à jour"
  fi
fi
echo

# ── 2. Docker daemon up ────────────────────────────────────────────
echo "2. Docker daemon"
if docker info >/dev/null 2>&1; then
  ok "Docker daemon répond"
else
  fail "Docker daemon ne répond pas — démarrez Docker Desktop"
fi
echo

# ── 3. Ports libres ────────────────────────────────────────────────
echo "3. Ports requis libres"
for port in 8000 5432 6333 6334 3000 4000 11434; do
  if lsof -iTCP:$port -sTCP:LISTEN -P -n >/dev/null 2>&1; then
    PROC=$(lsof -iTCP:$port -sTCP:LISTEN -P -n 2>/dev/null | awk 'NR==2 {print $1, "(pid", $2")"}')
    warn "port $port déjà occupé par $PROC — pourra être déplacé via .env"
  else
    ok "port $port libre"
  fi
done
echo

# ── 4. Espace disque ───────────────────────────────────────────────
echo "4. Espace disque"
if [ "$(uname)" = "Darwin" ]; then
  AVAIL_GB=$(df -g . | awk 'NR==2 {print $4}')
else
  AVAIL_GB=$(df -BG . | awk 'NR==2 {print $4}' | tr -d 'G')
fi
if [ "${AVAIL_GB:-0}" -ge 15 ]; then
  ok "espace libre : ${AVAIL_GB} Go (minimum requis : 15 Go)"
else
  fail "espace libre insuffisant : ${AVAIL_GB} Go (minimum 15 Go)"
fi
echo

# ── 5. RAM ─────────────────────────────────────────────────────────
echo "5. RAM"
if [ "$(uname)" = "Darwin" ]; then
  TOTAL_GB=$(($(sysctl -n hw.memsize) / 1024 / 1024 / 1024))
else
  TOTAL_GB=$(($(awk '/MemTotal/ {print $2}' /proc/meminfo) / 1024 / 1024))
fi
if [ "${TOTAL_GB:-0}" -ge 16 ]; then
  ok "RAM totale : ${TOTAL_GB} Go (Ollama Qwen possible)"
elif [ "${TOTAL_GB:-0}" -ge 8 ]; then
  warn "RAM totale : ${TOTAL_GB} Go (suffisant cloud LLM, insuffisant Ollama)"
else
  fail "RAM totale : ${TOTAL_GB} Go (minimum 8 Go)"
fi
echo

# ── 6. Pull des images Docker (optionnel mais recommandé) ──────────
echo "6. Pré-pull des images Docker (gain de temps le jour J)"
if [ "${1:-}" = "--pull" ]; then
  for image in postgres:16.4-alpine qdrant/qdrant:v1.12.1 ollama/ollama:0.4.1; do
    echo "   pulling $image ..."
    if docker pull "$image" >/dev/null 2>&1; then
      ok "pulled $image"
    else
      warn "échec pull $image (réseau ?)"
    fi
  done
else
  echo "   (skip — relancer avec ${YELLOW}bash setup_check.sh --pull${NC} pour pré-télécharger)"
fi
echo

# ── 7. Connectivité réseau ─────────────────────────────────────────
echo "7. Connectivité"
for host in registry-1.docker.io api.anthropic.com ollama.com; do
  if curl -sS -o /dev/null --max-time 5 "https://$host"; then
    ok "$host atteignable"
  else
    warn "$host non atteignable — vérifier le proxy"
  fi
done
echo

# ── 8. Smoke test du repo (si on est dedans) ───────────────────────
echo "8. Repo FaaS Capital"
if [ -f "docker-compose.yml" ] && [ -d "src/faas" ]; then
  ok "repo détecté : $(pwd)"
  if [ -f ".env" ]; then
    ok ".env présent"
  else
    warn ".env absent — exécuter : cp .env.example .env"
  fi
else
  warn "pas dans un repo FaaS Capital — git clone <url> requis"
fi
echo

# ── Résumé ─────────────────────────────────────────────────────────
echo "════════════════════════════════════════════════════════════"
if [ "$FAILED" = "1" ]; then
  echo -e "${RED} ✗ Pré-requis incomplets — corriger avant la formation${NC}"
  exit 1
else
  echo -e "${GREEN} ✓ Prêt pour la formation FaaS Capital${NC}"
  echo
  echo "Prochaine étape :"
  echo "  cp .env.example .env  # éditer ANTHROPIC_API_KEY si besoin"
  echo "  docker compose up -d postgres qdrant api"
  echo "  open http://localhost:8000/"
fi
echo "════════════════════════════════════════════════════════════"
