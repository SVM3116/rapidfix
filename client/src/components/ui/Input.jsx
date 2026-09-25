/**
 * ============================================================================
 * FILE: client/src/components/ui/Input.jsx
 * ============================================================================
 *
 * WHAT IS THIS COMPONENT?
 * This is the FORM & MOBILE TEXT INPUT component for RapidFix.
 * Capturing driver phone numbers, vehicle registration plates, breakdown addresses,
 * and 4-digit arrival PINs requires inputs that are frictionless and error-tolerant.
 *
 * DESIGN SYSTEM PRINCIPLES ENFORCED:
 * 1. Mobile Touch Ergonomics:
 *    - Height is fixed at 48px to satisfy the 44px+ mobile touch guideline,
 *      ensuring thumbs tap effortlessly even with road grime or rain.
 * 2. Visual Focus Indicator:
 *    - On focus, input gains a 1.5px solid Roadside Amber border ('--primary-500')
 *      surrounded by a 3px soft amber halo (`rgba(234, 88, 12, 0.12)`).
 *      This directs user attention without jarring visual jumps.
 * 3. Prefix & Lucide Icon Integration:
 *    - Supports leading Lucide icons (Phone, MapPin, Wrench, Lock) and fixed
 *      prefixes (e.g. Indian international country code "+91").
 * 4. Inline Error Feedback:
 *    - If `error` string is present, border shifts to crimson red ('--red-500')
 *      and renders high-contrast error text below the input field.
 * ============================================================================
 */

import React, { useState } from 'react';

/**
 * RapidFix Atomic Input Field
 *
 * @param {Object} props
 * @param {string} [props.label] - Field label rendered above input
 * @param {string} [props.error] - Validation error message (turns input red)
 * @param {string} [props.helperText] - Supplementary hint text below input
 * @param {React.ComponentType} [props.icon=null] - Optional Lucide icon component rendered inside input left edge
 * @param {string} [props.prefix=null] - Optional static prefix string (e.g. '+91')
 * @param {string} [props.type='text'] - HTML input type ('text', 'tel', 'number', 'password')
 * @param {string|number} props.value - Controlled input value
 * @param {Function} props.onChange - Value change handler
 * @param {string} [props.placeholder] - Placeholder hint
 * @param {boolean} [props.disabled=false] - Disables input interaction
 * @param {boolean} [props.required=false] - Appends red asterisk to label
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
  style = {},
  inputStyle = {},
  className = '',
  ...props
}) {
  // Track focus state locally to toggle amber glow halo
  const [isFocused, setIsFocused] = useState(false);

  // ───────────────────────────────────────────────────────────────────────────
  // 1. CONTAINER & LABEL STYLES
  // ───────────────────────────────────────────────────────────────────────────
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

  // ───────────────────────────────────────────────────────────────────────────
  // 2. INPUT WRAPPER WITH FOCUS & ERROR BORDERS
  // ───────────────────────────────────────────────────────────────────────────
  const inputWrapperStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    height: '48px', // 48px touch target standard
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

  // ───────────────────────────────────────────────────────────────────────────
  // 3. INNER HTML INPUT ELEMENT
  // ───────────────────────────────────────────────────────────────────────────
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
