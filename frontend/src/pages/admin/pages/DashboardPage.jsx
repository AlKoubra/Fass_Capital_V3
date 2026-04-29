import React, { useState, useEffect } from 'react';
import { Users, TrendingUp, AlertTriangle, CheckCircle, Loader } from 'lucide-react';
import { adminAPI } from '../../../api/client';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    adminAPI.getStats().then(res => setStats(res.data)).catch(() => {});
  }, []);

  const cards = stats ? [
    { icon: <Users className="w-8 h-8" />, label: 'Total Utilisateurs', value: stats.totalUsers, color: 'bg-blue-100 text-blue-600' },
    { icon: <TrendingUp className="w-8 h-8" />, label: 'Utilisateurs Actifs', value: stats.activeUsers, color: 'bg-green-100 text-green-600' },
    { icon: <AlertTriangle className="w-8 h-8" />, label: 'Tickets Ouverts', value: stats.openTickets, color: 'bg-red-100 text-red-600' },
    { icon: <CheckCircle className="w-8 h-8" />, label: 'Statut Système', value: stats.systemStatus, color: 'bg-green-100 text-green-600' },
  ] : [];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard Admin</h1>
        <p className="text-gray-600 mt-1">Vue d'ensemble du système</p>
      </div>

      {!stats && <div className="flex items-center justify-center h-40"><Loader className="w-8 h-8 animate-spin text-blue-500" /></div>}

      {stats && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {cards.map((card, idx) => (
              <div key={idx} className="bg-white rounded-xl shadow p-6">
                <div className={`inline-flex p-3 rounded-lg ${card.color} mb-4`}>{card.icon}</div>
                <p className="text-gray-600 text-sm">{card.label}</p>
                <p className="text-2xl font-bold text-gray-900">{card.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Santé du Système</h2>
              <div className="space-y-3">
                {[
                  { label: 'Base de données', status: 'Connectée', ok: true },
                  { label: 'API Server', status: 'Opérationnel', ok: true },
                  { label: 'Vector Store (Qdrant)', status: 'Running', ok: true },
                  { label: 'Agents IA', status: 'Actifs', ok: true },
                ].map(s => (
                  <div key={s.label} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                    <span className="text-gray-700 text-sm">{s.label}</span>
                    <span className={`text-sm font-semibold ${s.ok ? 'text-green-600' : 'text-red-600'}`}>{s.status}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Statistiques</h2>
              <div className="space-y-4">
                {[
                  { label: 'Utilisateurs enregistrés', value: stats.totalUsers, max: 5000, color: 'bg-blue-500' },
                  { label: 'Tickets totaux', value: stats.totalTickets, max: 100, color: 'bg-orange-500' },
                ].map(s => (
                  <div key={s.label}>
                    <div className="flex justify-between text-sm mb-1"><span className="text-gray-600">{s.label}</span><span className="font-semibold">{s.value}</span></div>
                    <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div className={`h-full ${s.color} rounded-full`} style={{ width: `${Math.min((s.value / s.max) * 100, 100)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
