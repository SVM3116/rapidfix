/**
 * ============================================================================
 * FILE: client/src/App.jsx
 * ============================================================================
 *
 * WHAT IS THIS FILE?
 * This is the ROOT APPLICATION COMPONENT and ROUTING HIGHWAY for RapidFix.
 * It configures:
 * 1. React Router v7 (`BrowserRouter`, `Routes`, `Route`)
 * 2. Global Authentication Provider (`<AuthProvider>`)
 * 3. Master Navigation Header (`<Navbar />`)
 * 4. All 18 views corresponding to the 19 Google Stitch UX screens
 *
 * COMPLETE ROUTE MAP & USER FLOWS:
 * ┌───────────────────────────┬──────────────────────────────┬──────────────┐
 * │ Journey / Flow            │ URL Route                    │ Stitch Screen│
 * ├───────────────────────────┼──────────────────────────────┼──────────────┤
 * │ CUSTOMER FLOW             │                              │              │
 * │ • Mobile Login & OTP      │ /                            │ Screen 1     │
 * │ • Breakdown Issue Picker  │ /services                    │ Screen 2     │
 * │ • Slide-Up Confirmation   │ /request/confirm             │ Screen 3     │
 * │ • 5km Sonar Radar Scan    │ /request/radar               │ Screen 4     │
 * │ • Live Tracking & PIN     │ /tracking/:id                │ Screen 5     │
 * │ • Itemized Bill & Rating  │ /request/:id/bill            │ Screen 6     │
 * │ • Saved Garage & Trips    │ /history                     │ Screen 7     │
 * ├───────────────────────────┼──────────────────────────────┼──────────────┤
 * │ MECHANIC PARTNER FLOW     │                              │              │
 * │ • Onboarding & KYC Upload │ /mechanic/kyc                │ Screen 8     │
 * │ • Shift Dashboard & Duty  │ /mechanic/dashboard          │ Screen 9     │
 * │ • 30s Dispatch Alert Modal│ /mechanic/alert              │ Screen 10    │
 * │ • Turn-by-Turn GPS HUD    │ /mechanic/nav/:id            │ Screen 11    │
 * │ • PIN Handshake & Repair  │ /mechanic/job/:id            │ Screen 12    │
 * │ • 7-Day Performance Ledger│ /mechanic/earnings           │ Screen 13    │
 * ├───────────────────────────┼──────────────────────────────┼──────────────┤
 * │ ADMIN GOVERNANCE FLOW     │                              │              │
 * │ • Platform KPIs & Volume  │ /admin                       │ Screen 14    │
 * │ • KYC Document Inspector  │ /admin/kyc                   │ Screen 15    │
 * │ • 50/50 Split Incident Map│ /admin/dispatches            │ Screen 16    │
 * ├───────────────────────────┼──────────────────────────────┼──────────────┤
 * │ COMMON & STATUTORY        │                              │              │
 * │ • IRDAI Insurance Dossier │ /invoice/:id                 │ Tax Invoice  │
 * │ • 404 Fallback View       │ *                            │ Not Found    │
 * └───────────────────────────┴──────────────────────────────┴──────────────┘
 * ============================================================================
 */

import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LocationProvider } from './context/LocationContext';
import Navbar from './components/layout/Navbar';
import OfflineBanner from './components/common/OfflineBanner';
import BottomNav from './components/layout/BottomNav';
import LocationModal from './components/location/LocationModal';
import EmergencySosModal from './components/common/EmergencySosModal';

// ─────────────────────────────────────────────────────────────────────────────
// 1. CUSTOMER PAGE IMPORTS (Stitch Screens 1 - 7)
// Code-split with React.lazy; prefetch immediately only if on customer entry route to preserve instantaneous LCP
// ─────────────────────────────────────────────────────────────────────────────
const isCustomerEntry = typeof window !== 'undefined' && (window.location.pathname === '/' || window.location.pathname === '/login');
const customerLoginPromise = isCustomerEntry ? import('./pages/customer/LoginPage') : null;
const LoginPage = lazy(() => customerLoginPromise || import('./pages/customer/LoginPage'));
const ServicesPage = lazy(() => import('./pages/customer/ServicesPage'));
const BookMechanicPage = lazy(() => import('./pages/customer/BookMechanicPage'));
const ConfirmPage = lazy(() => import('./pages/customer/ConfirmPage'));
const RadarPage = lazy(() => import('./pages/customer/RadarPage'));
const TrackingPage = lazy(() => import('./pages/customer/TrackingPage'));
const BillPage = lazy(() => import('./pages/customer/BillPage'));
const HistoryPage = lazy(() => import('./pages/customer/HistoryPage'));

