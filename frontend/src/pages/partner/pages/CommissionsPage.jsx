import React, { useState, useEffect } from 'react';
import { DollarSign, Loader } from 'lucide-react';
import { partnerAPI } from '../../../api/client';
import { useToast } from '../../../components/Toast';

export default function CommissionsPage() {
  const { show, ToastEl } = useToast();
  const [data, setData] = useState(null);

  useEffect(() => {
    partnerAPI.getCommissions().then(res => setData(res.data)).catch(() => show('Erreur de chargement', 'error'));
  }, []);

  if (!data) return <div className="flex items-center justify-center h-64"><Loader className="w-8 h-8 animate-spin text-blue-500" /></div>;

  return (
    <div>
      {ToastEl}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Commissions & Gains</h1>
        <p className="text-gray-600 mt-1">Suivez vos gains sur l'activité clients</p>
      </div>

      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white rounded-xl shadow p-8 mb-8">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-blue-100 mb-2">Total Gains (YTD)</p>
            <p className="text-4xl font-bold">€{(data.total || 0).toLocaleString('fr-FR')}</p>
          </div>
          <DollarSign className="w-16 h-16 opacity-30" />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>{['Période', 'Taux', 'Clients actifs', 'Montant', 'Statut'].map(h => <th key={h} className="px-6 py-3 text-left text-sm font-semibold text-gray-700">{h}</th>)}</tr>
          </thead>
          <tbody>
            {(data.commissions || []).length === 0 && <tr><td colSpan={5} className="px-6 py-10 text-center text-gray-400">Aucune commission</td></tr>}
            {(data.commissions || []).map(c => (
              <tr key={c.id} className="border-b hover:bg-gray-50 transition">
                <td className="px-6 py-4 font-medium text-gray-900">{c.month}</td>
                <td className="px-6 py-4 text-gray-600">{c.rate}</td>
                <td className="px-6 py-4 text-gray-900">{c.clients}</td>
                <td className="px-6 py-4"><span className="font-semibold text-green-600">€{(c.amount || 0).toLocaleString('fr-FR')}</span></td>
                <td className="px-6 py-4"><span className="px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-800">{c.status === 'paid' ? 'Payé' : 'En attente'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-8 bg-blue-50 border border-blue-200 rounded-xl p-6">
        <h3 className="font-semibold text-gray-900 mb-2">Prochain versement</h3>
        <p className="text-gray-700">Les commissions sont versées le 5 du mois suivant. <strong>Prochain : 5 mai 2024</strong></p>
      </div>
    </div>
  );
}
