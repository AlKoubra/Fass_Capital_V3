import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { AlertCircle, LogIn, TrendingUp, Shield, BarChart2 } from 'lucide-react';

const DEMO_ACCOUNTS = [
  { email: 'client@demo.com', role: 'Client', color: 'blue', icon: '👤' },
  { email: 'partner@demo.com', role: 'Partner', color: 'purple', icon: '🤝' },
  { email: 'admin@demo.com', role: 'Admin', color: 'rose', icon: '⚙️' },
];

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await login(email, password);

    if (result.success) {
      const user = useAuthStore.getState().user;
      if (user?.roles?.includes('admin')) navigate('/admin');
      else if (user?.roles?.includes('partner')) navigate('/partner');
      else navigate('/client');
    } else {
      setError(result.error || 'Connexion échouée');
    }

    setLoading(false);
  };

  const quickLogin = async (demoEmail) => {
    setEmail(demoEmail);
    setPassword('demo123');
    setLoading(true);
    setError('');

    const result = await login(demoEmail, 'demo123');

    if (result.success) {
      const user = useAuthStore.getState().user;
      if (user?.roles?.includes('admin')) navigate('/admin');
      else if (user?.roles?.includes('partner')) navigate('/partner');
      else navigate('/client');
    } else {
      setError(result.error || 'Connexion échouée');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-4">

      {/* Background decorative blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-500 rounded-full opacity-10 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-indigo-500 rounded-full opacity-10 blur-3xl" />
      </div>

      <div className="relative w-full max-w-5xl flex flex-col lg:flex-row gap-8 items-center">

        {/* Left panel — branding */}
        <div className="hidden lg:flex flex-col flex-1 text-white space-y-8 px-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center shadow-lg">
              <span className="text-xl font-black text-white">FC</span>
            </div>
            <span className="text-2xl font-bold tracking-tight">FaaS Capital</span>
          </div>

          <div>
            <h1 className="text-4xl font-extrabold leading-tight mb-4">
              Financial AI<br />Analysis System
            </h1>
            <p className="text-slate-400 text-lg leading-relaxed">
              Plateforme multi-rôles pour la gestion intelligente des actifs financiers.
            </p>
          </div>

          <div className="space-y-4">
            {[
              { icon: <TrendingUp className="w-5 h-5" />, label: 'Analyse IA en temps réel' },
              { icon: <Shield className="w-5 h-5" />, label: 'Détection de fraude avancée' },
              { icon: <BarChart2 className="w-5 h-5" />, label: 'Rapports & tableaux de bord' },
            ].map((f) => (
              <div key={f.label} className="flex items-center gap-3 text-slate-300">
                <div className="w-9 h-9 bg-blue-900 rounded-lg flex items-center justify-center text-blue-400 shrink-0">
                  {f.icon}
                </div>
                <span className="text-sm">{f.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right panel — login card */}
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex lg:hidden flex-col items-center mb-8 text-white">
            <div className="w-14 h-14 bg-blue-500 rounded-2xl flex items-center justify-center shadow-lg mb-3">
              <span className="text-2xl font-black">FC</span>
            </div>
            <h1 className="text-2xl font-bold">FaaS Capital</h1>
            <p className="text-slate-400 text-sm mt-1">Financial AI Analysis System</p>
          </div>

          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl shadow-2xl p-8">
            <h2 className="text-white text-xl font-semibold mb-1">Connexion</h2>
            <p className="text-slate-400 text-sm mb-6">Accédez à votre espace</p>

            {error && (
              <div className="flex items-center gap-3 p-3 bg-red-500/10 border border-red-500/30 rounded-xl mb-4">
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
                <span className="text-sm text-red-300">{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="votre@email.com"
                  className="w-full px-4 py-2.5 bg-white/10 border border-white/20 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">
                  Mot de passe
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-2.5 bg-white/10 border border-white/20 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 disabled:opacity-60 text-white font-semibold rounded-xl transition shadow-lg shadow-blue-900/40"
              >
                {loading ? (
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <LogIn className="w-4 h-4" />
                )}
                {loading ? 'Connexion...' : 'Se connecter'}
              </button>
            </form>

            {/* Divider */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/10" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-3 bg-transparent text-slate-500">Comptes de démonstration</span>
              </div>
            </div>

            {/* Demo buttons */}
            <div className="grid grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => quickLogin(acc.email)}
                  disabled={loading}
                  className="flex flex-col items-center gap-1.5 px-2 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-slate-300 hover:text-white disabled:opacity-50 transition cursor-pointer"
                >
                  <span className="text-xl">{acc.icon}</span>
                  <span className="text-xs font-medium">{acc.role}</span>
                </button>
              ))}
            </div>
          </div>

          <p className="text-center text-slate-600 text-xs mt-6">
            © 2024 FaaS Capital. Tous droits réservés.
          </p>
        </div>
      </div>
    </div>
  );
}
