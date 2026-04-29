import React, { useState, useEffect } from 'react';
import { FileText, Plus, X, Eye, Check, Loader, Clock, CheckCircle, AlertCircle, Search } from 'lucide-react';
import { clientAPI } from '../../../api/client';
import { useToast } from '../../../components/Toast';

const statusConfig = {
  soumise:    { label: 'Soumise',    badge: 'bg-yellow-100 text-yellow-700', icon: <Clock className="w-3.5 h-3.5" /> },
  en_examen:  { label: 'En examen',  badge: 'bg-blue-100 text-blue-700',   icon: <Search className="w-3.5 h-3.5" /> },
  approuvee:  { label: 'Approuvée',  badge: 'bg-green-100 text-green-700', icon: <CheckCircle className="w-3.5 h-3.5" /> },
  rejetee:    { label: 'Rejetée',    badge: 'bg-red-100 text-red-700',     icon: <AlertCircle className="w-3.5 h-3.5" /> },
};

const EMPTY = {
  numero: '',
  debiteur: '',
  debiteur_email: '',
  montant: '',
  echeance_jours: 30,
  date_emission: new Date().toISOString().split('T')[0],
  description: '',
};

const fmt = (n) => new Intl.NumberFormat('fr-FR').format(n) + ' FCFA';

