import React from 'react';
import { Routes, Route } from 'react-router-dom';
import ClientLayout from '../../components/layouts/ClientLayout';
import TicketsPage from './pages/TicketsPage';
import AnalysisPage from './pages/AnalysisPage';
import ProfilePage from './pages/ProfilePage';
import AssistantPage from './pages/AssistantPage';
import InvoicesPage from './pages/InvoicesPage';

export default function ClientDashboard() {
  return (
    <ClientLayout>
      <Routes>
        <Route path="/invoices" element={<InvoicesPage />} />
        <Route path="/tickets" element={<TicketsPage />} />
        <Route path="/analysis" element={<AnalysisPage />} />
        <Route path="/assistant" element={<AssistantPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/" element={<InvoicesPage />} />
      </Routes>
    </ClientLayout>
  );
}
