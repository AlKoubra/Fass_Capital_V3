import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { BarChart3, Ticket, User, LogOut, Menu, X, MessageSquare, FileText } from 'lucide-react';

export default function ClientLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const { logout, user } = useAuthStore();

  const handleLogout = () => { logout(); navigate('/login'); };

  const navItems = [
    { icon: <FileText className="w-5 h-5" />, label: 'Factures', path: '/client/invoices' },
    { icon: <Ticket className="w-5 h-5" />, label: 'Tickets', path: '/client/tickets' },
    { icon: <BarChart3 className="w-5 h-5" />, label: 'Analyses', path: '/client/analysis' },
    { icon: <MessageSquare className="w-5 h-5" />, label: 'Assistant IA', path: '/client/assistant' },
    { icon: <User className="w-5 h-5" />, label: 'Profil', path: '/client/profile' },
  ];

  return (
    <div className="flex h-screen bg-gray-100">
      <div className={`${sidebarOpen ? 'w-64' : 'w-16'} bg-gray-900 text-white transition-all duration-300 flex flex-col shrink-0`}>
        <div className="p-4 flex items-center justify-between border-b border-gray-800">
          {sidebarOpen && (
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center text-xs font-black">FC</div>
              <span className="font-bold text-sm">Client</span>
            </div>
          )}
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="hover:bg-gray-800 p-1.5 rounded-lg transition ml-auto">
            {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const active = location.pathname.startsWith(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition text-sm ${
                  active ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                }`}
              >
                {item.icon}
                {sidebarOpen && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-gray-800">
          {sidebarOpen && (
            <div className="px-3 py-2 mb-2">
              <p className="text-xs text-gray-500">Connecté en tant que</p>
              <p className="text-sm font-medium text-white truncate">{user?.name || 'Client'}</p>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-400 hover:bg-gray-800 hover:text-red-400 transition text-sm"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            {sidebarOpen && <span>Déconnexion</span>}
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="bg-white shadow-sm px-6 py-3 flex items-center justify-between border-b border-gray-200">
          <div>
            <p className="text-xs text-gray-500">Bienvenue</p>
            <p className="font-semibold text-gray-900">{user?.name || 'Client'}</p>
          </div>
          <div className="flex items-center gap-2 px-3 py-1 bg-green-50 border border-green-200 rounded-full">
            <span className="w-2 h-2 bg-green-500 rounded-full" />
            <span className="text-xs font-medium text-green-700">Compte actif</span>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-6">{children}</div>
      </div>
    </div>
  );
}
