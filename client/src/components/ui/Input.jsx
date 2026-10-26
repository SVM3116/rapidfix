/**
 * ============================================================================
 * FILE: client/src/components/ui/Input.jsx
 * ============================================================================
 *
 * RapidFix Master Design System Input Component (Day 24 & Day 26 Standard).
 * Matches the clean Midnight Slate Navy (#0F172A) & Slate (#CBD5E1) aesthetics
 * established in KYCPage (Day 24) and HistoryPage / EarningsPage (Day 26).
 *
 * SPECIFICATIONS:
 * 1. Background: Light Canvas (#F8FAFC), transitions to crisp White (#FFFFFF) on focus.
 * 2. Border: 1px solid #CBD5E1 hairline slate, transitions to Midnight Slate (#0F172A)
 *    with a 3px soft halo (`rgba(15, 23, 42, 0.08)`).
 * 3. Typography: Inter, 14px (0.875rem), high-contrast Midnight Slate (#0F172A).
 * 4. Label: Bold 12.8px (0.8rem), Slate (#334155), red asterisk for required.
 * 5. Touch Compliance: 44px minimum height.
 * 6. Error State: Crimson border (#DC2626) with soft focus ring and inline message.
 * ============================================================================
 */

import React, { useState } from 'react';

/**
 * RapidFix Input Field
 *
 * @param {Object} props
 * @param {string} [props.label] - Field label rendered above input
 * @param {string} [props.error] - Validation error message
 * @param {string} [props.helperText] - Supplementary hint text below input
 * @param {React.ComponentType} [props.icon=null] - Optional Lucide icon component
 * @param {string} [props.prefix=null] - Optional static prefix string (e.g. '+91')
 * @param {string} [props.type='text'] - HTML input type
 * @param {string|number} props.value - Controlled input value
 * @param {Function} props.onChange - Value change handler
 * @param {string} [props.placeholder] - Placeholder hint
 * @param {boolean} [props.disabled=false] - Disables interaction
 * @param {boolean} [props.required=false] - Appends red asterisk to label
 * @param {string} [props.id] - Element ID
 * @param {Object} [props.style={}] - Outer container style overrides
 * @param {Object} [props.inputStyle={}] - Inner input element style overrides
 */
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
  id,
  style = {},
  inputStyle = {},
  className = '',
  ...props
}) {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <div style={{ ...styles.container, ...style }} className={className}>
      {label && (
        <label htmlFor={id} style={styles.label}>
          <span>{label}</span>
          {required && <span style={styles.requiredAsterisk}> *</span>}
        </label>
      )}

      <div
        style={{
          ...styles.wrapper,
          ...(isFocused ? styles.wrapperFocused : {}),
          ...(error ? styles.wrapperError : {}),
          ...(disabled ? styles.wrapperDisabled : {}),
        }}
      >
        {Icon && (
          <span style={styles.leadingIcon}>
            <Icon
              size={17}
              color={error ? '#DC2626' : isFocused ? '#0F172A' : '#64748B'}
            />
          </span>
        )}

        {prefix && <span style={styles.prefix}>{prefix}</span>}

        <input
          id={id}
          type={type}
          value={value ?? ''}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          style={{ ...styles.input, ...inputStyle }}
          {...props}
        />
      </div>

      {error ? (
        <span style={styles.errorText}>{error}</span>
      ) : helperText ? (
        <span style={styles.helperText}>{helperText}</span>
      ) : null}
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
    width: '100%',
    textAlign: 'left',
    boxSizing: 'border-box',
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
  },
  label: {
    fontSize: '0.8rem',
    fontWeight: '700',
    color: '#334155',
  },
  requiredAsterisk: {
    color: '#DC2626',
    fontWeight: '700',
  },
  wrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    minHeight: '44px',
    padding: '0.65rem 0.85rem',
    backgroundColor: '#F8FAFC',
    border: '1px solid #CBD5E1',
    borderRadius: '8px',
    boxSizing: 'border-box',
    transition: 'border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease',
  },
  wrapperFocused: {
    borderColor: '#0F172A',
    boxShadow: '0 0 0 3px rgba(15, 23, 42, 0.08)',
    backgroundColor: '#FFFFFF',
  },
  wrapperError: {
    borderColor: '#DC2626',
    boxShadow: '0 0 0 3px rgba(220, 38, 38, 0.1)',
  },
  wrapperDisabled: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
    cursor: 'not-allowed',
    opacity: 0.7,
  },
  leadingIcon: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  prefix: {
    fontSize: '0.875rem',
    fontWeight: '600',
    color: '#475569',
    flexShrink: 0,
  },
  input: {
    flex: 1,
    width: '100%',
    border: 'none',
    outline: 'none',
    backgroundColor: 'transparent',
    fontFamily: 'inherit',
    fontSize: '0.875rem',
    color: '#0F172A',
    boxSizing: 'border-box',
    padding: 0,
  },
  errorText: {
    fontSize: '0.75rem',
    color: '#DC2626',
    fontWeight: '500',
    marginTop: '0.15rem',
  },
  helperText: {
    fontSize: '0.75rem',
    color: '#64748B',
    marginTop: '0.15rem',
  },
};
