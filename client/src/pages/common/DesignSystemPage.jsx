/**
 * ============================================================================
 * FILE: client/src/pages/common/DesignSystemPage.jsx
 * ============================================================================
 *
 * WHAT IS THIS FILE?
 * This is the INTERACTIVE DESIGN SYSTEM SHOWCASE & COMPONENT TEST GALLERY for RapidFix.
 * Created on Day 17 as the living style guide and visual testbed.
 *
 * WHY IS THIS CRITICAL?
 * In professional engineering teams (e.g. Swiggy, Uber, Airbnb, Stripe), developers
 * build an isolated Design System Gallery (like Storybook) before constructing full
 * screens. This ensures:
 * 1. Visual Consistency: Every button, badge, input, and card is visually inspected
 *    for uniform paddings, font weights, and border radiuses.
 * 2. Rapid Prototyping: Evaluators and developers can click interactive buttons,
 *    test async spinners, trigger input error states, and observe hover elevations
 *    without having to navigate through a 7-step booking checkout flow.
 * 3. Accessibility & Touch Compliance: Confirms 44px+ touch targets and high-contrast
 *    text readability against slate and lavender backgrounds under bright lighting.
 *
 * SECTIONS SHOWCASED HERE:
 * ┌───────────────────────┬────────────────────────────────────────────────┐
 * │ Section               │ Components & Interactive States                │
 * ├───────────────────────┼────────────────────────────────────────────────┤
 * │ 1. Action Buttons     │ Primary Amber, Secondary White, SOS Red,       │
 * │                       │ Success Emerald, Ghost, Full-width mobile CTA, │
 * │                       │ and interactive async spinner loader.          │
 * │ 2. Status Indicators  │ Aadhaar Verified, ETA countdown, SOS alert,    │
 * │                       │ and live telemetry concentric pulse dots.      │
 * │ 3. Form & Mobile Input│ +91 Indian prefix input, street address, and   │
 * │                       │ dynamic inline validation error state demo.    │
 * │ 4. Card Geometry      │ 16px radius, hairline border, interactive      │
 * │                       │ hover elevation, accent border, and flat card. │
 * └───────────────────────┴────────────────────────────────────────────────┘
 * ============================================================================
 */

import React, { useState } from 'react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import PulseDot from '../../components/ui/PulseDot';
import Input from '../../components/ui/Input';
import {
  Wrench,
  ShieldCheck,
  Clock,
  Phone,
  Radio,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Truck,
  BatteryCharging,
  Sparkles,
  ArrowRight
} from 'lucide-react';

