import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/layout/Navbar';

// Customer Pages (Stitch Screens 1 - 7)
import LoginPage from './pages/customer/LoginPage';
import ServicesPage from './pages/customer/ServicesPage';
import ConfirmPage from './pages/customer/ConfirmPage';
import RadarPage from './pages/customer/RadarPage';
import TrackingPage from './pages/customer/TrackingPage';
import BillPage from './pages/customer/BillPage';
import HistoryPage from './pages/customer/HistoryPage';

// Mechanic Partner Pages (Stitch Screens 8 - 13)
import KYCPage from './pages/mechanic/KYCPage';
import DashboardPage from './pages/mechanic/DashboardPage';
import AlertPage from './pages/mechanic/AlertPage';
import NavigationPage from './pages/mechanic/NavigationPage';
import ActiveRepairPage from './pages/mechanic/ActiveRepairPage';
import EarningsPage from './pages/mechanic/EarningsPage';

// Admin Governance & Operations Pages (Stitch Screens 14 - 16)
import AdminOverviewPage from './pages/admin/AdminOverviewPage';
import AdminKYCPage from './pages/admin/AdminKYCPage';
import AdminDispatchesPage from './pages/admin/AdminDispatchesPage';

// Common & Statutory Pages
import TaxInvoicePage from './pages/common/TaxInvoicePage';
import DesignSystemPage from './pages/common/DesignSystemPage';
import NotFoundPage from './pages/common/NotFoundPage';

export default function App() {
  return (
    <BrowserRouter>
      <div style={styles.appWrapper}>
        <Navbar />
        <main style={styles.mainContent}>
          <Routes>
            {/* Design System Tokens Showcase (Day 17) */}
            <Route path="/design-system" element={<DesignSystemPage />} />

            {/* Customer Routes (Screens 1 to 7) */}
            <Route path="/" element={<LoginPage />} />
            <Route path="/login" element={<Navigate to="/" replace />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/request/confirm" element={<ConfirmPage />} />
            <Route path="/request/radar" element={<RadarPage />} />
            <Route path="/tracking/:id" element={<TrackingPage />} />
            <Route path="/request/:id/bill" element={<BillPage />} />
            <Route path="/history" element={<HistoryPage />} />

            {/* Mechanic Partner Routes (Screens 8 to 13) */}
            <Route path="/mechanic/kyc" element={<KYCPage />} />
            <Route path="/mechanic/dashboard" element={<DashboardPage />} />
            <Route path="/mechanic/alert" element={<AlertPage />} />
            <Route path="/mechanic/nav/:id" element={<NavigationPage />} />
            <Route path="/mechanic/job/:id" element={<ActiveRepairPage />} />
            <Route path="/mechanic/earnings" element={<EarningsPage />} />

            {/* Admin Operations Routes (Screens 14 to 16) */}
            <Route path="/admin" element={<AdminOverviewPage />} />
            <Route path="/admin/kyc" element={<AdminKYCPage />} />
            <Route path="/admin/dispatches" element={<AdminDispatchesPage />} />

            {/* Statutory Insurance Tax Invoice Dossier */}
            <Route path="/invoice/:id" element={<TaxInvoicePage />} />

            {/* 404 Fallback */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

const styles = {
  appWrapper: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#FAF8FF',
    fontFamily: "'Inter', sans-serif"
  },
  mainContent: {
    flex: 1
  }
};
