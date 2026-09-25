import React from 'react';

export default function PulseDot({
  color = 'green',
  size = 'md',
  pulse = true,
  style = {},
  className = ''
}) {
  const getColorHex = () => {
    switch (color) {
      case 'amber':
      case 'orange':
        return '#EA580C';
      case 'blue':
        return '#1D4ED8';
      case 'red':
        return '#DC2626';
      case 'green':
      default:
        return '#059669';
    }
  };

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

  const containerStyle = {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: `${dim.ring}px`,
    height: `${dim.ring}px`,
    ...style
  };

  const ringStyle = {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: '50%',
    backgroundColor: hex,
    opacity: 0.25,
    animation: pulse ? 'pulseRadarRing 1.8s cubic-bezier(0, 0.2, 0.8, 1) infinite' : 'none'
  };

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
