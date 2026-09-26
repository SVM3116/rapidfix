/**
 * ============================================================================
 * FILE: client/src/components/ui/MobileContainer.jsx
 * ============================================================================
 *
 * WHAT IS THIS COMPONENT?
 * This is the RESPONSIVE MOBILE-FIRST VIEWPORT SHELL for RapidFix.
 *
 * WHY IS THIS CRITICAL FOR PWA & ROADSIDE REALITY?
 * ┌────────────────────────────────────────────────────────────────────────┐
 * │ 1. Reality on the Road:                                                │
 * │    Stranded drivers holding their phone beside a flat tire and         │
 * │    mechanics riding a service motorcycle will ONLY use smartphones.    │
 * │    They will never open a 27-inch desktop monitor roadside.            │
 * │ 2. Progressive Web App (PWA) Direct Translation:                       │
 * │    When installed to an iPhone or Android home screen, this container  │
 * │    stretches to 100% device width and full viewport height (100dvh).   │
 * │ 3. Desktop Developer & Evaluator Preview:                              │
 * │    When running on a laptop or desktop monitor, instead of stretching  │
 * │    a mobile layout across a wide screen (which looks absurd and broken),│
 * │    this container centers as a modern mobile device frame (max-width   │
 * │    440px, representing an iPhone 15 Pro or Samsung Galaxy S24) with   │
 * │    delicate hairline borders and ambient drop shadow.                  │
 * └────────────────────────────────────────────────────────────────────────┘
 * ============================================================================
 */

import React from 'react';

/**
 * MobileContainer Shell
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children - Page view content
 * @param {string} [props.maxWidth='440px'] - Maximum width constraint for desktop preview
 * @param {boolean} [props.asPhoneCard=true] - Whether to render as an elevated device card on desktop
 * @param {Object} [props.style={}] - Custom inline style overrides
 */
export default function MobileContainer({
  children,
  maxWidth = '440px',
  asPhoneCard = true,
  style = {},
  className = ''
}) {
  // ───────────────────────────────────────────────────────────────────────────
  // 1. OUTER DESKTOP BACKDROP STYLES
  // ───────────────────────────────────────────────────────────────────────────
  const outerWrapperStyle = {
    width: '100%',
    minHeight: 'calc(100vh - 65px)', // Deducts Navbar height
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'flex-start',
    padding: '16px 12px 32px 12px',
    backgroundColor: 'var(--bg-page)',
    boxSizing: 'border-box'
  };

  // ───────────────────────────────────────────────────────────────────────────
  // 2. INNER PHONE FRAME STYLES
  // ───────────────────────────────────────────────────────────────────────────
  const mobileFrameStyle = {
    width: '100%',
    maxWidth: maxWidth,
    backgroundColor: 'var(--bg-card)',
    borderRadius: asPhoneCard ? 'var(--radius-2xl)' : '0',
    border: asPhoneCard ? '1px solid var(--border-subtle)' : 'none',
    boxShadow: asPhoneCard ? 'var(--shadow-md)' : 'none',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    minHeight: '620px',
    boxSizing: 'border-box',
    ...style
  };

  return (
    <div style={outerWrapperStyle} className={`mobile-viewport-shell ${className}`}>
      <div style={mobileFrameStyle} className="mobile-device-card">
        {children}
      </div>
    </div>
  );
}
