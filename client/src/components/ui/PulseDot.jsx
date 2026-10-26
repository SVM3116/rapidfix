/**
 * ============================================================================
 * FILE: client/src/components/ui/PulseDot.jsx
 * ============================================================================
 *
 * WHAT IS THIS COMPONENT?
 * This is the LIVE ANIMATED STATUS BEACON component for RapidFix.
 * In live logistics platforms (Uber, Flightradar24, RapidFix), users need
 * continuous visual confirmation that an active real-time connection exists
 * without reading paragraphs of text.
 *
 * REAL-WORLD USE CASES:
 * ┌──────────────────────┬─────────┬──────────────────────────────────────┐
 * │ Screen & Feature     │ Color   │ What the User Learns                 │
 * ├──────────────────────┼─────────┼──────────────────────────────────────┤
 * │ Mechanic Shift Dash  │ Green   │ "My GPS is broadcasting live to jobs"│
 * │ Active Repair Timer  │ Amber   │ "Labor stopwatch is ticking"         │
 * │ 5km Sonar Radar Scan │ Blue    │ "Searching nearby mechanics in 5km"  │
 * │ 30s Dispatch Alert   │ Red     │ "Urgent roadside emergency broadcast"│
 * └──────────────────────┴─────────┴──────────────────────────────────────┘
 *
 * ANIMATION MECHANICS:
 * Consists of two concentric elements:
 * 1. Inner Solid Core Dot: Gives a crisp, stationary focal point.
 * 2. Outer Expanding Pulse Ring: Smoothly scales up and fades out via CSS
 *    keyframes (`pulseRadarRing`), mimicking sonar radar pulses.
 * ============================================================================
 */

import React from 'react';

/**
 * RapidFix PulseDot Component
 *
 * @param {Object} props
 * @param {'green'|'amber'|'orange'|'blue'|'red'} [props.color='green'] - Beacon color theme
 * @param {'sm'|'md'|'lg'} [props.size='md'] - Beacon scale (sm=8px dot, md=10px dot, lg=14px dot)
 * @param {boolean} [props.pulse=true] - Whether outer expanding ring is animated
 * @param {Object} [props.style={}] - Custom inline style overrides
 */
export default function PulseDot({
  color = 'green',
  size = 'md',
  pulse = true,
  style = {},
  className = ''
}) {
  // ───────────────────────────────────────────────────────────────────────────
  // 1. COLOR RESOLUTION
  // ───────────────────────────────────────────────────────────────────────────
  const getColorHex = () => {
    switch (color) {
      case 'navy':
      case 'primary':
        return '#0F172A'; // Midnight Slate Navy
      case 'amber':
      case 'orange':
        return '#D97706'; // Warning Amber
      case 'blue':
        return '#0284C7'; // GPS Radar Blue
      case 'red':
        return '#DC2626'; // SOS Danger Red
      case 'green':
      default:
        return '#16A34A'; // Verified Emerald Green
    }
  };

  // ───────────────────────────────────────────────────────────────────────────
  // 2. DIMENSION RESOLUTION (Inner Dot vs Outer Wave)
  // ───────────────────────────────────────────────────────────────────────────
  const getDimension = () => {
    switch (size) {
      case 'sm':
        return { dot: 8, ring: 16 };
      case 'lg':
        return { dot: 14, ring: 26 };
      case 'md':
      default:
        return { dot: 10, ring: 20 };
    }
  };

  const hex = getColorHex();
  const dim = getDimension();

  // ───────────────────────────────────────────────────────────────────────────
  // 3. COMPUTED STYLES
  // ───────────────────────────────────────────────────────────────────────────
  const containerStyle = {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: `${dim.ring}px`,
    height: `${dim.ring}px`,
    ...style
  };

  // Outer wave: scales from 0.6x to 1.4x and fades out
  const ringStyle = {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: '50%',
    backgroundColor: hex,
    opacity: 0.25,
    animation: pulse ? 'pulseRadarRing 1.8s cubic-bezier(0, 0.2, 0.8, 1) infinite' : 'none'
  };

  // Inner solid core
  const dotStyle = {
    position: 'relative',
    width: `${dim.dot}px`,
    height: `${dim.dot}px`,
    borderRadius: '50%',
    backgroundColor: hex,
    boxShadow: `0 0 6px ${hex}88`
  };

  return (
    <div style={containerStyle} className={className}>
      {pulse && <div style={ringStyle} />}
      <div style={dotStyle} />
    </div>
  );
}
