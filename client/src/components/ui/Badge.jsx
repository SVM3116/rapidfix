/**
 * ============================================================================
 * FILE: client/src/components/ui/Badge.jsx
 * ============================================================================
 *
 * WHAT IS THIS COMPONENT?
 * This is the STATUS PILL & VERIFICATION BADGE component for RapidFix.
 * In an on-demand roadside network, trust and instant status comprehension
 * are critical: drivers need to know if a mechanic is government-verified,
 * mechanics need to know if an alert is high-priority SOS, and dispatchers
 * need to see live job phases at a glance.
 *
 * DESIGN SYSTEM PRINCIPLES ENFORCED:
 * 1. Strict Iconography Mandate (Lucide Icons ONLY):
 *    - Uses crisp 14px Lucide icons (ShieldCheck, Clock, MapPin, Truck).
 *    - Strictly NO arbitrary AI-generated SVGs or inconsistent vector strokes.
 * 2. Semantic Color Matching:
 *    - 'success': Emerald green (#059669) for Aadhaar Verified, DL Approved.
 *    - 'warning': Amber (#D97706) for ETA countdowns and Pending KYC.
 *    - 'danger': Red (#DC2626) for Emergency SOS and Cancelled jobs.
 *    - 'info': Blue (#1D4ED8) for GPS Distance and Vehicle Category.
 *    - 'neutral': Slate (#64748B) for Offline status and General metadata.
 * 3. Compact Pill Geometry:
 *    - Border radius 9999px ('--radius-full') creates an unmistakable pill shape.
 * ============================================================================
 */

import React from 'react';

/**
 * RapidFix Atomic Status Badge
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children - Badge label text
 * @param {'success'|'warning'|'danger'|'info'|'primary'|'neutral'} [props.variant='neutral'] - Semantic color theme
 * @param {'sm'|'md'} [props.size='md'] - Badge scale (sm=11px font, md=12px font)
 * @param {React.ComponentType} [props.icon=null] - Optional Lucide icon component rendered beside text
 * @param {boolean} [props.dot=false] - Optional colored circular status dot indicator
 * @param {Object} [props.style={}] - Custom inline style overrides
 */
export default function Badge({
  children,
  variant = 'neutral',
  size = 'md',
  icon: Icon = null,
  dot = false,
  style = {},
  className = ''
}) {
  // ───────────────────────────────────────────────────────────────────────────
  // 1. SEMANTIC COLOR TOKENS
  // ───────────────────────────────────────────────────────────────────────────
  const getVariantStyles = () => {
    switch (variant) {
      case 'success':
        return {
          backgroundColor: 'var(--success-soft)',
          color: 'var(--success)',
          border: '1px solid #BBF7D0',
          dotColor: 'var(--success)'
        };
      case 'warning':
        return {
          backgroundColor: '#FEF3C7',
          color: '#92400E',
          border: '1px solid #FDE68A',
          dotColor: '#D97706'
        };
      case 'safety':
        return {
          backgroundColor: 'var(--safety-soft)',
          color: 'var(--safety-strong)',
          border: '1px solid #BAE6FD',
          dotColor: 'var(--safety)'
        };
      case 'danger':
        return {
          backgroundColor: 'rgba(220, 38, 38, 0.08)',
          color: 'var(--destructive)',
          border: '1px solid rgba(220, 38, 38, 0.2)',
          dotColor: 'var(--destructive)'
        };
      case 'info':
      case 'primary':
        return {
          backgroundColor: 'var(--primary-soft)',
          color: 'var(--primary)',
          border: '1px solid #DBEAFE',
          dotColor: 'var(--primary)'
        };
      case 'neutral':
      default:
        return {
          backgroundColor: 'var(--muted)',
          color: 'var(--muted-foreground)',
          border: '1px solid var(--border)',
          dotColor: 'var(--muted-foreground)'
        };
    }
  };

  const currentVariant = getVariantStyles();

  // ───────────────────────────────────────────────────────────────────────────
  // 2. PILL CONTAINER STYLES
  // ───────────────────────────────────────────────────────────────────────────
  const badgeStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    borderRadius: 'var(--radius-full)', // Rounded pill shape
    fontFamily: 'var(--font-heading)',
    fontWeight: 600,
    fontSize: size === 'sm' ? '11px' : '12px',
    padding: size === 'sm' ? '2px 8px' : '4px 10px',
    lineHeight: 1.2,
    backgroundColor: currentVariant.backgroundColor,
    color: currentVariant.color,
    border: currentVariant.border,
    boxSizing: 'border-box',
    ...style
  };

  // ───────────────────────────────────────────────────────────────────────────
  // 3. OPTIONAL CIRCULAR STATUS DOT
  // ───────────────────────────────────────────────────────────────────────────
  const dotStyle = {
    width: size === 'sm' ? '6px' : '7px',
    height: size === 'sm' ? '6px' : '7px',
    borderRadius: '50%',
    backgroundColor: currentVariant.dotColor,
    display: 'inline-block'
  };

  return (
    <span style={badgeStyle} className={className}>
      {dot && <span style={dotStyle} />}
      {Icon && <Icon size={size === 'sm' ? 12 : 14} />}
      {children}
    </span>
  );
}
