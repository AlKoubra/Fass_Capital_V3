import React, { useState, useEffect } from 'react';
import {
  FileText, X, Eye, Loader, Clock, CheckCircle, AlertCircle, Search,
  ThumbsUp, ThumbsDown, Cpu, ShieldAlert, BarChart2, CheckSquare, Zap,
} from 'lucide-react';
import { partnerAPI } from '../../../api/client';
import { useToast } from '../../../components/Toast';

const statusConfig = {
  soumise:    { label: 'Soumise',    badge: 'bg-yellow-100 text-yellow-700', icon: <Clock className="w-3.5 h-3.5" /> },
  en_examen:  { label: 'En examen',  badge: 'bg-blue-100 text-blue-700',   icon: <Search className="w-3.5 h-3.5" /> },
  approuvee:  { label: 'Approuvée',  badge: 'bg-green-100 text-green-700', icon: <CheckCircle className="w-3.5 h-3.5" /> },
  rejetee:    { label: 'Rejetée',    badge: 'bg-red-100 text-red-700',     icon: <AlertCircle className="w-3.5 h-3.5" /> },
};

const risqueConfig = {
  FAIBLE:  { badge: 'bg-green-100 text-green-700 border-green-300', label: 'FAIBLE' },
  MOYEN:   { badge: 'bg-yellow-100 text-yellow-700 border-yellow-300', label: 'MOYEN' },
  ELEVE:   { badge: 'bg-red-100 text-red-700 border-red-300', label: 'ÉLEVÉ' },
};

const decisionConfig = {
  PRE_ACCEPTE:           { badge: 'bg-green-100 text-green-800 border-green-300', label: 'PRÉ-ACCEPTÉ' },
  REJETE:                { badge: 'bg-red-100 text-red-800 border-red-300', label: 'REJETÉ' },
  TRANSFERE_ANALYSTE:    { badge: 'bg-orange-100 text-orange-800 border-orange-300', label: 'TRANSFÉRÉ ANALYSTE' },
  INFOS_COMPLEMENTAIRES: { badge: 'bg-blue-100 text-blue-800 border-blue-300', label: 'INFOS COMPLÉMENTAIRES' },
};

const pipelineStatutIcon = (statut) => {
  if (statut === 'terminé' || statut === 'ok') return <CheckCircle className="w-4 h-4 text-green-500" />;
  if (statut === 'erreur') return <AlertCircle className="w-4 h-4 text-red-500" />;
  return <Clock className="w-4 h-4 text-orange-400" />;
};

const fmt = (n) => n != null ? new Intl.NumberFormat('fr-FR').format(n) + ' FCFA' : '—';
const pct = (v) => `${Math.round(v * 100)} %`;

