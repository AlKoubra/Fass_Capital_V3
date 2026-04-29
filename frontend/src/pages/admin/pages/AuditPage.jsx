import React, { useState, useEffect, useMemo } from 'react';
import { Filter, Search, Download, Loader } from 'lucide-react';
import { adminAPI } from '../../../api/client';
import { useToast } from '../../../components/Toast';

const levelColors = { info: 'bg-blue-100 text-blue-700', warning: 'bg-yellow-100 text-yellow-700', error: 'bg-red-100 text-red-700' };

export default function AuditPage() {
  const { show, ToastEl } = useToast();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('all');

  useEffect(() => {
    adminAPI.getAuditLogs()
      .then(res => setLogs(res.data))
      .catch(() => show('Erreur de chargement', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => logs.filter(log => {
    const matchSearch = !search || [log.user, log.action, log.resource].some(s => s?.toLowerCase().includes(search.toLowerCase()));
    const matchLevel = levelFilter === 'all' || log.level === levelFilter;
    return matchSearch && matchLevel;
  }), [logs, search, levelFilter]);

  const handleExport = () => {
    const csv = ['User,Action,Resource,Timestamp,Level', ...filtered.map(l => `${l.user},${l.action},${l.resource},${l.timestamp},${l.level}`)].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'audit_logs.csv'; a.click();
    URL.revokeObjectURL(url);
    show('Export CSV téléchargé');
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader className="w-8 h-8 animate-spin text-blue-500" /></div>;

  return (
    <div>
      {ToastEl}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Audit Logs</h1>
          <p className="text-gray-600 mt-1">{filtered.length} événement{filtered.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-sm font-medium"><Download className="w-4 h-4" />Exporter CSV</button>
      </div>

      <div className="bg-white rounded-xl shadow p-4 mb-6 flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher..." className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-500" />
          <select value={levelFilter} onChange={e => setLevelFilter(e.target.value)} className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm">
            <option value="all">Tous</option><option value="info">Info</option><option value="warning">Warning</option><option value="error">Erreur</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>{['Utilisateur', 'Action', 'Ressource', 'Niveau', 'Horodatage'].map(h => <th key={h} className="px-6 py-3 text-left text-sm font-semibold text-gray-700">{h}</th>)}</tr>
          </thead>
          <tbody>
            {filtered.length === 0 && <tr><td colSpan={5} className="px-6 py-10 text-center text-gray-400">Aucun log trouvé</td></tr>}
            {filtered.map(log => (
              <tr key={log.id} className="border-b hover:bg-gray-50 transition">
                <td className="px-6 py-4 font-medium text-gray-900 text-sm">{log.user}</td>
                <td className="px-6 py-4 text-gray-700 text-sm">{log.action}</td>
                <td className="px-6 py-4 text-gray-600 text-sm">{log.resource}</td>
                <td className="px-6 py-4"><span className={`px-2 py-0.5 rounded text-xs font-medium ${levelColors[log.level] || 'bg-gray-100 text-gray-600'}`}>{(log.level || 'info').toUpperCase()}</span></td>
                <td className="px-6 py-4 text-sm text-gray-500">{log.timestamp}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
