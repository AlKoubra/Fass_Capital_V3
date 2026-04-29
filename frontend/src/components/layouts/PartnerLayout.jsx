import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { Users, Wallet, BarChart3, LogOut, Menu, X, FileText } from 'lucide-react';

export default function PartnerLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const navigate = useNavigate();
  const { logout, user } = useAuthStore();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { icon: <FileText className="w-5 h-5" />, label: 'Factures', path: '/partner/invoices' },
    { icon: <Users className="w-5 h-5" />, label: 'Clients', path: '/partner/clients' },
    { icon: <Wallet className="w-5 h-5" />, label: 'Commissions', path: '/partner/commissions' },
    { icon: <BarChart3 className="w-5 h-5" />, label: 'Reports', path: '/partner/reports' },
  ];

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-purple-900 text-white transition-all duration-300 flex flex-col`}>
        <div className="p-4 flex items-center justify-between">
          {sidebarOpen && <h2 className="font-bold text-lg">FC Partner</h2>}
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="hover:bg-purple-800 p-1 rounded">
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className="flex items-center gap-3 p-3 hover:bg-purple-800 rounded-lg transition"
            >
              {item.icon}
              {sidebarOpen && <span>{item.label}</span>}
            </Link>
          ))}
        </nav>

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 p-3 m-4 hover:bg-purple-800 rounded-lg transition text-red-400"
        >
          <LogOut className="w-5 h-5" />
          {sidebarOpen && <span>Logout</span>}
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-white shadow-sm p-4 flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600">Welcome back</p>
            <p className="font-semibold text-gray-900">{user?.name || 'Partner'}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs text-gray-600">Account Status</p>
              <p className="font-semibold text-green-600">Active</p>
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-auto p-6">
          {children}
        </div>
      </div>
    </div>
  );
}