// ─────────────────────────────────────────────────────────────────────────────
// 2. MECHANIC PARTNER PAGE IMPORTS (Stitch Screens 8 - 13)
// ─────────────────────────────────────────────────────────────────────────────
const KYCPage = lazy(() => import('./pages/mechanic/KYCPage'));
const DashboardPage = lazy(() => import('./pages/mechanic/DashboardPage'));
const AlertPage = lazy(() => import('./pages/mechanic/AlertPage'));
const NavigationPage = lazy(() => import('./pages/mechanic/NavigationPage'));
const ActiveRepairPage = lazy(() => import('./pages/mechanic/ActiveRepairPage'));
const EarningsPage = lazy(() => import('./pages/mechanic/EarningsPage'));

// ─────────────────────────────────────────────────────────────────────────────
// 3. ADMIN GOVERNANCE PAGE IMPORTS (Stitch Screens 14 - 16)
// Code-split to drastically reduce initial bundle footprint
// ─────────────────────────────────────────────────────────────────────────────
const AdminOverviewPage = lazy(() => import('./pages/admin/AdminOverviewPage'));
const AdminKYCPage = lazy(() => import('./pages/admin/AdminKYCPage'));
const AdminDispatchesPage = lazy(() => import('./pages/admin/AdminDispatchesPage'));
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'));

// ─────────────────────────────────────────────────────────────────────────────
// 4. COMMON & STATUTORY PAGE IMPORTS
// ─────────────────────────────────────────────────────────────────────────────
const NotFoundPage = lazy(() => import('./pages/common/NotFoundPage'));
import ProtectedRoute from './components/common/ProtectedRoute';
import MobileContainer from './components/ui/MobileContainer';

/**
 * RouteLoadingFallback: Clean branded transition skeleton
 * Prevents FOUC or blank screens during on-demand chunk hydration.
 */
function RouteLoadingFallback() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '60vh',
        width: '100%',
        gap: '14px',
        padding: '32px 16px',
      }}
    >
      <div
        className="animate-spin"
        style={{
          width: '36px',
          height: '36px',
          borderRadius: '50%',
          border: '3px solid #E2E8F0',
          borderTopColor: '#0F172A',
        }}
      />
      <div style={{ textAlign: 'center' }}>
        <p style={{ margin: 0, fontSize: '13px', fontWeight: 600, color: '#0F172A', letterSpacing: '-0.01em' }}>
          RapidFix
        </p>
        <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#64748B' }}>
          Loading module...
        </p>
      </div>
    </div>
  );
}

/**
 * MobileLayout: PWA Mobile-First Viewport Frame
 * Centers mobile screens (max-width 480px) on desktop with ambient drop shadow,
 * and stretches fluidly to 100% on mobile devices.
 */
function MobileLayout({ children, maxWidth = '480px' }) {
  return (
    <MobileContainer maxWidth={maxWidth}>
      {children}
    </MobileContainer>
  );
}

/**
 * Root Application Component
 */
