import React, { useState, useEffect } from 'react';
import { Building2, TrendingUp, Eye, X, Mail, Phone, Plus, Check, Loader } from 'lucide-react';
import { partnerAPI } from '../../../api/client';
import { useToast } from '../../../components/Toast';

const EMPTY = { name: '', email: '', phone: '', account_value: 0, health_score: 7 };

export default function ClientsPage() {
  const { show, ToastEl } = useToast();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewClient, setViewClient] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    partnerAPI.getClients().then(res => setClients(res.data)).catch(() => show('Erreur de chargement', 'error')).finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      const res = await partnerAPI.createClient(form);
      setClients(c => [...c, res.data]);
      setShowCreate(false); setForm(EMPTY);
      show(`Client "${res.data.name}" créé`);
    } catch (e) { show(e.response?.data?.detail || 'Erreur', 'error'); }
    finally { setSaving(false); }
  };

  const total = clients.reduce((s, c) => s + (c.accountValue || 0), 0);

  if (loading) return <div className="flex items-center justify-center h-64"><Loader className="w-8 h-8 animate-spin text-blue-500" /></div>;

  return (
    <div>
      {ToastEl}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Mes Clients</h1>
          <p className="text-gray-600 mt-1">{clients.length} client{clients.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => { setForm(EMPTY); setShowCreate(true); }} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium shadow">
          <Plus className="w-4 h-4" /> Ajouter un client
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { icon: <Building2 className="w-7 h-7 text-blue-600" />, label: 'Total', value: clients.length },
          { icon: <TrendingUp className="w-7 h-7 text-green-600" />, label: 'Actifs', value: clients.filter(c => c.status === 'active').length },
          { icon: <span className="text-xl font-bold text-yellow-600">€</span>, label: 'Portefeuille', value: `€${(total / 1000).toFixed(0)}K` },
        ].map((s, i) => (
          <div key={i} className="bg-white p-4 rounded-xl shadow flex items-center gap-3">
            <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center">{s.icon}</div>
            <div><p className="text-gray-600 text-sm">{s.label}</p><p className="text-2xl font-bold">{s.value}</p></div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>{['Client', 'Statut', 'Valeur', 'Santé', 'Dernière activité', 'Action'].map(h => <th key={h} className="px-6 py-3 text-left text-sm font-semibold text-gray-700">{h}</th>)}</tr>
          </thead>
          <tbody>
            {clients.length === 0 && <tr><td colSpan={6} className="px-6 py-10 text-center text-gray-400">Aucun client</td></tr>}
            {clients.map(client => (
              <tr key={client.id} className="border-b hover:bg-gray-50 transition">
                <td className="px-6 py-4"><p className="font-medium text-gray-900">{client.name}</p><p className="text-xs text-gray-500">{client.ref}</p></td>
                <td className="px-6 py-4"><span className={`px-2 py-1 rounded-full text-xs font-medium ${client.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{client.status === 'active' ? 'Actif' : 'Inactif'}</span></td>
                <td className="px-6 py-4 font-medium text-gray-900">€{((client.accountValue || 0) / 1000).toFixed(0)}K</td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden"><div className={`h-full rounded-full ${client.health >= 8 ? 'bg-green-500' : client.health >= 6 ? 'bg-yellow-500' : 'bg-red-500'}`} style={{ width: `${(client.health || 0) * 10}%` }} /></div>
                    <span className="text-sm font-medium">{client.health}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">{client.lastActivity}</td>
                <td className="px-6 py-4"><button onClick={() => setViewClient(client)} className="flex items-center gap-1 text-blue-600 hover:text-blue-800 text-sm font-medium hover:underline"><Eye className="w-4 h-4" />Voir</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add client modal */}
      {showCreate && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-lg font-semibold">Nouveau client</h2>
              <button onClick={() => setShowCreate(false)} className="hover:bg-gray-100 p-1 rounded-lg"><X className="w-5 h-5 text-gray-500" /></button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              {[['name', 'Nom *', 'text', true], ['email', 'Email', 'email', false], ['phone', 'Téléphone', 'tel', false]].map(([k, l, t, r]) => (
                <div key={k}><label className="block text-sm font-medium text-gray-700 mb-1">{l}</label>
                  <input required={r} type={t} value={form[k]} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" /></div>
              ))}
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Valeur (€)</label>
                  <input type="number" value={form.account_value} onChange={e => setForm(f => ({ ...f, account_value: Number(e.target.value) }))} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Score santé (/10)</label>
                  <input type="number" min="0" max="10" step="0.1" value={form.health_score} onChange={e => setForm(f => ({ ...f, health_score: Number(e.target.value) }))} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" /></div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving} className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-50">
                  {saving ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Check className="w-4 h-4" />}Créer
                </button>
                <button type="button" onClick={() => setShowCreate(false)} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Annuler</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View modal */}
      {viewClient && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center"><Building2 className="w-5 h-5 text-blue-600" /></div>
                <div><h2 className="text-lg font-semibold">{viewClient.name}</h2><p className="text-xs text-gray-500">{viewClient.ref}</p></div>
              </div>
              <button onClick={() => setViewClient(null)} className="hover:bg-gray-100 p-1 rounded-lg"><X className="w-5 h-5 text-gray-500" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { icon: <Mail className="w-4 h-4" />, label: 'Email', value: viewClient.email || '—' },
                  { icon: <Phone className="w-4 h-4" />, label: 'Téléphone', value: viewClient.phone || '—' },
                  { icon: null, label: 'Dernière activité', value: viewClient.lastActivity },
                  { icon: <span className="font-bold text-sm">€</span>, label: 'Valeur', value: `€${((viewClient.accountValue || 0) / 1000).toFixed(0)}K` },
                ].map((item, i) => (
                  <div key={i} className="bg-gray-50 rounded-lg p-3">
                    <div className="flex items-center gap-1.5 text-gray-500 mb-1">{item.icon}<span className="text-xs">{item.label}</span></div>
                    <p className="font-medium text-gray-900 text-sm">{item.value}</p>
                  </div>
                ))}
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-500 mb-2">Score de santé</p>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-3 bg-gray-200 rounded-full overflow-hidden"><div className={`h-full rounded-full ${viewClient.health >= 8 ? 'bg-green-500' : viewClient.health >= 6 ? 'bg-yellow-500' : 'bg-red-500'}`} style={{ width: `${(viewClient.health || 0) * 10}%` }} /></div>
                  <span className="font-bold">{viewClient.health}/10</span>
                </div>
              </div>
              <button onClick={() => { show(`Email envoyé à ${viewClient.name}`); setViewClient(null); }} className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium">
                <Mail className="w-4 h-4" /> Contacter
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
