import React from 'react';
import { Routes, Route } from 'react-router-dom';
import PartnerLayout from '../../components/layouts/PartnerLayout';
import ClientsPage from './pages/ClientsPage';
import CommissionsPage from './pages/CommissionsPage';
import ReportsPage from './pages/ReportsPage';

export default function PartnerDashboard() {
  return (
    <PartnerLayout>
      <Routes>
        <Route path="/clients" element={<ClientsPage />} />
        <Route path="/commissions" element={<CommissionsPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/" element={<ClientsPage />} />
      </Routes>
    </PartnerLayout>
  );
}