export default function App() {
  return (
    <BrowserRouter>
      {/* Global Authentication State Container */}
      <AuthProvider>
        <LocationProvider>
          <div style={styles.appWrapper}>
          {/* Global Sticky Navigation Bar with Logo, Role Switcher & Tax Invoice Pill */}
          <Navbar />

          {/* Global Offline Network Status Banner (Day 39) */}
          <OfflineBanner />

          {/* Primary Viewport Routing Area */}
          <main style={styles.mainContent}>
            <Suspense fallback={<RouteLoadingFallback />}>
              <Routes>
                {/* ─── Public Authentication Routes ───────────────────────────── */}
              <Route path="/" element={<LoginPage />} />
              <Route path="/login" element={<Navigate to="/" replace />} />
              <Route path="/admin/login" element={<AdminLoginPage />} />

              {/* ─── Customer Journey Routes (Strictly Customer / User Persona) ─ */}
              <Route
                path="/services"
                element={
                  <ProtectedRoute allowedRoles={['customer', 'user']}>
                    <MobileLayout>
                      <ServicesPage />
                    </MobileLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/book-mechanic"
                element={
                  <ProtectedRoute allowedRoles={['customer', 'user']}>
                    <MobileLayout>
                      <BookMechanicPage />
                    </MobileLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/request/confirm"
                element={
                  <ProtectedRoute allowedRoles={['customer', 'user']}>
                    <MobileLayout>
                      <ConfirmPage />
                    </MobileLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/request/radar"
                element={
                  <ProtectedRoute allowedRoles={['customer', 'user']}>
                    <MobileLayout>
                      <RadarPage />
                    </MobileLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/radar"
                element={<Navigate to="/request/radar" replace />}
              />
              <Route
                path="/tracking/:id"
                element={
                  <ProtectedRoute allowedRoles={['customer', 'user']}>
                    <MobileLayout>
                      <TrackingPage />
                    </MobileLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/request/:id/bill"
                element={
                  <ProtectedRoute allowedRoles={['customer', 'user']}>
                    <MobileLayout>
                      <BillPage />
                    </MobileLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/bill/:id"
                element={
                  <ProtectedRoute allowedRoles={['customer', 'user']}>
                    <MobileLayout>
                      <BillPage />
                    </MobileLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/history"
                element={
                  <ProtectedRoute allowedRoles={['customer', 'user']}>
                    <MobileLayout>
                      <HistoryPage />
                    </MobileLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/garage"
                element={
                  <ProtectedRoute allowedRoles={['customer', 'user']}>
                    <MobileLayout>
                      <HistoryPage />
                    </MobileLayout>
                  </ProtectedRoute>
                }
              />

              {/* ─── Mechanic Partner Routes (Strictly Mechanic Persona) ─────── */}
              <Route
                path="/mechanic/kyc"
                element={
                  <ProtectedRoute allowedRoles={['mechanic']}>
                    <MobileLayout>
                      <KYCPage />
                    </MobileLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/mechanic/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['mechanic']} requireApprovedMechanic>
                    <MobileLayout>
                      <DashboardPage />
                    </MobileLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/mechanic/alert"
                element={
                  <ProtectedRoute allowedRoles={['mechanic']} requireApprovedMechanic>
                    <MobileLayout>
                      <AlertPage />
                    </MobileLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/mechanic/alert/:id"
                element={
                  <ProtectedRoute allowedRoles={['mechanic']} requireApprovedMechanic>
                    <MobileLayout>
                      <AlertPage />
                    </MobileLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/mechanic/nav/:id"
                element={
                  <ProtectedRoute allowedRoles={['mechanic']} requireApprovedMechanic>
                    <MobileLayout>
                      <NavigationPage />
                    </MobileLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/mechanic/job/:id"
                element={
                  <ProtectedRoute allowedRoles={['mechanic']} requireApprovedMechanic>
                    <MobileLayout>
                      <ActiveRepairPage />
                    </MobileLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/mechanic/earnings"
                element={
                  <ProtectedRoute allowedRoles={['mechanic']} requireApprovedMechanic>
                    <MobileLayout>
                      <EarningsPage />
                    </MobileLayout>
                  </ProtectedRoute>
                }
              />

              {/* ─── Admin Governance Routes (Strictly Admin Persona) ─────────── */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminOverviewPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/kyc"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminKYCPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/dispatches"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDispatchesPage />
                  </ProtectedRoute>
                }
              />

              {/* ─── Historical Invoice Redirect ─────────────────────────────── */}
              <Route path="/invoice/:id" element={<Navigate to="/history" replace />} />

              {/* ─── Wildcard 404 Fallback ──────────────────────────────────── */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
          </main>

          {/* Global Zomato-Style Location Modal */}
          <LocationModal />

          {/* Global 1-Tap Emergency SOS Modal */}
          <EmergencySosModal />

          {/* Customer Mobile 4-Tab Bottom Navigation Bar */}
          <BottomNav />
        </div>
        </LocationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────────────────────────────────────
const styles = {
  appWrapper: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--bg-page)',
    fontFamily: 'var(--font-body)'
  },
  mainContent: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0,
    width: '100%',
  }
};
