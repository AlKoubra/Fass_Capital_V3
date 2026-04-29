import React, { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle, Clock, Plus, X, Eye, Check, Loader } from 'lucide-react';
import { clientAPI } from '../../../api/client';
import { useToast } from '../../../components/Toast';

const statusConfig = {
  open: { icon: <AlertCircle className="w-4 h-4" />, label: 'Ouvert', badge: 'bg-red-100 text-red-700' },
  in_progress: { icon: <Clock className="w-4 h-4" />, label: 'En cours', badge: 'bg-blue-100 text-blue-700' },
  resolved: { icon: <CheckCircle className="w-4 h-4" />, label: 'Résolu', badge: 'bg-green-100 text-green-700' },
};
const priorityColors = { high: 'bg-red-100 text-red-700', medium: 'bg-yellow-100 text-yellow-700', low: 'bg-green-100 text-green-700' };
const EMPTY = { title: '', priority: 'medium', description: '' };

export default function TicketsPage() {
  const { show, ToastEl } = useToast();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [viewTicket, setViewTicket] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const res = await clientAPI.getTickets();
      setTickets(res.data);
    } catch { show('Erreur de chargement des tickets', 'error'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await clientAPI.createTicket(form);
      setTickets(t => [res.data, ...t]);
      setShowCreate(false);
      setForm(EMPTY);
      show(`Ticket ${res.data.ref} créé avec succès`);
    } catch { show('Erreur lors de la création', 'error'); }
    finally { setSaving(false); }
  };

  const closeTicket = async (id) => {
    try {
      const res = await clientAPI.updateTicket ? await clientAPI.updateTicket(id, { status: 'resolved' })
        : await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/clients/tickets/${id}`, {
            method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('auth-store') ? JSON.parse(localStorage.getItem('auth-store'))?.state?.token : ''}` },
            body: JSON.stringify({ status: 'resolved' }),
          });
      setTickets(t => t.map(tk => tk.id === id ? { ...tk, status: 'resolved' } : tk));
      setViewTicket(null);
      show('Ticket marqué comme résolu');
    } catch { show('Erreur lors de la mise à jour', 'error'); }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader className="w-8 h-8 animate-spin text-blue-500" /></div>;

  return (
    <div>
      {ToastEl}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Tickets Support</h1>
          <p className="text-gray-600 mt-1">{tickets.length} ticket{tickets.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => { setForm(EMPTY); setShowCreate(true); }} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium shadow">
          <Plus className="w-4 h-4" /> Nouveau ticket
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { key: 'open', label: 'Ouverts', icon: <AlertCircle className="w-7 h-7 text-red-500" /> },
          { key: 'in_progress', label: 'En cours', icon: <Clock className="w-7 h-7 text-blue-500" /> },
          { key: 'resolved', label: 'Résolus', icon: <CheckCircle className="w-7 h-7 text-green-500" /> },
        ].map(s => (
          <div key={s.key} className="bg-white p-4 rounded-xl shadow flex items-center gap-3">
            {s.icon}
            <div><p className="text-gray-600 text-sm">{s.label}</p><p className="text-2xl font-bold">{tickets.filter(t => t.status === s.key).length}</p></div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Réf</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Titre</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Statut</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Priorité</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Mis à jour</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Action</th>
            </tr>
          </thead>
          <tbody>
            {tickets.length === 0 && <tr><td colSpan={6} className="px-6 py-10 text-center text-gray-400">Aucun ticket</td></tr>}
            {tickets.map(ticket => {
              const sc = statusConfig[ticket.status] || statusConfig.open;
              return (
                <tr key={ticket.id} className="border-b hover:bg-gray-50 transition">
                  <td className="px-6 py-4 text-sm font-mono text-blue-600 font-medium">{ticket.ref}</td>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{ticket.title}</td>
                  <td className="px-6 py-4"><span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium ${sc.badge}`}>{sc.icon}{sc.label}</span></td>
                  <td className="px-6 py-4"><span className={`px-2 py-1 rounded text-xs font-medium ${priorityColors[ticket.priority]}`}>{ticket.priority === 'high' ? 'HAUTE' : ticket.priority === 'medium' ? 'MOYENNE' : 'BASSE'}</span></td>
                  <td className="px-6 py-4 text-sm text-gray-500">{ticket.updated}</td>
                  <td className="px-6 py-4"><button onClick={() => setViewTicket(ticket)} className="flex items-center gap-1 text-blue-600 hover:text-blue-800 text-sm font-medium hover:underline"><Eye className="w-4 h-4" />Voir</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Create modal */}
      {showCreate && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-lg font-semibold">Nouveau ticket</h2>
              <button onClick={() => setShowCreate(false)} className="hover:bg-gray-100 p-1 rounded-lg"><X className="w-5 h-5 text-gray-500" /></button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Titre *</label>
                <input required value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Décrivez brièvement le problème" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Priorité</label>
                <select value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                  <option value="low">Basse</option><option value="medium">Moyenne</option><option value="high">Haute</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none" placeholder="Détails supplémentaires..." />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving} className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-50">
                  {saving ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Check className="w-4 h-4" />}
                  {saving ? 'Création...' : 'Créer'}
                </button>
                <button type="button" onClick={() => setShowCreate(false)} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Annuler</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View modal */}
      {viewTicket && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-lg font-semibold">{viewTicket.ref}</h2>
              <button onClick={() => setViewTicket(null)} className="hover:bg-gray-100 p-1 rounded-lg"><X className="w-5 h-5 text-gray-500" /></button>
            </div>
            <div className="p-6 space-y-4">
              <h3 className="font-semibold text-gray-900 text-lg">{viewTicket.title}</h3>
              <div className="flex gap-3">
                <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium ${statusConfig[viewTicket.status]?.badge}`}>{statusConfig[viewTicket.status]?.label}</span>
                <span className={`px-2 py-1 rounded text-xs font-medium ${priorityColors[viewTicket.priority]}`}>{viewTicket.priority === 'high' ? 'HAUTE' : viewTicket.priority === 'medium' ? 'MOYENNE' : 'BASSE'}</span>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg"><p className="text-sm text-gray-700">{viewTicket.description || 'Aucune description'}</p></div>
              <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                <div><span className="font-medium">Créé :</span> {viewTicket.created}</div>
                <div><span className="font-medium">Mis à jour :</span> {viewTicket.updated}</div>
              </div>
              {viewTicket.status !== 'resolved' && (
                <button onClick={() => closeTicket(viewTicket.id)} className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-medium">
                  <CheckCircle className="w-4 h-4" /> Marquer comme résolu
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
