import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, RotateCw, Sparkles } from 'lucide-react';
import { useAuthStore } from '../../../stores/authStore';

const RESPONSES = {
  virement: [
    "J'ai vérifié votre demande de virement. Le délai standard est de 2 à 3 jours ouvrés. Si votre virement date de plus de 72h, je peux ouvrir une rectification prioritaire.",
    "Votre virement est bien enregistré dans notre système. Le numéro de référence est VIR-{id}. Souhaitez-vous que je notifie l'équipe de traitement ?",
  ],
  facture: [
    "J'ai retrouvé les factures associées à votre compte. Il semblerait qu'une facture du mois de mars présente une discordance. Je peux générer une facture rectificative immédiatement.",
    "La facture {id} a été rectifiée et vous sera envoyée par email sous 24h. Le montant correct est maintenant enregistré dans notre système.",
  ],
  fraude: [
    "Votre signalement a été transmis à l'agent de détection de fraude. Une analyse complète sera effectuée dans les 4 heures. Cas référencé : FRD-{id}.",
    "Notre système n'a détecté aucune activité frauduleuse sur votre compte ces 30 derniers jours. Score de confiance : 98%. Si vous observez quelque chose de suspect, décrivez-le précisément.",
  ],
  analyse: [
    "J'ai lancé une nouvelle analyse financière sur votre compte. Résultats disponibles dans 2-3 minutes. Score préliminaire : 8.2/10.",
    "L'analyse de votre portefeuille indique une santé financière bonne. Points d'attention : 2 transactions à vérifier ce trimestre.",
  ],
  ticket: [
    "Ticket créé avec succès : TKT-{id}. Un conseiller vous contactera sous 24h. Vous pouvez suivre l'avancement dans la section Tickets.",
    "J'ai mis à jour votre ticket et escaladé la demande. Priorité haute assignée. Délai de résolution estimé : 4h.",
  ],
  bonjour: [
    "Bonjour ! Je suis l'Agent Assistant Rectificatif de FaaS Capital. Je peux vous aider avec vos virements, factures, analyses et signalements. Comment puis-je vous aider ?",
    "Bonjour ! Ravi de vous assister. Décrivez votre problème et je prendrai en charge la rectification immédiatement.",
  ],
  default: [
    "J'ai bien reçu votre message. Laissez-moi analyser votre situation... Pourriez-vous préciser s'il s'agit d'un virement, d'une facture, ou d'une analyse à corriger ?",
    "Demande enregistrée (réf. {id}). Je transmets votre requête aux services compétents. Délai de traitement : 24-48h. Y a-t-il d'autres détails à ajouter ?",
    "Je vais traiter votre demande. Pour optimiser la rectification, pourriez-vous indiquer la date et le montant concernés ?",
  ],
};

function pickResponse(text) {
  const lower = text.toLowerCase();
  let pool = RESPONSES.default;
  if (/virement|transfert|paiement/.test(lower)) pool = RESPONSES.virement;
  else if (/facture|invoice|montant/.test(lower)) pool = RESPONSES.facture;
  else if (/fraude|suspicious|suspect|arnaque/.test(lower)) pool = RESPONSES.fraude;
  else if (/analys|rapport|score/.test(lower)) pool = RESPONSES.analyse;
  else if (/ticket|support|problème|bug/.test(lower)) pool = RESPONSES.ticket;
  else if (/bonjour|salut|hello|bonsoir/.test(lower)) pool = RESPONSES.bonjour;
  const id = Math.floor(Math.random() * 9000 + 1000);
  return pool[Math.floor(Math.random() * pool.length)].replace('{id}', String(id));
}

const SUGGESTIONS = [
  'Mon virement n\'est pas arrivé',
  'Je veux signaler une erreur de facturation',
  'Lancer une analyse de fraude',
  'Créer un ticket support',
];

export default function AssistantPage() {
  const user = useAuthStore(s => s.user);
  const [messages, setMessages] = useState([
    {
      id: 1,
      from: 'bot',
      text: `Bonjour ${user?.name || 'Client'} ! Je suis l'**Agent Assistant Rectificatif** de FaaS Capital.\n\nJe peux vous aider à :\n• Rectifier un virement ou paiement\n• Corriger une facture erronée\n• Signaler une fraude\n• Lancer une analyse IA\n• Ouvrir un ticket support\n\nComment puis-je vous aider aujourd'hui ?`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const sendMessage = async (text) => {
    const trimmed = (text || input).trim();
    if (!trimmed) return;
    setInput('');

    const userMsg = {
      id: Date.now(),
      from: 'user',
      text: trimmed,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages(m => [...m, userMsg]);
    setTyping(true);

    const delay = 800 + Math.random() * 1200;
    await new Promise(r => setTimeout(r, delay));

    const botMsg = {
      id: Date.now() + 1,
      from: 'bot',
      text: pickResponse(trimmed),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages(m => [...m, botMsg]);
    setTyping(false);
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  const renderText = (text) => {
    return text.split('\n').map((line, i) => {
      const bold = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
      return <p key={i} className="leading-relaxed" dangerouslySetInnerHTML={{ __html: bold }} />;
    });
  };

  return (
    <div className="flex flex-col h-full max-h-[calc(100vh-120px)]">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <Sparkles className="w-7 h-7 text-blue-600" />
            Assistant Rectificatif
          </h1>
          <p className="text-gray-600 mt-1">Agent IA pour la gestion et correction de vos opérations</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-green-100 text-green-700 rounded-full text-sm font-medium">
          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
          En ligne
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 bg-white rounded-2xl shadow flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map(msg => (
            <div key={msg.id} className={`flex gap-3 ${msg.from === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                msg.from === 'bot' ? 'bg-blue-600' : 'bg-gray-200'
              }`}>
                {msg.from === 'bot'
                  ? <Bot className="w-5 h-5 text-white" />
                  : <User className="w-5 h-5 text-gray-600" />}
              </div>
              <div className={`max-w-[75%] ${msg.from === 'user' ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
                <div className={`px-4 py-3 rounded-2xl text-sm space-y-1 ${
                  msg.from === 'bot'
                    ? 'bg-gray-50 border border-gray-200 text-gray-800 rounded-tl-none'
                    : 'bg-blue-600 text-white rounded-tr-none'
                }`}>
                  {renderText(msg.text)}
                </div>
                <span className="text-xs text-gray-400">{msg.time}</span>
              </div>
            </div>
          ))}

          {typing && (
            <div className="flex gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div className="bg-gray-50 border border-gray-200 px-4 py-3 rounded-2xl rounded-tl-none">
                <div className="flex gap-1.5 items-center h-4">
                  {[0, 1, 2].map(i => (
                    <span key={i} className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 150}ms` }} />
                  ))}
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Suggestions */}
        {messages.length <= 2 && (
          <div className="px-6 pb-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map(s => (
              <button
                key={s}
                onClick={() => sendMessage(s)}
                className="text-xs px-3 py-1.5 border border-blue-200 text-blue-600 rounded-full hover:bg-blue-50 transition"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="border-t p-4 flex gap-3">
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            rows={1}
            placeholder="Décrivez votre problème... (Entrée pour envoyer)"
            className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            style={{ minHeight: 44, maxHeight: 120 }}
          />
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || typing}
            className="w-11 h-11 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-40 flex items-center justify-center transition"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