export default function DesignSystemPage() {
  const [testInput, setTestInput] = useState('9876543210');
  const [isLoading, setIsLoading] = useState(false);

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Badge variant="primary" icon={Sparkles}>Day 17 Deliverable</Badge>
          <Badge variant="success" dot>Design System Live</Badge>
        </div>
        <h1 style={styles.title}>RapidFix Master Design System</h1>
        <p style={styles.subtitle}>
          Standardized tokens, typography (Plus Jakarta Sans + Inter), zero neon glows, and atomic components powered by Lucide icons.
        </p>
      </header>

      {/* Grid of Sections */}
      <div style={styles.grid}>

        {/* 1. BUTTONS */}
        <Card variant="default" style={styles.sectionCard}>
          <div style={styles.sectionHeader}>
            <h2 style={styles.sectionTitle}>1. Action Buttons (<span style={styles.codeText}>&lt;Button /&gt;</span>)</h2>
            <p style={styles.sectionDesc}>Touch-friendly 44px+ hit targets with Lucide icons & spinners</p>
          </div>

          <div style={styles.buttonRow}>
            <Button variant="primary" icon={Wrench}>Primary CTA (Amber)</Button>
            <Button variant="secondary" icon={Clock}>Secondary (White)</Button>
            <Button variant="success" icon={CheckCircle2}>Success (Emerald)</Button>
            <Button variant="danger" icon={AlertTriangle}>Emergency SOS</Button>
            <Button variant="outline" icon={Phone}>Outline Action</Button>
            <Button variant="ghost">Ghost Link</Button>
            <Button
              variant="primary"
              loading={isLoading}
              onClick={() => {
                setIsLoading(true);
                setTimeout(() => setIsLoading(false), 2000);
              }}
            >
              {isLoading ? 'Processing...' : 'Click for Spinner'}
            </Button>
          </div>

          <div style={{ marginTop: '16px' }}>
            <p style={styles.label}>Full Width Mobile CTA Preview:</p>
            <Button variant="primary" size="lg" fullWidth icon={ArrowRight} iconPosition="right">
              Request Emergency Assistance (₹450)
            </Button>
          </div>
        </Card>

        {/* 2. STATUS BADGES */}
        <Card variant="default" style={styles.sectionCard}>
          <div style={styles.sectionHeader}>
            <h2 style={styles.sectionTitle}>2. Status Indicators (<span style={styles.codeText}>&lt;Badge /&gt;</span>)</h2>
            <p style={styles.sectionDesc}>Standard pill badges for verification, ETA, and job state</p>
          </div>

          <div style={styles.badgeRow}>
            <Badge variant="success" icon={ShieldCheck} dot>Aadhaar Verified</Badge>
            <Badge variant="warning" icon={Clock}>Arriving in 12 min</Badge>
            <Badge variant="danger" icon={AlertTriangle}>SOS Breakdown</Badge>
            <Badge variant="info" icon={MapPin}>5km Coverage</Badge>
            <Badge variant="primary" icon={Truck}>Flatbed Towing</Badge>
            <Badge variant="neutral">Offline Mode</Badge>
          </div>

          <div style={{ marginTop: '20px' }}>
            <h3 style={styles.subTitle}>Live Telemetry Pulse Beacons (<span style={styles.codeText}>&lt;PulseDot /&gt;</span>):</h3>
            <div style={styles.pulseRow}>
              <div style={styles.pulseItem}>
                <PulseDot color="green" size="md" />
                <span style={styles.pulseLabel}>Mechanic Online (Available)</span>
              </div>
              <div style={styles.pulseItem}>
                <PulseDot color="amber" size="md" />
                <span style={styles.pulseLabel}>Active Repair Clock</span>
              </div>
              <div style={styles.pulseItem}>
                <PulseDot color="blue" size="md" />
                <span style={styles.pulseLabel}>5km Sonar Radar Pulse</span>
              </div>
              <div style={styles.pulseItem}>
                <PulseDot color="red" size="md" />
                <span style={styles.pulseLabel}>SOS Dispatch Active</span>
              </div>
            </div>
          </div>
        </Card>

        {/* 3. INPUT CONTROLS */}
        <Card variant="default" style={styles.sectionCard}>
          <div style={styles.sectionHeader}>
            <h2 style={styles.sectionTitle}>3. Form & Mobile Inputs (<span style={styles.codeText}>&lt;Input /&gt;</span>)</h2>
            <p style={styles.sectionDesc}>Mobile-optimized 48px height with amber focus rings</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <Input
              label="Mobile Number"
              prefix="+91"
              icon={Phone}
              value={testInput}
              onChange={(e) => setTestInput(e.target.value)}
              placeholder="Enter 10-digit mobile"
              helperText="We will send a 6-digit OTP for instant login."
            />

            <Input
              label="Breakdown Street Address"
              icon={MapPin}
              placeholder="e.g. NH 48, Near Expressway Exit 4"
            />

            <Input
              label="Vehicle Registration (Error State Demo)"
              icon={Wrench}
              value="KA-05"
              error="Incomplete vehicle number. Expected format: KA-05-AB-1234"
            />
          </div>
        </Card>

        {/* 4. CARDS & ELEVATIONS */}
        <Card variant="default" style={styles.sectionCard}>
          <div style={styles.sectionHeader}>
            <h2 style={styles.sectionTitle}>4. Card Geometry & Hover States (<span style={styles.codeText}>&lt;Card /&gt;</span>)</h2>
            <p style={styles.sectionDesc}>16px radius, 1px solid #E2E8F0 hairline border, soft ambient shadow</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
            <Card variant="default" interactive>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                <div style={styles.iconCircle}>
                  <Wrench size={18} color="var(--primary-500)" />
                </div>
                <h4 style={{ fontSize: '15px', margin: 0 }}>Interactive Card</h4>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--slate-500)' }}>Hover over me to see the subtle 2px lift and shadow enhancement.</p>
            </Card>

            <Card variant="accent">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                <div style={{ ...styles.iconCircle, backgroundColor: 'var(--blue-50)' }}>
                  <BatteryCharging size={18} color="var(--blue-500)" />
                </div>
                <h4 style={{ fontSize: '15px', margin: 0 }}>Accent Border</h4>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--slate-500)' }}>4px primary amber or blue accent border for urgent dispatches.</p>
            </Card>

            <Card variant="flat">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                <div style={{ ...styles.iconCircle, backgroundColor: 'var(--green-50)' }}>
                  <ShieldCheck size={18} color="var(--green-500)" />
                </div>
                <h4 style={{ fontSize: '15px', margin: 0 }}>Flat Card</h4>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--slate-500)' }}>Zero shadow, clean hairline border for embedded sub-panels.</p>
            </Card>
          </div>
        </Card>

      </div>
    </div>
  );
}

const styles = {
  container: {
    maxWidth: '1100px',
    margin: '0 auto',
    padding: '32px 20px 60px 20px',
    boxSizing: 'border-box'
  },
  header: {
    marginBottom: '32px',
    textAlign: 'left'
  },
  title: {
    fontSize: '32px',
    fontWeight: 800,
    marginTop: '12px',
    marginBottom: '8px',
    color: 'var(--slate-900)'
  },
  subtitle: {
    fontSize: '16px',
    color: 'var(--slate-500)',
    maxWidth: '700px'
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
    gap: '24px'
  },
  sectionCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    textAlign: 'left'
  },
  sectionHeader: {
    borderBottom: '1px solid var(--border-subtle)',
    paddingBottom: '12px'
  },
  sectionTitle: {
    fontSize: '18px',
    fontWeight: 700,
    color: 'var(--slate-900)',
    marginBottom: '4px'
  },
  sectionDesc: {
    fontSize: '13px',
    color: 'var(--slate-500)'
  },
  codeText: {
    fontFamily: 'monospace',
    color: 'var(--primary-600)',
    fontSize: '14px'
  },
  buttonRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '10px'
  },
  label: {
    fontSize: '13px',
    fontWeight: 600,
    color: 'var(--slate-600)',
    marginBottom: '8px'
  },
  badgeRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '10px'
  },
  subTitle: {
    fontSize: '14px',
    fontWeight: 600,
    color: 'var(--slate-800)',
    marginBottom: '10px'
  },
  pulseRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '12px'
  },
  pulseItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 12px',
    backgroundColor: 'var(--slate-50)',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--border-subtle)'
  },
  pulseLabel: {
    fontSize: '13px',
    fontWeight: 500,
    color: 'var(--slate-700)'
  },
  iconCircle: {
    width: '32px',
    height: '32px',
    borderRadius: 'var(--radius-md)',
    backgroundColor: 'var(--primary-50)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  }
};
