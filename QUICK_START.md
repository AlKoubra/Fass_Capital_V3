# 🚀 FaaS Capital - Complete Installation Guide

## Project Structure

```
frontend_faas_capital/
├── 📁 frontend/              # React Application
│   ├── src/
│   │   ├── pages/            # Pages par rôle
│   │   ├── components/       # Components réutilisables
│   │   ├── stores/           # Zustand state
│   │   ├── styles/           # CSS global
│   │   ├── App.jsx           # Router principal
│   │   └── main.jsx          # Entry point
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── package.json
│   └── README.md
│
├── 📁 bolts/                 # 24 Jalons de développement
│   ├── phase1/               # Bootstrap (5 bolts)
│   ├── phase2/               # Domaine & RAG (5 bolts)
│   ├── phase3/               # Agents & API (5 bolts)
│   ├── phase4/               # Frontends (5 bolts)
│   ├── phase5/               # Industrialisation (4 bolts)
│   ├── DASHBOARD.md          # Tracker de progression
│   └── README.md             # Guide des bolts
│
└── 📄 Other files
    ├── Dockerfile
    ├── docker-compose.yml
    └── bolts.md
```

## ⚡ Quick Start

### 1️⃣ Installation des dépendances frontend

```bash
cd frontend
npm install
```

### 2️⃣ Démarrer le serveur de développement

```bash
npm run dev
```

L'application sera disponible sur `http://localhost:5173`

### 3️⃣ Comptes de test

| Rôle | Email | Password |
|------|-------|----------|
| 👤 Client | client@demo.com | demo123 |
| 🤝 Partner | partner@demo.com | demo123 |
| 👨‍💼 Admin | admin@demo.com | demo123 |

---

## 🎯 Interfaces Disponibles

### 🔐 Login Page
- Interface de connexion moderne et responsive
- Boutons de demo pour test rapide
- Authentification JWT

### 👤 Client Dashboard
- **Tickets** : Voir et gérer les tickets support
- **Analysis** : Consulter les rapports IA
- **Profile** : Gérer le profil client

### 🤝 Partner Dashboard
- **Clients** : Gérer son portefeuille
- **Commissions** : Consulter les gains
- **Reports** : Télécharger les rapports

### 👨‍💼 Admin Dashboard
- **Dashboard** : Vue système globale
- **Users** : CRUD utilisateurs
- **Audit** : Consulter tous les logs
- **Settings** : Configuration système

---

## 🛠 Technos Utilisées

- **Frontend** : React 18 + Vite
- **Routing** : React Router v6
- **State** : Zustand
- **Styling** : Tailwind CSS
- **Icons** : Lucide React
- **HTTP** : Axios
- **Build** : Vite

---

## 📝 Prochaines étapes (Bolts)

### Phase 1 - Bootstrap
- [x] 00 Squelette ✅
- [ ] 01 Config
- [ ] 02 DB Init
- [ ] 03 Auth RBAC
- [ ] 04 Audit Log

### Phase 2 - Domaine & RAG
- [ ] 05 Client Domain
- [ ] 06 Ticket/Facture
- [ ] 07 RAG Infra
- [ ] 08 Corpus Index
- [ ] 09 Schemas Agents

### Phase 3 - Agents & API
- [ ] 10 Tools Agents
- [ ] 11 Agent Fraude
- [ ] 12 Agent Analyste
- [ ] 13 ValidationGate
- [ ] 14 API REST

### Phase 4 - Frontends
- [x] 15 Observabilité ✅
- [x] 16 Front Client ✅
- [x] 17 Front Partenaire ✅
- [x] 18 Front Admin ✅
- [ ] 19 Mailing

### Phase 5 - Industrialisation
- [ ] 20 Docker
- [ ] 21 CI/CD
- [ ] 22 Durcissement
- [ ] 23 Starter Péda

---

## 🔗 Ressources

- 📊 [Dashboard Tracker](./bolts/DASHBOARD.md)
- 📚 [Index des 24 Bolts](./bolts/README.md)
- 🎨 [Frontend README](./frontend/README.md)

---

## 💡 Tips

1. Les changements au frontend se rechargent automatiquement en dev (HMR)
2. Utiliser les demo accounts pour tester rapidement
3. Chaque rôle a son layout et ses pages dédiées
4. Le state utilisateur est sauvegardé localement (Zustand persist)

---

## 🐛 Troubleshooting

**Frontend ne démarre pas ?**
```bash
rm -rf node_modules package-lock.json
npm install
npm run dev
```

**Port 5173 déjà utilisé ?**
```bash
npm run dev -- --port 3000
```

**Besoin de construire pour prod ?**
```bash
npm run build
npm run preview
```

---

**Made with ❤️ for FaaS Capital**
