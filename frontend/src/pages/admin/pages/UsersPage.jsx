import React, { useState, useEffect } from 'react';
import { Trash2, Edit, Plus, X, Check, AlertTriangle, Loader, Search } from 'lucide-react';
import { adminAPI } from '../../../api/client';
import { useToast } from '../../../components/Toast';

const ROLES = ['admin', 'partner', 'client'];
const roleColors = { admin: 'bg-red-100 text-red-800', partner: 'bg-purple-100 text-purple-800', client: 'bg-blue-100 text-blue-800' };
const EMPTY = { name: '', email: '', role: 'client', status: 'active', password: '', company: '' };

function Modal({ title, children, onClose }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} className="hover:bg-gray-100 p-1 rounded-lg"><X className="w-5 h-5 text-gray-500" /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const { show, ToastEl } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const load = async () => {
    try { const res = await adminAPI.getUsers(); setUsers(res.data); }
    catch { show('Erreur de chargement', 'error'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const upd = (f, v) => setForm(x => ({ ...x, [f]: v }));

  const handleCreate = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      const res = await adminAPI.createUser(form);
      setUsers(u => [...u, res.data]);
      setShowCreate(false);
      show(`Utilisateur "${res.data.name}" créé`);
    } catch (e) { show(e.response?.data?.detail || 'Erreur', 'error'); }
    finally { setSaving(false); }
  };

  const handleEdit = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      const payload = { ...form };
      if (!payload.password) delete payload.password;
      const res = await adminAPI.updateUser(editUser, payload);
      setUsers(u => u.map(x => x.id === editUser ? res.data : x));
      setEditUser(null);
      show(`Utilisateur "${res.data.name}" mis à jour`);
    } catch (e) { show(e.response?.data?.detail || 'Erreur', 'error'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    const name = users.find(u => u.id === deleteId)?.name;
    try {
      await adminAPI.deleteUser(deleteId);
      setUsers(u => u.filter(x => x.id !== deleteId));
      show(`"${name}" supprimé`, 'error');
    } catch (e) { show(e.response?.data?.detail || 'Erreur', 'error'); }
    finally { setDeleteId(null); }
  };

  const filtered = users.filter(u => !search || [u.name, u.email, u.role].some(s => s?.toLowerCase().includes(search.toLowerCase())));

  const UserForm = ({ onSubmit, isEdit }) => (
    <form onSubmit={onSubmit} className="space-y-4">
      <div><label className="block text-sm font-medium text-gray-700 mb-1">Nom</label>
        <input required value={form.name} onChange={e => upd('name', e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" /></div>
      <div><label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
        <input required type="email" value={form.email} onChange={e => upd('email', e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" /></div>
      <div><label className="block text-sm font-medium text-gray-700 mb-1">Mot de passe {isEdit && <span className="text-gray-400 font-normal">(laisser vide = inchangé)</span>}</label>
        <input type="password" value={form.password} onChange={e => upd('password', e.target.value)} required={!isEdit} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="••••••••" /></div>
      <div><label className="block text-sm font-medium text-gray-700 mb-1">Entreprise</label>
        <input value={form.company} onChange={e => upd('company', e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" /></div>
      <div className="grid grid-cols-2 gap-4">
        <div><label className="block text-sm font-medium text-gray-700 mb-1">Rôle</label>
          <select value={form.role} onChange={e => upd('role', e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
            {ROLES.map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}</select></div>
        <div><label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
          <select value={form.status} onChange={e => upd('status', e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
            <option value="active">Actif</option><option value="inactive">Inactif</option></select></div>
      </div>
      <div className="flex gap-3 pt-2">
        <button type="submit" disabled={saving} className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-50">
          {saving ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Check className="w-4 h-4" />}
          {isEdit ? 'Enregistrer' : 'Créer'}
        </button>
        <button type="button" onClick={() => { setShowCreate(false); setEditUser(null); }} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Annuler</button>
      </div>
    </form>
  );

  if (loading) return <div className="flex items-center justify-center h-64"><Loader className="w-8 h-8 animate-spin text-blue-500" /></div>;

  return (
    <div>
      {ToastEl}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Gestion des Utilisateurs</h1>
          <p className="text-gray-600 mt-1">{users.length} utilisateur{users.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => { setForm(EMPTY); setShowCreate(true); }} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium shadow">
          <Plus className="w-4 h-4" /> Ajouter
        </button>
      </div>

      <div className="mb-4 relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher..." className="w-full sm:w-80 pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>{['Nom', 'Email', 'Rôle', 'Statut', 'Actions'].map(h => <th key={h} className="px-6 py-3 text-left text-sm font-semibold text-gray-700">{h}</th>)}</tr>
          </thead>
          <tbody>
            {filtered.length === 0 && <tr><td colSpan={5} className="px-6 py-10 text-center text-gray-400">Aucun utilisateur</td></tr>}
            {filtered.map(user => (
              <tr key={user.id} className="border-b hover:bg-gray-50 transition">
                <td className="px-6 py-4 font-medium text-gray-900">{user.name}</td>
                <td className="px-6 py-4 text-gray-600">{user.email}</td>
                <td className="px-6 py-4"><span className={`px-2 py-1 rounded text-xs font-medium ${roleColors[user.role]}`}>{user.role.toUpperCase()}</span></td>
                <td className="px-6 py-4"><span className={`px-2 py-1 rounded text-xs font-medium ${user.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>{user.status === 'active' ? 'ACTIF' : 'INACTIF'}</span></td>
                <td className="px-6 py-4 flex gap-3">
                  <button onClick={() => { setForm({ ...user, password: '' }); setEditUser(user.id); }} className="flex items-center gap-1 text-blue-600 hover:text-blue-800 text-sm font-medium hover:underline"><Edit className="w-4 h-4" />Modifier</button>
                  <button onClick={() => setDeleteId(user.id)} className="flex items-center gap-1 text-red-500 hover:text-red-700 text-sm font-medium hover:underline"><Trash2 className="w-4 h-4" />Supprimer</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showCreate && <Modal title="Nouvel utilisateur" onClose={() => setShowCreate(false)}><UserForm onSubmit={handleCreate} isEdit={false} /></Modal>}
      {editUser && <Modal title="Modifier l'utilisateur" onClose={() => setEditUser(null)}><UserForm onSubmit={handleEdit} isEdit={true} /></Modal>}

      {deleteId && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center">
            <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4"><AlertTriangle className="w-7 h-7 text-red-600" /></div>
            <h3 className="text-lg font-semibold mb-2">Confirmer la suppression</h3>
            <p className="text-gray-600 mb-6">Supprimer <strong>{users.find(u => u.id === deleteId)?.name}</strong> ? Action irréversible.</p>
            <div className="flex gap-3">
              <button onClick={handleDelete} className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium">Supprimer</button>
              <button onClick={() => setDeleteId(null)} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Annuler</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
