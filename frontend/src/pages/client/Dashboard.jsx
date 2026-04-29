import React from 'react';
import { Routes, Route } from 'react-router-dom';
import ClientLayout from '../../components/layouts/ClientLayout';
import TicketsPage from './pages/TicketsPage';
import AnalysisPage from './pages/AnalysisPage';
import ProfilePage from './pages/ProfilePage';
import AssistantPage from './pages/AssistantPage';

export default function ClientDashboard() {
  return (
    <ClientLayout>
      <Routes>
        <Route path="/tickets" element={<TicketsPage />} />
        <Route path="/analysis" element={<AnalysisPage />} />
        <Route path="/assistant" element={<AssistantPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/" element={<TicketsPage />} />
      </Routes>
    </ClientLayout>
  );
}
