/**
 * ============================================================================
 * FILE: client/src/components/ui/Card.jsx
 * ============================================================================
 *
 * RapidFix Master Design System Card Component (Day 24 & Day 26 Standard).
 * Matches the clean Midnight Slate (#0F172A) & Slate (#E2E8F0) card containers
 * established in KYCPage (Day 24), HistoryPage (Day 26), and EarningsPage (Day 26).
 *
 * SPECIFICATIONS:
 * 1. Surface: Crisp White (#FFFFFF) resting over Canvas (#F8FAFC).
 * 2. Border: 1px hairline slate (#E2E8F0), defines boundaries cleanly.
 * 3. Radius: Standard 12px (or 16px for lg sections).
 * 4. Elevation: Soft ambient shadow (0 1px 3px rgba(15, 23, 42, 0.04)).
 * 5. Interactive Micro-interaction: When interactive or onClick is supplied,
 *    hover lifts card smoothly by 2px (translateY(-2px)) with elevated shadow.
 * ============================================================================
 */

import React, { useState } from 'react';

/**
 * RapidFix Atomic Card
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children - Card contents
 * @param {'default'|'selected'|'accent'|'flat'|'success'|'warning'} [props.variant='default'] - Card visual style
 * @param {'none'|'sm'|'md'|'lg'} [props.padding='md'] - Internal card padding (sm=12px, md=16px, lg=20px)
 * @param {boolean} [props.interactive=false] - Enables hover lift micro-interaction
 * @param {Function} [props.onClick] - Click handler (automatically makes card interactive)
 * @param {Object} [props.style={}] - Custom inline style overrides
 * @param {string} [props.className='']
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
  const [isHovered, setIsHovered] = useState(false);
  const isClickable = interactive || typeof onClick === 'function';

  // 1. Padding Resolution
  const getPadding = () => {
    switch (padding) {
      case 'none':
        return 0;
      case 'sm':
        return '0.75rem'; // 12px
      case 'lg':
        return '1.25rem'; // 20px (Day 26 Fleet/KPI standard)
      case 'md':
      default:
        return '1rem'; // 16px
    }
  };

  // 2. Variant Resolution
  const getVariantStyles = () => {
    switch (variant) {
      case 'selected':
        return {
          backgroundColor: '#F8FAFC',
          border: '1.5px solid #0F172A',
          boxShadow: '0 0 0 1px #0F172A, 0 2px 6px rgba(15, 23, 42, 0.06)',
        };
      case 'accent':
        return {
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          borderLeft: '4px solid #0F172A',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
        };
      case 'flat':
        return {
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          boxShadow: 'none',
        };
      case 'success':
        return {
          backgroundColor: '#F0FDF4',
          border: '1px solid #86EFAC',
          boxShadow: '0 1px 3px rgba(22, 163, 74, 0.04)',
        };
      case 'warning':
        return {
          backgroundColor: '#FFFBEB',
          border: '1px solid #FDE68A',
          boxShadow: '0 1px 3px rgba(217, 119, 6, 0.04)',
        };
      case 'default':
      default:
        return {
          backgroundColor: '#FFFFFF',
          border: '1px solid #E2E8F0',
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
        };
    }
  };

  const currentVariant = getVariantStyles();

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => isClickable && setIsHovered(true)}
      onMouseLeave={() => isClickable && setIsHovered(false)}
      style={{
        ...styles.card,
        padding: getPadding(),
        ...currentVariant,
        cursor: isClickable ? 'pointer' : 'default',
        transform: isClickable && isHovered ? 'translateY(-2px)' : 'none',
        boxShadow:
          isClickable && isHovered
            ? '0 6px 16px rgba(15, 23, 42, 0.08)'
            : currentVariant.boxShadow,
        borderColor:
          isClickable && isHovered && variant === 'default'
            ? '#CBD5E1'
            : currentVariant.border?.split(' ')[2] || '#E2E8F0',
        ...style,
      }}
      className={className}
      {...props}
    >
      {children}
    </div>
  );
}

const styles = {
  card: {
    borderRadius: '12px',
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
    transition: 'transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease',
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
  },
};
