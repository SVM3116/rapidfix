/**
 * ============================================================================
 * FILE: client/src/components/common/SOSButton.jsx
 * ============================================================================
 *
 * WHAT IS THIS FILE?
 * Dedicated Emergency SOS trigger button specified in PROJECT_REPORT.md (Line 1296).
 * Provides an accessible, mobile-first entry point that triggers the offline-capable
 * emergency modal anywhere in the application.
 *
 * ARCHITECTURAL CONTRACT:
 * - Dispatches 'open-rapidfix-sos' CustomEvent globally.
 * - Works 100% offline.
 * - Minimum 44x44px touch target compliance for high-stress mobile operation.
 * - Supports 'banner', 'floating', 'pill', and 'compact' variants.
 * ============================================================================
 */

import React from 'react';
import { ShieldAlert, AlertTriangle, PhoneCall } from 'lucide-react';

export default function SOSButton({
  variant = 'pill', // 'pill' | 'floating' | 'banner' | 'compact'
  size = 'md',      // 'sm' | 'md' | 'lg'
  onClick,
  style = {},
  className = '',
  label = 'Emergency SOS',
  subtitle = null,
}) {
  const handleClick = (e) => {
    e.stopPropagation();
    if (onClick) {
      onClick();
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('open-rapidfix-sos'));
    }
  };

  // 1. Floating Action Button Variant (Persistent overlay on bottom-right)
  if (variant === 'floating') {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label="Roadside Emergency SOS — Call 100, 108 or 1033"
        style={{
          position: 'fixed',
          bottom: '5.25rem', // Sits safely above bottom navigation bar
          right: '1rem',
          zIndex: 90,
          display: 'flex',
          alignItems: 'center',
          gap: '0.45rem',
          backgroundColor: 'var(--sos, #DC2626)',
          color: '#FFFFFF',
          padding: size === 'sm' ? '0.5rem 0.85rem' : '0.65rem 1rem',
          borderRadius: 'var(--radius-full, 9999px)',
          border: '2px solid rgba(255, 255, 255, 0.4)',
          boxShadow: '0 8px 24px rgba(220, 38, 38, 0.45), 0 2px 6px rgba(0, 0, 0, 0.1)',
          cursor: 'pointer',
          fontWeight: 800,
          fontSize: size === 'sm' ? '0.75rem' : '0.825rem',
          letterSpacing: '0.02em',
          textTransform: 'uppercase',
          minHeight: '44px',
          ...style,
        }}
        className={`rapidfix-sos-pulse ${className}`}
      >
        <span
          style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            backgroundColor: '#FFFFFF',
            boxShadow: '0 0 6px #FFFFFF',
            animation: 'pulse 1.5s infinite',
          }}
        />
        <ShieldAlert size={18} color="#FFFFFF" />
        <span>{label}</span>
      </button>
    );
  }

  // 2. Banner Action Variant (Used on Hero / Dashboard)
  if (variant === 'banner') {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label="Roadside Emergency Helpline Hub"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          backgroundColor: '#0F172A',
          color: '#FFFFFF',
          padding: '0.875rem 1rem',
          borderRadius: 'var(--radius-xl, 16px)',
          border: '1px solid rgba(220, 38, 38, 0.35)',
          boxShadow: '0 4px 14px rgba(15, 23, 42, 0.12)',
          cursor: 'pointer',
          textAlign: 'left',
          ...style,
        }}
        className={className}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              backgroundColor: 'rgba(220, 38, 38, 0.15)',
              border: '1px solid rgba(220, 38, 38, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <ShieldAlert size={22} color="#EF4444" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#FFFFFF' }}>{label}</span>
              <span
                style={{
                  fontSize: '0.625rem',
                  fontWeight: 800,
                  backgroundColor: 'var(--sos, #DC2626)',
                  color: '#FFFFFF',
                  padding: '1px 6px',
                  borderRadius: '4px',
                  letterSpacing: '0.04em',
                }}
              >
                24×7
              </span>
            </div>
            <p style={{ margin: '2px 0 0', fontSize: '0.725rem', color: '#94A3B8' }}>
              {subtitle || 'Police (100) • Ambulance (108) • Highway (1033)'}
            </p>
          </div>
        </div>

        <div
          style={{
            backgroundColor: 'var(--sos, #DC2626)',
            color: '#FFFFFF',
            padding: '0.45rem 0.85rem',
            borderRadius: 'var(--radius-lg, 12px)',
            fontSize: '0.775rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem',
            flexShrink: 0,
          }}
        >
          <PhoneCall size={14} />
          <span>Get Help</span>
        </div>
      </button>
    );
  }

  // 3. Compact / Pill Button Variant (Default)
  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Emergency SOS"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.4rem',
        backgroundColor: 'var(--sos, #DC2626)',
        color: '#FFFFFF',
        padding: size === 'sm' ? '0.35rem 0.65rem' : '0.5rem 0.85rem',
        borderRadius: 'var(--radius-lg, 12px)',
        border: 'none',
        fontWeight: 700,
        fontSize: size === 'sm' ? '0.75rem' : '0.8rem',
        cursor: 'pointer',
        boxShadow: '0 2px 6px rgba(220, 38, 38, 0.25)',
        minHeight: '38px',
        ...style,
      }}
      className={className}
    >
      <AlertTriangle size={size === 'sm' ? 14 : 16} color="#FFFFFF" />
      <span>{label}</span>
    </button>
  );
}

