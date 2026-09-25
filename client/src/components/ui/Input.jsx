import React, { useState } from 'react';

export default function Input({
  label,
  error,
  helperText,
  icon: Icon = null,
  prefix = null,
  type = 'text',
  value,
  onChange,
  placeholder,
  disabled = false,
  required = false,
  style = {},
  inputStyle = {},
  className = '',
  ...props
}) {
  const [isFocused, setIsFocused] = useState(false);

  const containerStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    width: '100%',
    textAlign: 'left',
    boxSizing: 'border-box',
    ...style
  };

  const labelStyle = {
    fontFamily: 'var(--font-heading)',
    fontSize: '13px',
    fontWeight: 600,
    color: error ? 'var(--red-600)' : 'var(--slate-700)',
    display: 'flex',
    alignItems: 'center',
    gap: '4px'
  };

  const inputWrapperStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    height: '48px',
    padding: '0 14px',
    backgroundColor: disabled ? 'var(--slate-100)' : 'var(--bg-card)',
    border: `1.5px solid ${
      error
        ? 'var(--red-500)'
        : isFocused
        ? 'var(--primary-500)'
        : 'var(--border-subtle)'
    }`,
    borderRadius: 'var(--radius-lg)',
    boxShadow: isFocused ? '0 0 0 3px rgba(234, 88, 12, 0.12)' : 'var(--shadow-xs)',
    transition: 'all 0.15s ease',
    boxSizing: 'border-box'
  };

  const fieldStyle = {
    flex: 1,
    height: '100%',
    border: 'none',
    outline: 'none',
    backgroundColor: 'transparent',
    fontFamily: 'var(--font-body)',
    fontSize: '15px',
    color: 'var(--slate-900)',
    boxSizing: 'border-box',
    ...inputStyle
  };

  const iconColor = error
    ? 'var(--red-500)'
    : isFocused
    ? 'var(--primary-500)'
    : 'var(--slate-400)';

  return (
    <div style={containerStyle} className={className}>
      {label && (
        <label style={labelStyle}>
          {label}
          {required && <span style={{ color: 'var(--red-500)' }}>*</span>}
        </label>
      )}

      <div style={inputWrapperStyle}>
        {Icon && <Icon size={18} color={iconColor} style={{ flexShrink: 0 }} />}
        {prefix && (
          <span
            style={{
              fontFamily: 'var(--font-heading)',
              fontWeight: 600,
              fontSize: '14px',
              color: 'var(--slate-600)',
              flexShrink: 0
            }}
          >
            {prefix}
          </span>
        )}
        <input
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          style={fieldStyle}
          {...props}
        />
      </div>

      {error ? (
        <span style={{ fontSize: '12px', color: 'var(--red-600)', fontWeight: 500 }}>
          {error}
        </span>
      ) : helperText ? (
        <span style={{ fontSize: '12px', color: 'var(--slate-500)' }}>
          {helperText}
        </span>
      ) : null}
    </div>
  );
}
