/**
 * ============================================================================
 * FILE: client/src/components/common/SecureImage.jsx
 * ============================================================================
 * 
 * SECURE IMAGE COMPONENT (DAY 52 - STAGE A)
 * 
 * Safely renders protected server images by requesting them with the user's
 * JWT bearer token, mounting via an object URL blob, and revoking on unmount.
 */

import React from 'react';
import { useAuthenticatedBlob } from '../../hooks/useAuthenticatedBlob';

export default function SecureImage({
  src,
  alt = 'Secure Media',
  style = {},
  className = '',
  fallback = null,
  ...props
}) {
  const { blobUrl, loading, error } = useAuthenticatedBlob(src);

  if (loading) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '60px',
          backgroundColor: '#F8FAFC',
          color: '#94A3B8',
          fontSize: '0.8rem',
          ...style,
        }}
      >
        Loading...
      </div>
    );
  }

  if (error || !blobUrl) {
    return (
      fallback || (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '60px',
            backgroundColor: '#F1F5F9',
            color: '#94A3B8',
            fontSize: '0.78rem',
            ...style,
          }}
        >
          Image unavailable
        </div>
      )
    );
  }

  return <img src={blobUrl} alt={alt} style={style} className={className} {...props} />;
}