export default function PartnerInvoicesPage() {
  const { show, ToastEl } = useToast();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [reviewForm, setReviewForm] = useState({ status: '', partner_notes: '' });
  const [saving, setSaving] = useState(false);
  const [analysing, setAnalysing] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');

  const load = async () => {
    try {
      const res = await partnerAPI.getInvoices();
      setInvoices(res.data);
    } catch { show('Erreur de chargement des factures', 'error'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openReview = (inv) => {
    setSelected(inv);
    setReviewForm({ status: inv.status === 'soumise' ? 'en_examen' : inv.status, partner_notes: inv.partner_notes || '' });
  };

  const handleReview = async (e) => {
    e.preventDefault();
    if (!reviewForm.status) { show('Veuillez choisir un statut', 'error'); return; }
    setSaving(true);
    try {
      const res = await partnerAPI.reviewInvoice(selected.id, reviewForm);
      setInvoices(list => list.map(i => i.id === selected.id ? res.data : i));
      setSelected(res.data);
      show(`Facture ${res.data.ref} mise à jour`);
    } catch { show('Erreur lors de la mise à jour', 'error'); }
    finally { setSaving(false); }
  };

  const handleAnalyse = async () => {
    setAnalysing(true);
    try {
      const res = await partnerAPI.analyseInvoice(selected.id);
      setInvoices(list => list.map(i => i.id === selected.id ? res.data : i));
      setSelected(res.data);
      show('Analyse IA terminée');
    } catch { show('Erreur lors de l\'analyse', 'error'); }
    finally { setAnalysing(false); }
  };

  const filtered = filterStatus === 'all' ? invoices : invoices.filter(i => i.status === filterStatus);
  const statCounts = ['soumise', 'en_examen', 'approuvee', 'rejetee'].reduce((acc, s) => {
    acc[s] = invoices.filter(i => i.status === s).length;
    return acc;
  }, {});

  if (loading) return <div className="flex items-center justify-center h-64"><Loader className="w-8 h-8 animate-spin text-purple-500" /></div>;

  return (
    <div>
      {ToastEl}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Factures reçues</h1>
        <p className="text-gray-600 mt-1">{invoices.length} facture{invoices.length !== 1 ? 's' : ''} au total</p>
      </div>

      {/* Compteurs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { key: 'soumise',   label: 'À traiter',  color: 'text-yellow-500' },
          { key: 'en_examen', label: 'En examen',  color: 'text-blue-500' },
          { key: 'approuvee', label: 'Approuvées', color: 'text-green-500' },
          { key: 'rejetee',   label: 'Rejetées',   color: 'text-red-500' },
        ].map(s => (
          <button key={s.key}
            onClick={() => setFilterStatus(filterStatus === s.key ? 'all' : s.key)}
            className={`bg-white p-4 rounded-xl shadow flex items-center gap-3 text-left transition hover:shadow-md ${filterStatus === s.key ? 'ring-2 ring-purple-500' : ''}`}
          >
            <FileText className={`w-7 h-7 ${s.color}`} />
            <div><p className="text-gray-600 text-sm">{s.label}</p><p className="text-2xl font-bold">{statCounts[s.key]}</p></div>
          </button>
        ))}
      </div>

      {filterStatus !== 'all' && (
        <div className="mb-4 flex items-center gap-2">
          <span className="text-sm text-gray-600">Filtre :</span>
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${statusConfig[filterStatus]?.badge}`}>
            {statusConfig[filterStatus]?.icon}{statusConfig[filterStatus]?.label}
          </span>
          <button onClick={() => setFilterStatus('all')} className="text-xs text-gray-400 hover:text-gray-600 underline">Effacer</button>
        </div>
      )}

      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Réf</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Client</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Débiteur</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Montant</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Analyse IA</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Statut</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && <tr><td colSpan={7} className="px-6 py-10 text-center text-gray-400">Aucune facture</td></tr>}
            {filtered.map(inv => {
              const sc = statusConfig[inv.status] || statusConfig.soumise;
              const ia = inv.analyse_ia;
              const verdict = ia?.verdict?.decision;
              const dc = verdict ? decisionConfig[verdict] : null;
              return (
                <tr key={inv.id} className="border-b hover:bg-gray-50 transition">
                  <td className="px-6 py-4 text-sm font-mono text-purple-600 font-medium">{inv.ref}</td>
                  <td className="px-6 py-4">
                    <p className="text-sm font-medium text-gray-900">{inv.client_name}</p>
                    <p className="text-xs text-gray-400">{inv.client_company}</p>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-700">{inv.debiteur}</td>
                  <td className="px-6 py-4 text-sm font-semibold text-gray-900">{fmt(inv.montant)}</td>
                  <td className="px-6 py-4">
                    {dc
                      ? <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${dc.badge}`}><Cpu className="w-3 h-3" />{dc.label}</span>
                      : <span className="text-xs text-gray-400 italic">Non analysée</span>}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium ${sc.badge}`}>{sc.icon}{sc.label}</span>
                  </td>
                  <td className="px-6 py-4">
                    <button onClick={() => openReview(inv)} className="flex items-center gap-1 text-purple-600 hover:text-purple-800 text-sm font-medium hover:underline">
                      <Eye className="w-4 h-4" />Traiter
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modale traitement */}
      {selected && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b sticky top-0 bg-white z-10">
              <div>
                <h2 className="text-lg font-semibold">Traitement — {selected.ref}</h2>
                <p className="text-sm text-gray-500">{selected.client_name} · {selected.client_company}</p>
              </div>
              <button onClick={() => setSelected(null)} className="hover:bg-gray-100 p-1 rounded-lg"><X className="w-5 h-5 text-gray-500" /></button>
            </div>

            <div className="p-6 space-y-6">
              {/* Détails facture */}
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Détails de la facture</p>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="bg-gray-50 p-3 rounded-lg"><p className="text-gray-500 text-xs mb-1">N° Facture</p><p className="font-semibold">{selected.numero}</p></div>
                  <div className="bg-gray-50 p-3 rounded-lg"><p className="text-gray-500 text-xs mb-1">Date émission</p><p className="font-semibold">{selected.date_emission}</p></div>
                  <div className="bg-gray-50 p-3 rounded-lg"><p className="text-gray-500 text-xs mb-1">Débiteur</p><p className="font-semibold">{selected.debiteur}</p></div>
                  <div className="bg-gray-50 p-3 rounded-lg"><p className="text-gray-500 text-xs mb-1">Échéance</p><p className="font-semibold">{selected.echeance_jours} jours</p></div>
                  <div className="bg-purple-50 p-3 rounded-lg col-span-2"><p className="text-gray-500 text-xs mb-1">Montant</p><p className="font-bold text-purple-700 text-lg">{fmt(selected.montant)}</p></div>
                </div>
                {selected.description && (
                  <div className="mt-3 bg-gray-50 p-3 rounded-lg text-sm"><p className="text-gray-500 text-xs mb-1">Description</p><p className="text-gray-700">{selected.description}</p></div>
                )}
              </div>

              {/* Bouton Analyse IA */}
              <div className="border-t pt-4">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Analyse IA — Pipeline agents</p>
                  <button
                    onClick={handleAnalyse}
                    disabled={analysing}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700 transition font-medium disabled:opacity-50"
                  >
                    {analysing
                      ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Analyse en cours...</>
                      : <><Zap className="w-4 h-4" />{selected.analyse_ia ? 'Relancer l\'analyse' : 'Lancer l\'analyse IA'}</>}
                  </button>
                </div>

                {selected.analyse_ia ? (
                  <div className="space-y-4">
                    {/* Statut pipeline */}
                    <div className="bg-gray-50 rounded-xl p-4">
                      <p className="text-xs font-semibold text-gray-500 mb-3 flex items-center gap-1.5"><Cpu className="w-3.5 h-3.5" />Pipeline d'exécution</p>
                      <div className="space-y-2">
                        {selected.analyse_ia.pipeline.map((step, i) => (
                          <div key={i} className="flex items-center gap-3 text-sm">
                            {pipelineStatutIcon(step.statut)}
                            <span className="font-medium text-gray-700 w-48">{step.agent}</span>
                            <span className="text-gray-400 text-xs italic">{step.statut}</span>
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-gray-400 mt-3">Exécuté le {new Date(selected.analyse_ia.run_at).toLocaleString('fr-FR')}</p>
                    </div>

                    {/* Agent Fraude */}
                    <div className="border border-red-100 rounded-xl p-4 bg-red-50/40">
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-xs font-semibold text-gray-600 flex items-center gap-1.5"><ShieldAlert className="w-3.5 h-3.5 text-red-500" />Agent Fraude</p>
                        {(() => {
                          const r = risqueConfig[selected.analyse_ia.avis_fraude.niveau_risque];
                          return <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${r.badge}`}>{r.label}</span>;
                        })()}
                      </div>
                      <div className="grid grid-cols-2 gap-2 mb-3 text-sm">
                        <div className="bg-white rounded-lg p-2 text-center">
                          <p className="text-gray-400 text-xs">Confiance</p>
                          <p className="font-bold text-gray-800">{pct(selected.analyse_ia.avis_fraude.confiance)}</p>
                        </div>
                        <div className="bg-white rounded-lg p-2 text-center">
                          <p className="text-gray-400 text-xs">Signaux détectés</p>
                          <p className="font-bold text-gray-800">{selected.analyse_ia.avis_fraude.signaux_detectes.length}</p>
                        </div>
                      </div>
                      {selected.analyse_ia.avis_fraude.signaux_detectes.length > 0 && (
                        <div className="mb-3 space-y-1.5">
                          {selected.analyse_ia.avis_fraude.signaux_detectes.map((s, i) => {
                            const poids = s.poids === 'ELEVE' ? 'bg-red-100 text-red-700' : s.poids === 'MOYEN' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700';
                            return (
                              <div key={i} className="flex items-center justify-between bg-white rounded-lg px-3 py-2 text-xs">
                                <span className="text-gray-700">{s.libelle}</span>
                                <span className={`px-1.5 py-0.5 rounded font-semibold ${poids}`}>{s.poids}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                      <p className="text-xs text-gray-600 italic bg-white rounded-lg p-2">{selected.analyse_ia.avis_fraude.motif}</p>
                    </div>

                    {/* Gate Validation Fraude */}
                    <div className={`border rounded-xl p-3 ${selected.analyse_ia.gate_fraude.ok ? 'border-green-200 bg-green-50/40' : 'border-red-200 bg-red-50/40'}`}>
                      <div className="flex items-center gap-2 text-xs font-semibold text-gray-600">
                        <CheckSquare className={`w-3.5 h-3.5 ${selected.analyse_ia.gate_fraude.ok ? 'text-green-500' : 'text-red-500'}`} />
                        Gate Validation Fraude — {selected.analyse_ia.gate_fraude.invariants_verifies} invariants
                        <span className={`ml-auto px-2 py-0.5 rounded-full font-bold ${selected.analyse_ia.gate_fraude.ok ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {selected.analyse_ia.gate_fraude.ok ? 'PASSÉ' : 'ÉCHOUÉ'}
                        </span>
                      </div>
                      {selected.analyse_ia.gate_fraude.errors.length > 0 && (
                        <ul className="mt-2 space-y-1">{selected.analyse_ia.gate_fraude.errors.map((e, i) => <li key={i} className="text-xs text-red-600">• {e}</li>)}</ul>
                      )}
                    </div>

                    {/* Agent Analyste */}
                    <div className="border border-blue-100 rounded-xl p-4 bg-blue-50/40">
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-xs font-semibold text-gray-600 flex items-center gap-1.5"><BarChart2 className="w-3.5 h-3.5 text-blue-500" />Agent Analyste</p>
                        {(() => {
                          const d = decisionConfig[selected.analyse_ia.avis_analyste.pre_decision];
                          return <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${d.badge}`}>{d.label}</span>;
                        })()}
                      </div>
                      <div className="grid grid-cols-3 gap-2 mb-3 text-sm">
                        <div className="bg-white rounded-lg p-2 text-center">
                          <p className="text-gray-400 text-xs">Confiance</p>
                          <p className="font-bold text-gray-800">{pct(selected.analyse_ia.avis_analyste.confiance)}</p>
                        </div>
                        <div className="bg-white rounded-lg p-2 text-center">
                          <p className="text-gray-400 text-xs">Commission</p>
                          <p className="font-bold text-green-700 text-xs">{selected.analyse_ia.avis_analyste.commission_estimee_fcfa != null ? fmt(selected.analyse_ia.avis_analyste.commission_estimee_fcfa) : '—'}</p>
                        </div>
                        <div className="bg-white rounded-lg p-2 text-center">
                          <p className="text-gray-400 text-xs">Encours après</p>
                          <p className="font-bold text-gray-800 text-xs">{fmt(selected.analyse_ia.avis_analyste.encours_apres_ticket_fcfa)}</p>
                        </div>
                      </div>
                      <p className="text-xs text-gray-600 italic bg-white rounded-lg p-2">{selected.analyse_ia.avis_analyste.motif}</p>
                    </div>

                    {/* Gate Validation Analyste */}
                    <div className={`border rounded-xl p-3 ${selected.analyse_ia.gate_analyste.ok ? 'border-green-200 bg-green-50/40' : 'border-red-200 bg-red-50/40'}`}>
                      <div className="flex items-center gap-2 text-xs font-semibold text-gray-600">
                        <CheckSquare className={`w-3.5 h-3.5 ${selected.analyse_ia.gate_analyste.ok ? 'text-green-500' : 'text-red-500'}`} />
                        Gate Validation Analyste — {selected.analyse_ia.gate_analyste.invariants_verifies} invariants
                        <span className={`ml-auto px-2 py-0.5 rounded-full font-bold ${selected.analyse_ia.gate_analyste.ok ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {selected.analyse_ia.gate_analyste.ok ? 'PASSÉ' : 'ÉCHOUÉ'}
                        </span>
                      </div>
                      {selected.analyse_ia.gate_analyste.errors.length > 0 && (
                        <ul className="mt-2 space-y-1">{selected.analyse_ia.gate_analyste.errors.map((e, i) => <li key={i} className="text-xs text-red-600">• {e}</li>)}</ul>
                      )}
                    </div>

                    {/* Verdict final */}
                    {(() => {
                      const d = decisionConfig[selected.analyse_ia.verdict.decision];
                      return (
                        <div className={`border-2 rounded-xl p-4 ${d.badge}`}>
                          <p className="text-xs font-bold uppercase tracking-wide mb-1">Verdict final du pipeline</p>
                          <p className="text-lg font-black">{d.label}</p>
                          {selected.analyse_ia.verdict.commission_estimee_fcfa != null && (
                            <p className="text-sm mt-1 font-semibold">Commission : {fmt(selected.analyse_ia.verdict.commission_estimee_fcfa)}</p>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center text-gray-400">
                    <Cpu className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">Cliquez sur "Lancer l'analyse IA" pour exécuter le pipeline agents</p>
                    <p className="text-xs mt-1">Agent Fraude → Gate → Agent Analyste → Gate → Verdict</p>
                  </div>
                )}
              </div>

              {/* Décision manuelle */}
              <form onSubmit={handleReview} className="space-y-4 border-t pt-4">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Décision manuelle</p>
                <div className="flex gap-3">
                  {[
                    { value: 'en_examen', label: 'En examen', icon: <Search className="w-4 h-4" />, color: 'border-blue-400 bg-blue-50 text-blue-700' },
                    { value: 'approuvee', label: 'Approuver', icon: <ThumbsUp className="w-4 h-4" />, color: 'border-green-400 bg-green-50 text-green-700' },
                    { value: 'rejetee',   label: 'Rejeter',   icon: <ThumbsDown className="w-4 h-4" />, color: 'border-red-400 bg-red-50 text-red-700' },
                  ].map(opt => (
                    <button key={opt.value} type="button"
                      onClick={() => setReviewForm(f => ({ ...f, status: opt.value }))}
                      className={`flex-1 flex flex-col items-center gap-1 p-3 rounded-lg border-2 text-sm font-medium transition ${reviewForm.status === opt.value ? opt.color : 'border-gray-200 text-gray-500 hover:border-gray-300'}`}
                    >
                      {opt.icon}{opt.label}
                    </button>
                  ))}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Notes / Commentaire</label>
                  <textarea rows={2} value={reviewForm.partner_notes}
                    onChange={e => setReviewForm(f => ({ ...f, partner_notes: e.target.value }))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none resize-none text-sm"
                    placeholder="Motif de la décision..." />
                </div>
                <div className="flex gap-3">
                  <button type="submit" disabled={saving || !reviewForm.status}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition font-medium disabled:opacity-50">
                    {saving ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                    {saving ? 'Enregistrement...' : 'Valider la décision'}
                  </button>
                  <button type="button" onClick={() => setSelected(null)}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm">Fermer</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
