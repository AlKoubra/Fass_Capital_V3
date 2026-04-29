import React, { useState, useEffect } from 'react';
import { FileText, Download, Plus, X, Check, Calendar, Loader } from 'lucide-react';
import { partnerAPI } from '../../../api/client';
import { useToast } from '../../../components/Toast';

const TYPES = ['Activité', 'Commission', 'Analytics', 'Audit', 'Portefeuille'];
const typeColors = { Activité: 'bg-blue-100 text-blue-700', Commission: 'bg-green-100 text-green-700', Analytics: 'bg-purple-100 text-purple-700', Audit: 'bg-orange-100 text-orange-700', Portefeuille: 'bg-cyan-100 text-cyan-700' };

export default function ReportsPage() {
  const { show, ToastEl } = useToast();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', type: TYPES[0], format: 'PDF' });
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    partnerAPI.getReports().then(res => setReports(res.data)).catch(() => show('Erreur de chargement', 'error')).finally(() => setLoading(false));
  }, []);

  const handleDownload = async (report) => {
    try {
      const res = await partnerAPI.downloadReport(report.id);
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a'); a.href = url; a.download = `${report.ref}.txt`; a.click();
      URL.revokeObjectURL(url);
      show(`Téléchargement de "${report.name}" démarré`);
    } catch { show('Erreur de téléchargement', 'error'); }
  };

  const handleGenerate = async (e) => {
    e.preventDefault(); setGenerating(true);
    try {
      const res = await partnerAPI.createReport(form);
      setReports(r => [res.data, ...r]);
      setShowCreate(false);
      show(`Rapport ${res.data.ref} généré avec succès`);
    } catch (e) { show(e.response?.data?.detail || 'Erreur', 'error'); }
    finally { setGenerating(false); }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader className="w-8 h-8 animate-spin text-blue-500" /></div>;

  return (
    <div>
      {ToastEl}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Rapports</h1>
          <p className="text-gray-600 mt-1">{reports.length} rapport{reports.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => { setForm({ name: '', type: TYPES[0], format: 'PDF' }); setShowCreate(true); }} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium shadow">
          <Plus className="w-4 h-4" /> Générer un rapport
        </button>
      </div>

      {reports.length === 0 && <div className="bg-white rounded-xl shadow p-12 text-center text-gray-400"><FileText className="w-12 h-12 mx-auto mb-3 opacity-30" /><p>Aucun rapport</p></div>}

      <div className="space-y-3">
        {reports.map(report => (
          <div key={report.id} className="bg-white rounded-xl shadow p-5 flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center shrink-0"><FileText className="w-6 h-6 text-blue-600" /></div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-gray-900 truncate">{report.name}</h3>
              <div className="flex flex-wrap gap-2 mt-1.5">
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${typeColors[report.type] || 'bg-gray-100 text-gray-600'}`}>{report.type}</span>
                <span className="text-xs text-gray-500 flex items-center gap-1"><Calendar className="w-3 h-3" />{report.date}</span>
                <span className="text-xs text-gray-400">{report.format} · {report.size}</span>
              </div>
            </div>
            <button onClick={() => handleDownload(report)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm font-medium shrink-0">
              <Download className="w-4 h-4" /> Télécharger
            </button>
          </div>
        ))}
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-lg font-semibold">Générer un rapport</h2>
              <button onClick={() => setShowCreate(false)} className="hover:bg-gray-100 p-1 rounded-lg"><X className="w-5 h-5 text-gray-500" /></button>
            </div>
            <form onSubmit={handleGenerate} className="p-6 space-y-4">
              <div><label className="block text-sm font-medium text-gray-700 mb-1">Nom du rapport</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="ex. Rapport avril 2024" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                    {TYPES.map(t => <option key={t}>{t}</option>)}</select></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1">Format</label>
                  <select value={form.format} onChange={e => setForm(f => ({ ...f, format: e.target.value }))} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                    {['PDF', 'Excel', 'CSV'].map(f => <option key={f}>{f}</option>)}</select></div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={generating} className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-50">
                  {generating ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Check className="w-4 h-4" />}
                  {generating ? 'Génération...' : 'Générer'}
                </button>
                <button type="button" onClick={() => setShowCreate(false)} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Annuler</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
