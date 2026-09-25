import React from 'react';
import { Loader2 } from 'lucide-react';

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
  const getVariantStyles = () => {
    switch (variant) {
      case 'primary':
        return {
          backgroundColor: 'var(--primary-500)',
          color: '#FFFFFF',
          border: 'none',
          boxShadow: '0 2px 8px rgba(234, 88, 12, 0.25)'
        };
      case 'secondary':
        return {
          backgroundColor: 'var(--bg-card)',
          color: 'var(--slate-800)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-xs)'
        };
      case 'danger':
        return {
          backgroundColor: 'var(--red-500)',
          color: '#FFFFFF',
          border: 'none',
          boxShadow: '0 2px 8px rgba(220, 38, 38, 0.25)'
        };
      case 'ghost':
        return {
          backgroundColor: 'transparent',
          color: 'var(--slate-700)',
          border: 'none'
        };
      case 'outline':
        return {
          backgroundColor: 'transparent',
          color: 'var(--primary-500)',
          border: '1.5px solid var(--primary-500)'
        };
      case 'success':
        return {
          backgroundColor: 'var(--green-500)',
          color: '#FFFFFF',
          border: 'none',
          boxShadow: '0 2px 8px rgba(5, 150, 105, 0.25)'
        };
      default:
        return {};
    }
  };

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
          height: '44px',
          padding: '0 18px',
          fontSize: '14px',
          borderRadius: 'var(--radius-lg)'
        };
    }
  };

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
