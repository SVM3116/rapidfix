/**
 * ============================================================================
 * FILE: client/src/components/ui/CustomSelect.jsx
 * ============================================================================
 *
 * Professional RapidFix Design System Custom Select Dropdown.
 * Replaces native OS <select> tags with a theme-compliant, accessible,
 * Lucide icon-enabled custom dropdown.
 *
 * DESIGN SYSTEM PRINCIPLES:
 * 1. Strictly NO AI / Emoji icons — only crisp Lucide SVG vector components.
 * 2. RapidFix Theme: Midnight Slate (#0F172A) accents, Slate (#64748B) text,
 *    subtle borders (#CBD5E1), smooth hover states (#F1F5F9).
 * 3. Mobile touch-ergonomic trigger (min 44px height).
 * 4. Outside-click dismissal & keyboard support (Escape, Enter).
 * ============================================================================
 */

import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

/**
 * CustomSelect Component
 *
 * @param {Object} props
 * @param {string} [props.label] - Field label rendered above select
 * @param {string} props.name - Form field name
 * @param {string} props.value - Currently selected value
 * @param {Function} props.onChange - Handler called with synthetic event { target: { name, value } }
 * @param {Array<{value: string, label: string, icon?: React.ComponentType, description?: string}>} props.options
 * @param {string} [props.placeholder='Select an option'] - Placeholder when no value selected
 * @param {string} [props.error] - Inline error message (renders red border)
 * @param {string} [props.helperText] - Supplementary hint text below select
 * @param {boolean} [props.required=false] - Appends red asterisk to label
 * @param {boolean} [props.disabled=false] - Disables interaction
 * @param {string} [props.id] - Element ID
 * @param {Object} [props.style={}] - Outer container style override
 * @param {Object} [props.triggerStyle={}] - Trigger button style override
 */
