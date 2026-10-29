import React from 'react';
import { WifiOff } from 'lucide-react';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';

/**
 * ============================================================================
 * COMPONENT: OfflineBanner
 * ============================================================================
 * 
 * Displays an authoritative, accessible network status banner when the browser
 * is offline, communicating that the user is viewing the cached application shell.
 * 
 * Design Standards:
 * - Surface: Soft Amber / Warm Cream `var(--demo, #FEF3C7)`
 * - Border: 1px Hairline Slate Border `var(--border, #E2E8F0)`
 * - Foreground: Deep Amber Slate `var(--demo-foreground, #78350F)`
 * - Typography: Plus Jakarta Sans `var(--font-heading)`
 * - Wording: Strictly "You are offline — showing cached data"
 * - Accessibility: role="status", aria-live="polite"
 * - Mobile-first: 100% responsive down to 320px viewports without overflow
 * ============================================================================
 */
export default function OfflineBanner() {
  const { isOffline } = useNetworkStatus();

  if (!isOffline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      style={styles.bannerWrapper}
    >
      <div style={styles.bannerInner}>
        <div style={styles.iconWrapper}>
          <WifiOff size={16} strokeWidth={2.2} color="var(--demo-foreground, #78350F)" />
        </div>
        <p style={styles.bannerText}>
          You are offline — showing cached data
        </p>
      </div>
    </div>
  );
}

const styles = {
  bannerWrapper: {
    width: '100%',
    backgroundColor: 'var(--demo, #FEF3C7)',
    borderBottom: '1px solid var(--border, #E2E8F0)',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
    zIndex: 40,
    animation: 'fadeInDown 0.25s ease-out',
  },
  bannerInner: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '9px 16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    textAlign: 'center',
  },
  iconWrapper: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  bannerText: {
    margin: 0,
    fontFamily: 'var(--font-heading)',
    fontSize: '13px',
    fontWeight: 600,
    color: 'var(--demo-foreground, #78350F)',
    letterSpacing: '-0.01em',
    lineHeight: 1.4,
  },
};

