/**
 * ============================================================================
 * FILE: client/src/pages/admin/AdminDispatchesPage.jsx
 * ============================================================================
 *
 * UNIFIED OPERATIONS ARCHITECTURE:
 * Citywide dispatches are natively integrated into the Day 25 Admin Command Center
 * (/admin?tab=command) with real-time MongoDB Atlas queries, live telemetry,
 * incident drawer inspection, and zero static mockups.
 *
 * Any direct navigation to /admin/dispatches is transparently forwarded.
 * ============================================================================
 */

import React from 'react';
import { Navigate } from 'react-router-dom';

export default function AdminDispatchesPage() {
  return <Navigate to="/admin?tab=command" replace />;
}
