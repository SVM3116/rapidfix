/**
 * ============================================================================
 * FILE: client/src/components/ui/Card.jsx
 * ============================================================================
 *
 * WHAT IS THIS COMPONENT?
 * This is the STRUCTURAL FOUNDATION CARD component for RapidFix.
 * In our Stitch UX design, cards form the visual bedrock of the entire UI:
 * service breakdown picker cards, mechanic active job cards, bill breakdowns,
 * and KYC document inspector panels.
 *
 * DESIGN SYSTEM PRINCIPLES ENFORCED:
 * 1. The Swiggy / Uber Clean White Aesthetic:
 *    - Pure white surface (#FFFFFF) resting over a subtle slate/lavender page
 *      background (#FAF8FF / #F8FAFC) creates an immediate sense of clarity
 *      and high contrast under direct sunlight outdoors.
 * 2. 16px Border Radius ('--radius-xl'):
 *    - Standardized 16px curved corners provide a modern, friendly consumer-app
 *      feel without appearing childish or exaggerated.
 * 3. 1px Hairline Slate Border ('--border-subtle: #E2E8F0'):
 *    - Delicate 1px border defines card boundaries sharply on both OLED mobile
 *      screens and LCD laptop monitors.
 * 4. Ambient Elevation Shadows (Zero Harsh Neon Glows):
 *    - Soft, multi-layered natural shadows simulate physical depth without
 *      cheap fluorescent glowing effects.
 * 5. Interactive Micro-Interactions:
 *    - When `interactive={true}` or `onClick` is supplied, hovering lifts the
 *      card smoothly by 2px (`translateY(-2px)`) and elevates the drop-shadow,
 *      providing clear tactile feedback.
 * ============================================================================
 */

import React, { useState } from 'react';

/**
 * RapidFix Atomic Card
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children - Card contents
 * @param {'default'|'flat'|'accent'|'elevated'} [props.variant='default'] - Card elevation style
 * @param {'none'|'sm'|'md'|'lg'} [props.padding='md'] - Internal card padding
 * @param {boolean} [props.interactive=false] - Enables hover lift micro-interaction (useful for selectable cards)
 * @param {Function} [props.onClick] - Optional click handler (automatically marks card as interactive)
 * @param {Object} [props.style={}] - Custom inline style overrides
 */
export default function Card({
  children,
  variant = 'default',
  padding = 'md',
  interactive = false,
  onClick,
  style = {},
  className = '',
  ...props
}) {
  // Track hover state locally for smooth CSS transitions
  const [isHovered, setIsHovered] = useState(false);

  // ───────────────────────────────────────────────────────────────────────────
  // 1. PADDING RESOLUTION
  // ───────────────────────────────────────────────────────────────────────────
  const getPaddingStyles = () => {
    switch (padding) {
      case 'none':
        return { padding: '0' };
      case 'sm':
        return { padding: '12px' };
      case 'lg':
        return { padding: '24px' };
      case 'md':
      default:
        return { padding: '16px' };
    }
  };

  // ───────────────────────────────────────────────────────────────────────────
  // 2. VARIANT & ELEVATION RESOLUTION
  // ───────────────────────────────────────────────────────────────────────────
  const getVariantStyles = () => {
    switch (variant) {
      case 'flat':
        return {
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'none'
        };
      case 'accent':
        return {
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-subtle)',
          borderLeft: '4px solid var(--primary-500)', // Priority dispatch accent
          boxShadow: 'var(--shadow-sm)'
        };
      case 'elevated':
        return {
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-lg)'
        };
      case 'default':
      default:
        return {
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-md)'
        };
    }
  };

  // ───────────────────────────────────────────────────────────────────────────
  // 3. COMBINED COMPUTED STYLES WITH HOVER DYNAMICS
  // ───────────────────────────────────────────────────────────────────────────
  const cardStyle = {
    borderRadius: 'var(--radius-xl)', // 16px Stitch card standard
    boxSizing: 'border-box',
    transition: 'transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease',
    cursor: interactive || onClick ? 'pointer' : 'default',
    // 2px tactile lift on hover
    transform: (interactive || onClick) && isHovered ? 'translateY(-2px)' : 'none',
    boxShadow:
      (interactive || onClick) && isHovered
        ? 'var(--shadow-lg)'
        : getVariantStyles().boxShadow,
    borderColor:
      (interactive || onClick) && isHovered
        ? 'var(--primary-300)'
        : 'var(--border-subtle)',
    ...getVariantStyles(),
    ...getPaddingStyles(),
    ...style
  };

  return (
    <div
      style={cardStyle}
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={className}
      {...props}
    >
      {children}
    </div>
  );
}
