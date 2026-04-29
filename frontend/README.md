# FaaS Capital Frontend

Interface web complète pour FaaS Capital avec trois rôles utilisateur.

## 📁 Structure

```
frontend/
├── src/
│   ├── pages/
│   │   ├── LoginPage.jsx          # Page de connexion
│   │   ├── client/               # Dashboard Client
│   │   ├── partner/              # Dashboard Partner
│   │   └── admin/                # Dashboard Admin
│   ├── components/
│   │   └── layouts/              # Layouts des trois rôles
│   ├── stores/
│   │   └── authStore.js          # Zustand auth store
│   ├── styles/
│   │   └── index.css
│   ├── App.jsx
│   └── main.jsx
├── index.html
├── vite.config.js
├── package.json
└── tailwind.config.js
```

## 🚀 Installation

```bash
cd frontend
npm install
npm run dev
```

## 👥 Rôles Disponibles

### Client
- Consulter les tickets support
- Demander des analyses IA
- Gérer le profil

### Partner
- Gérer son portefeuille de clients
- Consulter les commissions
- Télécharger les rapports

### Admin
- Dashboard système
- Gestion des utilisateurs
- Logs d'audit
- Configuration système

## 🔐 Identifiants Demo

- **Admin** : admin@demo.com / demo123
- **Partner** : partner@demo.com / demo123
- **Client** : client@demo.com / demo123

## 🛠 Technos

- React 18
- React Router DOM 6
- Zustand (state management)
- Tailwind CSS
- Vite
- Lucide Icons
