/**
 * ============================================================================
 * FILE: client/src/components/ui/Button.jsx
 * ============================================================================
 *
 * WHAT IS THIS COMPONENT?
 * This is the CORE ATOMIC ACTION BUTTON component for RapidFix.
 * In a roadside emergency platform, buttons are the primary trigger for
 * high-stakes operations: booking a mechanic, accepting a 30s dispatch alert,
 * triggering an SOS beacon, or authorizing a UPI payment.
 *
 * DESIGN SYSTEM PRINCIPLES ENFORCED:
 * 1. Touch-Target Compliance (Apple HIG & Google Material):
 *    - All button sizes enforce a minimum touch target (44px height for 'md',
 *      52px height for 'lg') so drivers in distress on the highway with gloves
 *      or wet screens never miss-tap.
 * 2. Visual Hierarchy (Swiggy / Zomato Clean Aesthetics):
 *    - 'primary': High-contrast Roadside Amber (#EA580C) with subtle warm shadow.
 *    - 'secondary': Clean white card background with 1px slate hairline border.
 *    - 'danger': Urgent red (#DC2626) dedicated strictly to SOS emergency dispatches.
 *    - 'success': Emerald green (#059669) for verified payments & job approvals.
 *    - 'ghost': Borderless transparent text button for low-priority links.
 * 3. Asynchronous Safety:
 *    - When `loading={true}`, button disables user clicks, maintains fixed geometry
 *      to avoid layout shift, and swaps icons for an animated Lucide spinner.
 * ============================================================================
 */

import React from 'react';
import { Loader2 } from 'lucide-react';

/**
 * RapidFix Atomic Button
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children - Button label text
 * @param {'primary'|'secondary'|'danger'|'ghost'|'outline'|'success'} [props.variant='primary'] - Visual styling theme
 * @param {'sm'|'md'|'lg'} [props.size='md'] - Button size (sm=36px, md=44px, lg=52px)
 * @param {boolean} [props.fullWidth=false] - Whether button spans 100% of parent container (mobile CTAs)
 * @param {React.ComponentType} [props.icon=null] - Optional Lucide icon component
 * @param {'left'|'right'} [props.iconPosition='left'] - Placement of icon relative to text
 * @param {boolean} [props.loading=false] - If true, displays spinner and prevents duplicate clicks
 * @param {boolean} [props.disabled=false] - Disables button interaction
 * @param {Function} [props.onClick] - Click handler
 * @param {'button'|'submit'|'reset'} [props.type='button']
 * @param {Object} [props.style={}] - Custom inline style overrides
 */
export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  icon: Icon = null,
  iconPosition = 'left',
  loading = false,
  disabled = false,
  onClick,
  type = 'button',
  style = {},
  className = '',
  ...props
}) {
  // ───────────────────────────────────────────────────────────────────────────
  // 1. VARIANT COLOR & ELEVATION RESOLUTION
  // ───────────────────────────────────────────────────────────────────────────
  // 1. VARIANT COLOR RESOLUTION
  // ───────────────────────────────────────────────────────────────────────────
  const getVariantStyles = () => {
    switch (variant) {
      case 'primary':
        return {
          backgroundColor: 'var(--primary)',
          color: 'var(--primary-foreground)',
          border: 'none',
          boxShadow: 'var(--shadow-soft)'
        };
      case 'safety':
      case 'emergency':
        return {
          backgroundColor: 'var(--safety)',
          color: 'var(--safety-foreground)',
          border: 'none',
          boxShadow: '0 2px 8px rgba(15, 23, 42, 0.2)'
        };
      case 'secondary':
        return {
          backgroundColor: 'var(--card)',
          color: 'var(--foreground)',
          border: '1px solid var(--border)',
          boxShadow: 'var(--shadow-xs)'
        };
      case 'danger':
        return {
          backgroundColor: 'var(--destructive)',
          color: '#FFFFFF',
          border: 'none',
          boxShadow: '0 2px 8px rgba(220, 38, 38, 0.2)'
        };
      case 'ghost':
        return {
          backgroundColor: 'transparent',
          color: 'var(--foreground)',
          border: 'none'
        };
      case 'outline':
        return {
          backgroundColor: 'transparent',
          color: 'var(--foreground)',
          border: '1.5px solid var(--border)'
        };
      case 'success':
        return {
          backgroundColor: 'var(--success)',
          color: 'var(--success-foreground)',
          border: 'none',
          boxShadow: '0 2px 8px rgba(22, 163, 74, 0.25)'
        };
      default:
        return {};
    }
  };

  // ───────────────────────────────────────────────────────────────────────────
  // 2. DIMENSION & TAP-TARGET RESOLUTION
  // ───────────────────────────────────────────────────────────────────────────
  const getSizeStyles = () => {
    switch (size) {
      case 'sm':
        return {
          height: '36px',
          padding: '0 12px',
          fontSize: '13px',
          borderRadius: 'var(--radius-md)'
        };
      case 'lg':
        return {
          height: '52px',
          padding: '0 24px',
          fontSize: '16px',
          borderRadius: 'var(--radius-xl)'
        };
      case 'md':
      default:
        return {
          height: '44px', // 44px min tap target compliance
          padding: '0 18px',
          fontSize: '14px',
          borderRadius: 'var(--radius-lg)'
        };
    }
  };

  // ───────────────────────────────────────────────────────────────────────────
  // 3. COMBINED COMPUTED STYLES
  // ───────────────────────────────────────────────────────────────────────────
  const buttonStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    fontFamily: 'var(--font-heading)',
    fontWeight: 600,
    cursor: disabled || loading ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.6 : 1,
    width: fullWidth ? '100%' : 'auto',
    transition: 'all 0.15s ease-in-out',
    userSelect: 'none',
    boxSizing: 'border-box',
    ...getVariantStyles(),
    ...getSizeStyles(),
    ...style
  };

  return (
    <button
      type={type}
      style={buttonStyle}
      disabled={disabled || loading}
      onClick={disabled || loading ? undefined : onClick}
      className={className}
      {...props}
    >
      {loading ? (
        // Animated Lucide Spinner for async operations
        <Loader2 size={size === 'sm' ? 16 : 20} className="animate-spin" />
      ) : (
        <>
          {Icon && iconPosition === 'left' && <Icon size={size === 'sm' ? 16 : 18} />}
          {children}
          {Icon && iconPosition === 'right' && <Icon size={size === 'sm' ? 16 : 18} />}
        </>
      )}
    </button>
  );
}
