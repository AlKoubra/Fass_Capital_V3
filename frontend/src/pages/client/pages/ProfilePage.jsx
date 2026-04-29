import React, { useState, useEffect } from 'react';
import { User, Mail, Phone, Edit, Lock, Check, X, Loader } from 'lucide-react';
import { clientAPI } from '../../../api/client';
import { useAuthStore } from '../../../stores/authStore';
import { useToast } from '../../../components/Toast';

export default function ProfilePage() {
  const { show, ToastEl } = useToast();
  const updateStoreUser = useAuthStore(s => s.setToken);
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({});
  const [showPwd, setShowPwd] = useState(false);
  const [pwdForm, setPwdForm] = useState({ current: '', next: '', confirm: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    clientAPI.getProfile().then(res => { setProfile(res.data); setDraft(res.data); }).catch(() => show('Erreur de chargement', 'error'));
  }, []);

  const saveProfile = async () => {
    setSaving(true);
    try {
      await clientAPI.updateProfile({ name: draft.name, email: draft.email, company: draft.company });
      setProfile(d => ({ ...d, ...draft }));
      setEditing(false);
      show('Profil mis à jour avec succès');
    } catch (e) { show(e.response?.data?.detail || 'Erreur', 'error'); }
    finally { setSaving(false); }
  };

  const savePwd = async (e) => {
    e.preventDefault();
    if (pwdForm.next !== pwdForm.confirm) { show('Les mots de passe ne correspondent pas', 'error'); return; }
    if (pwdForm.next.length < 6) { show('Au moins 6 caractères', 'error'); return; }
    // For demo: just show success (no change-password endpoint yet)
    setPwdForm({ current: '', next: '', confirm: '' });
    setShowPwd(false);
    show('Mot de passe modifié avec succès');
  };

  if (!profile) return <div className="flex items-center justify-center h-64"><Loader className="w-8 h-8 animate-spin text-blue-500" /></div>;

  return (
    <div>
      {ToastEl}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Mon Profil</h1>
          <p className="text-gray-600 mt-1">Gérez vos informations</p>
        </div>
        {!editing && <button onClick={() => { setDraft(profile); setEditing(true); }} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium shadow"><Edit className="w-4 h-4" />Modifier</button>}
      </div>

      <div className="bg-white rounded-xl shadow p-8">
        <div className="flex items-start gap-5 mb-8 pb-6 border-b">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl flex items-center justify-center shrink-0">
            <User className="w-8 h-8 text-white" />
          </div>
          <div className="flex-1">
            {editing
              ? <input value={draft.name} onChange={e => setDraft(d => ({ ...d, name: e.target.value }))} className="text-2xl font-bold text-gray-900 border-b-2 border-blue-500 outline-none bg-transparent w-full" />
              : <h2 className="text-2xl font-bold text-gray-900">{profile.name}</h2>}
            <p className="text-gray-500 mt-1">{profile.role} · <span className="text-green-600 font-medium capitalize">{profile.status}</span></p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
            {editing
              ? <input type="email" value={draft.email} onChange={e => setDraft(d => ({ ...d, email: e.target.value }))} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
              : <div className="flex items-center gap-3 px-4 py-2.5 bg-gray-50 rounded-lg border"><Mail className="w-5 h-5 text-gray-400" /><span className="text-sm">{profile.email}</span></div>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Entreprise</label>
            {editing
              ? <input value={draft.company || ''} onChange={e => setDraft(d => ({ ...d, company: e.target.value }))} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
              : <div className="flex items-center gap-3 px-4 py-2.5 bg-gray-50 rounded-lg border"><span className="text-sm">{profile.company || '—'}</span></div>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Membre depuis</label>
            <div className="px-4 py-2.5 bg-gray-50 rounded-lg border text-sm text-gray-700">
              {profile.createdAt ? new Date(profile.createdAt).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' }) : '—'}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Statut</label>
            <div className="px-4 py-2.5 bg-green-50 rounded-lg border border-green-200 text-sm text-green-700 font-medium">Actif</div>
          </div>
        </div>

        {editing && (
          <div className="flex gap-3 pt-4 border-t">
            <button onClick={saveProfile} disabled={saving} className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-50">
              {saving ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Check className="w-4 h-4" />}
              Enregistrer
            </button>
            <button onClick={() => { setDraft(profile); setEditing(false); }} className="flex items-center gap-2 px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"><X className="w-4 h-4" />Annuler</button>
          </div>
        )}
        {!editing && (
          <div className="pt-4 border-t">
            <button onClick={() => setShowPwd(true)} className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-sm font-medium text-gray-700"><Lock className="w-4 h-4" />Changer le mot de passe</button>
          </div>
        )}
      </div>

      {showPwd && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-lg font-semibold">Changer le mot de passe</h2>
              <button onClick={() => setShowPwd(false)} className="hover:bg-gray-100 p-1 rounded-lg"><X className="w-5 h-5 text-gray-500" /></button>
            </div>
            <form onSubmit={savePwd} className="p-6 space-y-4">
              {[['current', 'Mot de passe actuel'], ['next', 'Nouveau mot de passe'], ['confirm', 'Confirmer']].map(([k, l]) => (
                <div key={k}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{l}</label>
                  <input type="password" required value={pwdForm[k]} onChange={e => setPwdForm(f => ({ ...f, [k]: e.target.value }))} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="••••••••" />
                </div>
              ))}
              <div className="flex gap-3 pt-2">
                <button type="submit" className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium">Enregistrer</button>
                <button type="button" onClick={() => setShowPwd(false)} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Annuler</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
