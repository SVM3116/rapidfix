import React, { useState } from 'react';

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
          borderLeft: '4px solid var(--primary-500)',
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

  const cardStyle = {
    borderRadius: 'var(--radius-xl)',
    boxSizing: 'border-box',
    transition: 'transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease',
    cursor: interactive || onClick ? 'pointer' : 'default',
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
