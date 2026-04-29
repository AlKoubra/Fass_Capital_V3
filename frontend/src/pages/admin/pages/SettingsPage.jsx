import React, { useState, useEffect } from 'react';
import { Save, RotateCcw, Loader } from 'lucide-react';
import { adminAPI } from '../../../api/client';
import { useToast } from '../../../components/Toast';

const DEFAULTS = { appName: 'FaaS Capital', maxUsers: 5000, maintenanceMode: false, emailNotifications: true, apiTimeout: 30, logLevel: 'INFO' };

export default function SettingsPage() {
  const { show, ToastEl } = useToast();
  const [settings, setSettings] = useState(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminAPI.getSettings().then(res => setSettings({ ...DEFAULTS, ...res.data })).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const update = (field, value) => setSettings(s => ({ ...s, [field]: value }));

  const handleSave = async (e) => {
    e.preventDefault(); setSaving(true);
    try { await adminAPI.updateSettings(settings); show('Paramètres enregistrés'); }
    catch { show('Erreur lors de la sauvegarde', 'error'); }
    finally { setSaving(false); }
  };

  const handleReset = () => { setSettings(DEFAULTS); show('Paramètres réinitialisés'); };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader className="w-8 h-8 animate-spin text-blue-500" /></div>;

  return (
    <div>
      {ToastEl}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Paramètres Système</h1>
        <p className="text-gray-600 mt-1">Configuration globale de la plateforme</p>
      </div>

      <div className="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-6">
          <div className="bg-white rounded-xl shadow p-6">
            <h2 className="text-base font-semibold text-gray-900 mb-5 pb-3 border-b">Général</h2>
            <div className="space-y-5">
              <div><label className="block text-sm font-medium text-gray-700 mb-1.5">Nom de l'application</label>
                <input value={settings.appName} onChange={e => update('appName', e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-medium text-gray-700 mb-1.5">Max utilisateurs</label>
                  <input type="number" value={settings.maxUsers} onChange={e => update('maxUsers', parseInt(e.target.value))} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" /></div>
                <div><label className="block text-sm font-medium text-gray-700 mb-1.5">Timeout API (s)</label>
                  <input type="number" value={settings.apiTimeout} onChange={e => update('apiTimeout', parseInt(e.target.value))} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" /></div>
              </div>
              <div><label className="block text-sm font-medium text-gray-700 mb-1.5">Niveau de log</label>
                <select value={settings.logLevel} onChange={e => update('logLevel', e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                  {['DEBUG', 'INFO', 'WARNING', 'ERROR'].map(l => <option key={l}>{l}</option>)}</select></div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow p-6">
            <h2 className="text-base font-semibold text-gray-900 mb-5 pb-3 border-b">Options</h2>
            <div className="space-y-4">
              {[
                { key: 'maintenanceMode', label: 'Mode maintenance', desc: 'Bloque l\'accès aux utilisateurs non-admin' },
                { key: 'emailNotifications', label: 'Notifications email', desc: 'Alertes par email aux administrateurs' },
              ].map(({ key, label, desc }) => (
                <div key={key} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div><p className="font-medium text-gray-900 text-sm">{label}</p><p className="text-xs text-gray-500 mt-0.5">{desc}</p></div>
                  <button type="button" onClick={() => update(key, !settings[key])} className={`relative w-11 h-6 rounded-full transition-colors ${settings[key] ? 'bg-blue-600' : 'bg-gray-300'}`}>
                    <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${settings[key] ? 'translate-x-5' : 'translate-x-0'}`} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-50 shadow">
              {saving ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? 'Enregistrement...' : 'Enregistrer'}
            </button>
            <button type="button" onClick={handleReset} className="flex items-center gap-2 px-6 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition font-medium"><RotateCcw className="w-4 h-4" />Réinitialiser</button>
          </div>
        </form>
      </div>
    </div>
  );
}