export default function CustomSelect({
  label,
  name,
  value,
  onChange,
  options = [],
  placeholder = 'Select an option',
  error,
  helperText,
  required = false,
  disabled = false,
  id,
  style = {},
  triggerStyle = {},
  ...props
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  // Find currently selected option
  const selectedOption = options.find((opt) => String(opt.value) === String(value));

  // Close dropdown on outside click or escape key
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (optionValue) => {
    if (disabled) return;
    setIsOpen(false);

    if (typeof onChange === 'function') {
      onChange({
        target: {
          name,
          value: optionValue,
        },
      });
    }
  };

  const SelectedIcon = selectedOption?.icon;

  return (
    <div ref={containerRef} style={{ ...styles.container, ...style }}>
      {label && (
        <label htmlFor={id} style={styles.label}>
          <span>{label}</span>
          {required && <span style={styles.requiredAsterisk}> *</span>}
        </label>
      )}

      {/* Select Trigger Box */}
      <div style={styles.triggerWrapper}>
        <button
          type="button"
          id={id}
          disabled={disabled}
          onClick={() => !disabled && setIsOpen((prev) => !prev)}
          style={{
            ...styles.trigger,
            ...(isOpen ? styles.triggerOpen : {}),
            ...(error ? styles.triggerError : {}),
            ...(disabled ? styles.triggerDisabled : {}),
            ...triggerStyle,
          }}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          {...props}
        >
          <div style={styles.triggerContent}>
            {selectedOption ? (
              <div style={styles.selectedRow}>
                {SelectedIcon && (
                  <span style={styles.leadingIcon}>
                    <SelectedIcon size={17} color="#0F172A" />
                  </span>
                )}
                <span style={styles.selectedLabel}>{selectedOption.label}</span>
              </div>
            ) : (
              <span style={styles.placeholder}>{placeholder}</span>
            )}
          </div>

          <ChevronDown
            size={18}
            color={disabled ? '#94A3B8' : '#64748B'}
            style={{
              ...styles.chevron,
              transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            }}
          />
        </button>

        {/* Dropdown Menu */}
        {isOpen && (
          <ul
            role="listbox"
            style={styles.dropdown}
            tabIndex={-1}
          >
            {options.length === 0 ? (
              <li style={styles.emptyOption}>No options available</li>
            ) : (
              options.map((option) => {
                const isSelected = String(option.value) === String(value);
                const OptionIcon = option.icon;

                return (
                  <li
                    key={option.value}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(option.value)}
                    style={{
                      ...styles.option,
                      ...(isSelected ? styles.optionSelected : {}),
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.backgroundColor = '#F1F5F9';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }
                    }}
                  >
                    <div style={styles.optionRow}>
                      {OptionIcon && (
                        <span style={styles.optionIconWrap}>
                          <OptionIcon
                            size={16}
                            color={isSelected ? '#0F172A' : '#475569'}
                          />
                        </span>
                      )}
                      <div style={styles.optionTextWrap}>
                        <span
                          style={{
                            ...styles.optionLabel,
                            fontWeight: isSelected ? '700' : '500',
                            color: isSelected ? '#0F172A' : '#334155',
                          }}
                        >
                          {option.label}
                        </span>
                        {option.description && (
                          <span style={styles.optionDesc}>{option.description}</span>
                        )}
                      </div>
                    </div>

                    {isSelected && (
                      <Check size={16} color="#0F172A" style={styles.checkIcon} />
                    )}
                  </li>
                );
              })
            )}
          </ul>
        )}
      </div>

      {/* Helper text or Error */}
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
    position: 'relative',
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
  triggerWrapper: {
    position: 'relative',
    width: '100%',
  },
  trigger: {
    width: '100%',
    minHeight: '44px',
    padding: '0.65rem 0.85rem',
    backgroundColor: '#F8FAFC',
    border: '1px solid #CBD5E1',
    borderRadius: '6px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    cursor: 'pointer',
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
  },
  triggerOpen: {
    borderColor: '#0F172A',
    boxShadow: '0 0 0 3px rgba(15, 23, 42, 0.08)',
    backgroundColor: '#FFFFFF',
  },
  triggerError: {
    borderColor: '#DC2626',
    boxShadow: '0 0 0 3px rgba(220, 38, 38, 0.1)',
  },
  triggerDisabled: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
    cursor: 'not-allowed',
    opacity: 0.7,
  },
  triggerContent: {
    display: 'flex',
    alignItems: 'center',
    overflow: 'hidden',
    flex: 1,
    marginRight: '0.5rem',
  },
  selectedRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    overflow: 'hidden',
  },
  leadingIcon: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  selectedLabel: {
    fontSize: '0.875rem',
    fontWeight: '600',
    color: '#0F172A',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  placeholder: {
    fontSize: '0.875rem',
    color: '#94A3B8',
  },
  chevron: {
    flexShrink: 0,
    transition: 'transform 0.2s ease',
  },
  dropdown: {
    position: 'absolute',
    top: 'calc(100% + 4px)',
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    border: '1px solid #CBD5E1',
    borderRadius: '8px',
    boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.12), 0 8px 10px -6px rgba(15, 23, 42, 0.06)',
    maxHeight: '260px',
    overflowY: 'auto',
    zIndex: 99999,
    padding: '0.35rem',
    margin: 0,
    listStyle: 'none',
  },
  option: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0.65rem 0.75rem',
    borderRadius: '6px',
    cursor: 'pointer',
    transition: 'background-color 0.12s ease',
  },
  optionSelected: {
    backgroundColor: '#F1F5F9',
  },
  optionRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.6rem',
    flex: 1,
  },
  optionIconWrap: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  optionTextWrap: {
    display: 'flex',
    flexDirection: 'column',
    textAlign: 'left',
  },
  optionLabel: {
    fontSize: '0.875rem',
  },
  optionDesc: {
    fontSize: '0.75rem',
    color: '#64748B',
  },
  checkIcon: {
    flexShrink: 0,
    marginLeft: '0.5rem',
  },
  emptyOption: {
    padding: '0.75rem',
    fontSize: '0.85rem',
    color: '#94A3B8',
    textAlign: 'center',
  },
  errorText: {
    fontSize: '0.75rem',
    color: '#DC2626',
    fontWeight: '500',
    marginTop: '0.2rem',
  },
  helperText: {
    fontSize: '0.75rem',
    color: '#64748B',
    marginTop: '0.2rem',
  },
};
