import React, { useState, useEffect } from 'react';
import { Zap, X, Check, ChevronDown, ChevronUp, Loader } from 'lucide-react';
import { clientAPI } from '../../../api/client';
import { useToast } from '../../../components/Toast';

const TYPES = ['Détection de Fraude', 'Santé Financière', 'Évaluation des Risques', 'Analyse de Portefeuille'];

export default function AnalysisPage() {
  const { show, ToastEl } = useToast();
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedType, setSelectedType] = useState(TYPES[0]);
  const [requesting, setRequesting] = useState(false);
  const [expanded, setExpanded] = useState(null);

  const load = async () => {
    try { const res = await clientAPI.getAnalyses(); setAnalyses(res.data); }
    catch { show('Erreur de chargement', 'error'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleRequest = async () => {
    setRequesting(true);
    try {
      const res = await clientAPI.requestAnalysis({ type: selectedType });
      const newA = res.data;
      setAnalyses(a => [newA, ...a]);
      setShowModal(false);
      show(`Analyse ${newA.ref} lancée — résultats dans 2-3 min`);
      // Simulate completion after 3s
      setTimeout(async () => {
        const results = {
          'Détection de Fraude': { result: 'Aucune fraude détectée', confidence: Math.floor(Math.random() * 5 + 94) },
          'Santé Financière': { result: `Score ${(7 + Math.random() * 2).toFixed(1)}/10`, confidence: Math.floor(Math.random() * 10 + 88) },
          'Évaluation des Risques': { result: 'Risque faible — Profil stable', confidence: Math.floor(Math.random() * 8 + 89) },
          'Analyse de Portefeuille': { result: 'Portefeuille diversifié', confidence: Math.floor(Math.random() * 6 + 91) },
        };
        const r = results[selectedType] || { result: 'Analyse complète', confidence: 90 };
        setAnalyses(a => a.map(x => x.id === newA.id ? { ...x, status: 'completed', ...r } : x));
        show(`Analyse ${newA.ref} terminée — Confiance : ${r.confidence}%`);
      }, 3000);
    } catch (e) { show(e.response?.data?.detail || 'Erreur lors de la demande', 'error'); }
    finally { setRequesting(false); }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader className="w-8 h-8 animate-spin text-blue-500" /></div>;

  return (
    <div>
      {ToastEl}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Rapports d'Analyse IA</h1>
          <p className="text-gray-600 mt-1">{analyses.length} analyse{analyses.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium shadow">
          <Zap className="w-4 h-4" /> Nouvelle analyse
        </button>
      </div>

      {analyses.length === 0 && <div className="bg-white rounded-xl shadow p-12 text-center text-gray-400"><Zap className="w-12 h-12 mx-auto mb-3 opacity-30" /><p>Aucune analyse pour le moment</p></div>}

      <div className="space-y-4">
        {analyses.map(analysis => (
          <div key={analysis.id} className="bg-white rounded-xl shadow">
            <div className="p-5 flex items-start justify-between cursor-pointer hover:bg-gray-50 rounded-xl transition" onClick={() => setExpanded(expanded === analysis.id ? null : analysis.id)}>
              <div className="flex items-start gap-4">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${analysis.status === 'completed' ? 'bg-green-100' : 'bg-blue-100'}`}>
                  <Zap className={`w-5 h-5 ${analysis.status === 'completed' ? 'text-green-600' : 'text-blue-600'}`} />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-gray-900">{analysis.type}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${analysis.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700 animate-pulse'}`}>
                      {analysis.status === 'completed' ? 'Terminé' : 'En cours...'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500">{analysis.details}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400 hidden sm:block">{analysis.ref}</span>
                {expanded === analysis.id ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
              </div>
            </div>
            {expanded === analysis.id && (
              <div className="border-t px-5 pb-5 pt-4 grid grid-cols-3 gap-6">
                <div><p className="text-xs text-gray-500 mb-1">Résultat</p><p className="font-semibold text-gray-900 text-sm">{analysis.result || '—'}</p></div>
                <div>
                  <p className="text-xs text-gray-500 mb-2">Confiance</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div className="h-full bg-green-500 transition-all" style={{ width: `${analysis.confidence}%` }} />
                    </div>
                    <span className="text-sm font-bold">{analysis.confidence}%</span>
                  </div>
                </div>
                <div><p className="text-xs text-gray-500 mb-1">Créé le</p><p className="text-sm text-gray-700">{new Date(analysis.created).toLocaleString('fr-FR')}</p></div>
              </div>
            )}
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-lg font-semibold">Nouvelle analyse IA</h2>
              <button onClick={() => setShowModal(false)} className="hover:bg-gray-100 p-1 rounded-lg"><X className="w-5 h-5 text-gray-500" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-2">
                {TYPES.map(t => (
                  <button key={t} onClick={() => setSelectedType(t)} className={`w-full text-left px-4 py-3 rounded-lg border-2 transition text-sm font-medium ${selectedType === t ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 hover:border-gray-300'}`}>{t}</button>
                ))}
              </div>
              <div className="flex gap-3">
                <button onClick={handleRequest} disabled={requesting} className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-50">
                  {requesting ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Zap className="w-4 h-4" />}
                  Lancer
                </button>
                <button onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Annuler</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
