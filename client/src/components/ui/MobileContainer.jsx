import React from 'react';

export default function MobileContainer({
  children,
  maxWidth = '440px',
  asPhoneCard = true,
  style = {},
  className = ''
}) {
  const outerWrapperStyle = {
    width: '100%',
    minHeight: 'calc(100vh - 65px)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'flex-start',
    padding: '16px 12px 32px 12px',
    backgroundColor: 'var(--bg-page)',
    boxSizing: 'border-box'
  };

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
      <div style={mobileFrameStyle}>
        {children}
      </div>
    </div>
  );
}
