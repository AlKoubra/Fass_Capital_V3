import React, { useState, useEffect, useRef } from 'react';
import { Play, Square, RotateCw, Activity, CheckCircle, XCircle, Clock, Zap, AlertTriangle } from 'lucide-react';
import { useToast } from '../../../components/Toast';

const INITIAL_AGENTS = [
  {
    id: 'fraud',
    name: 'Agent Fraude',
    description: 'Détecte les transactions suspectes et anomalies',
    status: 'running',
    lastRun: new Date(Date.now() - 120000).toISOString(),
    processed: 1247,
    alerts: 3,
    color: 'red',
  },
  {
    id: 'analyst',
    name: 'Agent Analyste',
    description: 'Analyse financière et scoring client',
    status: 'running',
    lastRun: new Date(Date.now() - 45000).toISOString(),
    processed: 892,
    alerts: 0,
    color: 'blue',
  },
  {
    id: 'validation',
    name: 'Agent Validation',
    description: 'Validation des données et conformité',
    status: 'stopped',
    lastRun: new Date(Date.now() - 3600000).toISOString(),
    processed: 450,
    alerts: 1,
    color: 'yellow',
  },
  {
    id: 'rag',
    name: 'Agent RAG',
    description: 'Recherche documentaire et vectorielle (Qdrant)',
    status: 'running',
    lastRun: new Date(Date.now() - 20000).toISOString(),
    processed: 2104,
    alerts: 0,
    color: 'purple',
  },
  {
    id: 'assistant',
    name: 'Agent Assistant Rectificatif',
    description: 'Traitement des requêtes client et corrections',
    status: 'running',
    lastRun: new Date(Date.now() - 5000).toISOString(),
    processed: 318,
    alerts: 0,
    color: 'green',
  },
];

const colorMap = {
  red: { bg: 'bg-red-100', text: 'text-red-700', dot: 'bg-red-500', border: 'border-red-200' },
  blue: { bg: 'bg-blue-100', text: 'text-blue-700', dot: 'bg-blue-500', border: 'border-blue-200' },
  yellow: { bg: 'bg-yellow-100', text: 'text-yellow-700', dot: 'bg-yellow-500', border: 'border-yellow-200' },
  purple: { bg: 'bg-purple-100', text: 'text-purple-700', dot: 'bg-purple-500', border: 'border-purple-200' },
  green: { bg: 'bg-green-100', text: 'text-green-700', dot: 'bg-green-500', border: 'border-green-200' },
};

function timeAgo(iso) {
  const diff = Math.floor((Date.now() - new Date(iso)) / 1000);
  if (diff < 60) return `il y a ${diff}s`;
  if (diff < 3600) return `il y a ${Math.floor(diff / 60)}min`;
  return `il y a ${Math.floor(diff / 3600)}h`;
}

const LOGS_MAX = 60;
let logId = 1;

function generateLog(agents) {
  const running = agents.filter(a => a.status === 'running');
  if (running.length === 0) return null;
  const agent = running[Math.floor(Math.random() * running.length)];
  const messages = {
    fraud: ['Transaction analysée — score 0.02 (OK)', 'Alerte: montant inhabituel détecté', 'Batch de 50 transactions traité'],
    analyst: ['Score financier calculé: 8.4/10', 'Rapport mensuel généré', 'Nouvelle analyse demandée — en cours'],
    validation: ['Document validé avec succès', 'Erreur de conformité détectée', 'Schéma vérifié OK'],
    rag: ['Query vectorielle exécutée (12ms)', 'Index mis à jour — 1204 vecteurs', 'Document indexé: rapport_Q1.pdf'],
    assistant: ['Message client reçu — traitement', 'Réponse envoyée au client', 'Rectification appliquée sur ticket TKT-042'],
  };
  const msgs = messages[agent.id] || ['Tâche exécutée'];
  return {
    id: logId++,
    agentId: agent.id,
    agentName: agent.name,
    color: agent.color,
    message: msgs[Math.floor(Math.random() * msgs.length)],
    time: new Date().toLocaleTimeString(),
    level: Math.random() > 0.85 ? 'warn' : 'info',
  };
}