export default function InvoicesPage() {
  const { show, ToastEl } = useToast();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [viewInvoice, setViewInvoice] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const res = await clientAPI.getInvoices();
      setInvoices(res.data);
    } catch { show('Erreur de chargement des factures', 'error'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.montant || isNaN(parseFloat(form.montant))) {
      show('Montant invalide', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await clientAPI.createInvoice({ ...form, montant: parseFloat(form.montant) });
      setInvoices(list => [res.data, ...list]);
      setShowCreate(false);
      setForm(EMPTY);
      show(`Facture ${res.data.ref} soumise avec succès`);
    } catch (err) {
      const detail = err?.response?.data?.detail || err?.message || 'Erreur inconnue';
      show(`Erreur : ${detail}`, 'error');
      console.error('Création facture:', err?.response?.data || err);
    } finally { setSaving(false); }
  };

  const stats = [
    { key: 'soumise',   label: 'Soumises',   color: 'text-yellow-500' },
    { key: 'en_examen', label: 'En examen',  color: 'text-blue-500' },
    { key: 'approuvee', label: 'Approuvées', color: 'text-green-500' },
    { key: 'rejetee',   label: 'Rejetées',   color: 'text-red-500' },
  ];

  if (loading) return <div className="flex items-center justify-center h-64"><Loader className="w-8 h-8 animate-spin text-blue-500" /></div>;

  return (
    <div>
      {ToastEl}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Mes Factures</h1>
          <p className="text-gray-600 mt-1">{invoices.length} facture{invoices.length !== 1 ? 's' : ''} soumise{invoices.length !== 1 ? 's' : ''}</p>
        </div>
        <button
          onClick={() => { setForm(EMPTY); setShowCreate(true); }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium shadow"
        >
          <Plus className="w-4 h-4" /> Soumettre une facture
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        {stats.map(s => (
          <div key={s.key} className="bg-white p-4 rounded-xl shadow flex items-center gap-3">
            <FileText className={`w-7 h-7 ${s.color}`} />
            <div>
              <p className="text-gray-600 text-sm">{s.label}</p>
              <p className="text-2xl font-bold">{invoices.filter(i => i.status === s.key).length}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Réf</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">N° Facture</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Débiteur</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Montant</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Échéance</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Statut</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Action</th>
            </tr>
          </thead>
          <tbody>
            {invoices.length === 0 && (
              <tr><td colSpan={7} className="px-6 py-10 text-center text-gray-400">Aucune facture soumise</td></tr>
            )}
            {invoices.map(inv => {
              const sc = statusConfig[inv.status] || statusConfig.soumise;
              return (
                <tr key={inv.id} className="border-b hover:bg-gray-50 transition">
                  <td className="px-6 py-4 text-sm font-mono text-blue-600 font-medium">{inv.ref}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{inv.numero}</td>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{inv.debiteur}</td>
                  <td className="px-6 py-4 text-sm font-semibold text-gray-900">{fmt(inv.montant)}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{inv.echeance_jours}j</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium ${sc.badge}`}>
                      {sc.icon}{sc.label}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <button onClick={() => setViewInvoice(inv)} className="flex items-center gap-1 text-blue-600 hover:text-blue-800 text-sm font-medium hover:underline">
                      <Eye className="w-4 h-4" />Voir
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modale création */}
      {showCreate && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b sticky top-0 bg-white">
              <h2 className="text-lg font-semibold">Soumettre une facture</h2>
              <button onClick={() => setShowCreate(false)} className="hover:bg-gray-100 p-1 rounded-lg"><X className="w-5 h-5 text-gray-500" /></button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">N° de facture *</label>
                  <input required value={form.numero} onChange={e => setForm(f => ({ ...f, numero: e.target.value }))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="FAC-2024-001" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date d'émission</label>
                  <input type="date" value={form.date_emission} onChange={e => setForm(f => ({ ...f, date_emission: e.target.value }))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom du débiteur (acheteur) *</label>
                <input required value={form.debiteur} onChange={e => setForm(f => ({ ...f, debiteur: e.target.value }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Entreprise cliente" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email du débiteur</label>
                <input type="email" value={form.debiteur_email} onChange={e => setForm(f => ({ ...f, debiteur_email: e.target.value }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="contact@entreprise.com" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Montant (FCFA) *</label>
                  <input required type="number" min="1" value={form.montant} onChange={e => setForm(f => ({ ...f, montant: e.target.value }))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="5000000" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Échéance (jours)</label>
                  <select value={form.echeance_jours} onChange={e => setForm(f => ({ ...f, echeance_jours: parseInt(e.target.value) }))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                    <option value={30}>30 jours</option>
                    <option value={60}>60 jours</option>
                    <option value={90}>90 jours</option>
                    <option value={120}>120 jours</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description / Objet</label>
                <textarea rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                  placeholder="Livraison de marchandises, prestation de services..." />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={saving}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-50">
                  {saving ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Check className="w-4 h-4" />}
                  {saving ? 'Envoi...' : 'Soumettre'}
                </button>
                <button type="button" onClick={() => setShowCreate(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Annuler</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modale détail */}
      {viewInvoice && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-lg font-semibold">{viewInvoice.ref}</h2>
              <button onClick={() => setViewInvoice(null)} className="hover:bg-gray-100 p-1 rounded-lg"><X className="w-5 h-5 text-gray-500" /></button>
            </div>
            <div className="p-6 space-y-4">
              {(() => {
                const sc = statusConfig[viewInvoice.status] || statusConfig.soumise;
                return (
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium ${sc.badge}`}>
                    {sc.icon}{sc.label}
                  </span>
                );
              })()}
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="bg-gray-50 p-3 rounded-lg"><p className="text-gray-500 text-xs mb-1">N° Facture</p><p className="font-semibold">{viewInvoice.numero}</p></div>
                <div className="bg-gray-50 p-3 rounded-lg"><p className="text-gray-500 text-xs mb-1">Date émission</p><p className="font-semibold">{viewInvoice.date_emission}</p></div>
                <div className="bg-gray-50 p-3 rounded-lg"><p className="text-gray-500 text-xs mb-1">Débiteur</p><p className="font-semibold">{viewInvoice.debiteur}</p></div>
                <div className="bg-gray-50 p-3 rounded-lg"><p className="text-gray-500 text-xs mb-1">Échéance</p><p className="font-semibold">{viewInvoice.echeance_jours} jours</p></div>
                <div className="bg-blue-50 p-3 rounded-lg col-span-2"><p className="text-gray-500 text-xs mb-1">Montant</p><p className="font-bold text-blue-700 text-lg">{fmt(viewInvoice.montant)}</p></div>
              </div>
              {viewInvoice.description && (
                <div className="bg-gray-50 p-3 rounded-lg text-sm"><p className="text-gray-500 text-xs mb-1">Description</p><p className="text-gray-700">{viewInvoice.description}</p></div>
              )}
              {viewInvoice.partner_notes && (
                <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg text-sm">
                  <p className="text-amber-700 text-xs font-semibold mb-1">Notes du partenaire</p>
                  <p className="text-gray-700">{viewInvoice.partner_notes}</p>
                </div>
              )}
              <p className="text-xs text-gray-400">Soumise le {viewInvoice.created}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
