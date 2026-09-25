import React from 'react';

export default function Badge({
  children,
  variant = 'neutral',
  size = 'md',
  icon: Icon = null,
  dot = false,
  style = {},
  className = ''
}) {
  const getVariantStyles = () => {
    switch (variant) {
      case 'success':
        return {
          backgroundColor: 'var(--green-50)',
          color: 'var(--green-700)',
          border: '1px solid #A7F3D0',
          dotColor: 'var(--green-500)'
        };
      case 'warning':
        return {
          backgroundColor: 'var(--amber-50)',
          color: 'var(--amber-700)',
          border: '1px solid #FDE68A',
          dotColor: 'var(--amber-500)'
        };
      case 'danger':
        return {
          backgroundColor: 'var(--red-50)',
          color: 'var(--red-700)',
          border: '1px solid #FECACA',
          dotColor: 'var(--red-500)'
        };
      case 'info':
        return {
          backgroundColor: 'var(--blue-50)',
          color: 'var(--blue-700)',
          border: '1px solid #BFDBFE',
          dotColor: 'var(--blue-500)'
        };
      case 'primary':
        return {
          backgroundColor: 'var(--primary-50)',
          color: 'var(--primary-700)',
          border: '1px solid #FED7AA',
          dotColor: 'var(--primary-500)'
        };
      case 'neutral':
      default:
        return {
          backgroundColor: 'var(--slate-100)',
          color: 'var(--slate-700)',
          border: '1px solid var(--slate-200)',
          dotColor: 'var(--slate-400)'
        };
    }
  };

  const currentVariant = getVariantStyles();

  const badgeStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    borderRadius: 'var(--radius-full)',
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