export default function MonitoringPage() {
  const { show, ToastEl } = useToast();
  const [agents, setAgents] = useState(INITIAL_AGENTS);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState({});
  const logsRef = useRef(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setAgents(prev => {
        const updated = prev.map(a =>
          a.status === 'running'
            ? { ...a, lastRun: new Date().toISOString(), processed: a.processed + Math.floor(Math.random() * 3) }
            : a
        );
        const log = generateLog(updated);
        if (log) {
          setLogs(l => [log, ...l].slice(0, LOGS_MAX));
        }
        return updated;
      });
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (logsRef.current) logsRef.current.scrollTop = 0;
  }, [logs]);

  const toggleAgent = async (id) => {
    setLoading(l => ({ ...l, [id]: true }));
    await new Promise(r => setTimeout(r, 800));
    setAgents(prev => prev.map(a => {
      if (a.id !== id) return a;
      const next = a.status === 'running' ? 'stopped' : 'running';
      show(next === 'running' ? `${a.name} démarré` : `${a.name} arrêté`, next === 'running' ? 'success' : 'error');
      return { ...a, status: next, lastRun: next === 'running' ? new Date().toISOString() : a.lastRun };
    }));
    setLoading(l => ({ ...l, [id]: false }));
  };

  const restartAgent = async (id) => {
    setLoading(l => ({ ...l, [id + '_restart']: true }));
    setAgents(prev => prev.map(a => a.id === id ? { ...a, status: 'restarting' } : a));
    await new Promise(r => setTimeout(r, 1500));
    setAgents(prev => prev.map(a => {
      if (a.id !== id) return a;
      const agent = prev.find(x => x.id === id);
      show(`${agent?.name} redémarré`, 'success');
      return { ...a, status: 'running', lastRun: new Date().toISOString() };
    }));
    setLoading(l => ({ ...l, [id + '_restart']: false }));
  };

  const running = agents.filter(a => a.status === 'running').length;
  const stopped = agents.filter(a => a.status === 'stopped').length;

  return (
    <div>
      {ToastEl}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Monitoring des Agents</h1>
        <p className="text-gray-600 mt-1">Contrôlez et surveillez les agents IA en temps réel</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-xl shadow p-4 flex items-center gap-3">
          <Activity className="w-8 h-8 text-blue-500" />
          <div><p className="text-xs text-gray-500">Total Agents</p><p className="text-2xl font-bold">{agents.length}</p></div>
        </div>
        <div className="bg-white rounded-xl shadow p-4 flex items-center gap-3">
          <CheckCircle className="w-8 h-8 text-green-500" />
          <div><p className="text-xs text-gray-500">En cours</p><p className="text-2xl font-bold text-green-600">{running}</p></div>
        </div>
        <div className="bg-white rounded-xl shadow p-4 flex items-center gap-3">
          <XCircle className="w-8 h-8 text-gray-400" />
          <div><p className="text-xs text-gray-500">Arrêtés</p><p className="text-2xl font-bold text-gray-500">{stopped}</p></div>
        </div>
        <div className="bg-white rounded-xl shadow p-4 flex items-center gap-3">
          <Zap className="w-8 h-8 text-yellow-500" />
          <div><p className="text-xs text-gray-500">Tâches totales</p><p className="text-2xl font-bold">{agents.reduce((s, a) => s + a.processed, 0).toLocaleString()}</p></div>
        </div>
      </div>

      {/* Agents grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
        {agents.map(agent => {
          const c = colorMap[agent.color];
          const isRunning = agent.status === 'running';
          const isRestarting = agent.status === 'restarting';
          const isLoading = loading[agent.id];
          return (
            <div key={agent.id} className={`bg-white rounded-xl shadow border-l-4 ${c.border.replace('border', 'border-l')} p-5`}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 ${c.bg} rounded-lg flex items-center justify-center`}>
                    <Activity className={`w-5 h-5 ${c.text}`} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{agent.name}</h3>
                    <p className="text-xs text-gray-500">{agent.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${isRunning ? 'bg-green-500 animate-pulse' : isRestarting ? 'bg-yellow-500 animate-pulse' : 'bg-gray-300'}`} />
                  <span className={`text-xs font-medium ${isRunning ? 'text-green-600' : isRestarting ? 'text-yellow-600' : 'text-gray-500'}`}>
                    {isRestarting ? 'Redémarrage...' : isRunning ? 'Actif' : 'Arrêté'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 mb-4 text-center">
                <div className="bg-gray-50 rounded-lg p-2">
                  <p className="text-xs text-gray-500">Traités</p>
                  <p className="font-bold text-gray-900">{agent.processed.toLocaleString()}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-2">
                  <p className="text-xs text-gray-500">Alertes</p>
                  <p className={`font-bold ${agent.alerts > 0 ? 'text-red-600' : 'text-gray-900'}`}>{agent.alerts}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-2">
                  <p className="text-xs text-gray-500">Dernier run</p>
                  <p className="font-bold text-gray-900 text-xs">{timeAgo(agent.lastRun)}</p>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => toggleAgent(agent.id)}
                  disabled={isLoading || isRestarting}
                  className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition disabled:opacity-50 ${
                    isRunning
                      ? 'bg-red-100 text-red-700 hover:bg-red-200'
                      : 'bg-green-100 text-green-700 hover:bg-green-200'
                  }`}
                >
                  {isLoading ? <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" /> :
                    isRunning ? <><Square className="w-4 h-4" /> Arrêter</> : <><Play className="w-4 h-4" /> Démarrer</>}
                </button>
                <button
                  onClick={() => restartAgent(agent.id)}
                  disabled={loading[agent.id + '_restart'] || isRestarting}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium bg-blue-100 text-blue-700 hover:bg-blue-200 transition disabled:opacity-50"
                >
                  <RotateCw className={`w-4 h-4 ${loading[agent.id + '_restart'] || isRestarting ? 'animate-spin' : ''}`} />
                  Restart
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Logs */}
      <div className="bg-gray-950 rounded-xl shadow p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-white font-semibold flex items-center gap-2">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            Logs en temps réel
          </h2>
          <button onClick={() => setLogs([])} className="text-xs text-gray-500 hover:text-gray-300 transition">Effacer</button>
        </div>
        <div ref={logsRef} className="h-64 overflow-y-auto font-mono text-xs space-y-1 pr-1">
          {logs.length === 0 && <p className="text-gray-600">En attente de logs...</p>}
          {logs.map(log => (
            <div key={log.id} className="flex items-start gap-2">
              <span className="text-gray-600 shrink-0">{log.time}</span>
              <span className={`shrink-0 px-1.5 py-0.5 rounded text-xs ${colorMap[log.color]?.bg} ${colorMap[log.color]?.text}`}>
                {log.agentName.split(' ').slice(-1)[0]}
              </span>
              <span className={log.level === 'warn' ? 'text-yellow-400' : 'text-green-400'}>{log.message}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
