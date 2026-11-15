/**
 * ============================================================================
 * FILE: client/src/hooks/useAuthenticatedBlob.js
 * ============================================================================
 * 
 * SECURE AUTHENTICATED BLOB RETRIEVAL HOOK (DAY 52 - STAGE A)
 * 
 * Fetches protected private media (/uploads/*) using Axios with Authorization header,
 * converts the binary response to an Object URL via URL.createObjectURL,
 * and automatically cleans up memory via URL.revokeObjectURL on unmount or URL change.
 */

import { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const SERVER_BASE = API_URL.replace(/\/api\/?$/, '');

export function useAuthenticatedBlob(fileUrl) {
  const [blobUrl, setBlobUrl] = useState(null);
  const [loading, setLoading] = useState(Boolean(fileUrl));
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!fileUrl) {
      setBlobUrl(null);
      setLoading(false);
      setError(null);
      return;
    }

    // Direct data URLs or blob URLs don't need network authentication
    if (fileUrl.startsWith('data:') || fileUrl.startsWith('blob:')) {
      setBlobUrl(fileUrl);
      setLoading(false);
      return;
    }

    let isMounted = true;
    let createdUrl = null;

    const fetchBlob = async () => {
      setLoading(true);
      setError(null);

      try {
        let normalizedPath = fileUrl;
        if (normalizedPath.startsWith('storage://')) {
          normalizedPath = `/uploads/${normalizedPath.replace(/^storage:\/\//, '')}`;
        }

        const fullUrl = normalizedPath.startsWith('http://') || normalizedPath.startsWith('https://')
          ? normalizedPath
          : `${SERVER_BASE}${normalizedPath.startsWith('/') ? '' : '/'}${normalizedPath}`;

        const token = localStorage.getItem('rapidfix_token');
        const headers = token ? { Authorization: `Bearer ${token}` } : {};

        const response = await axios.get(fullUrl, {
          responseType: 'blob',
          headers,
          timeout: 15000,
        });

        if (!isMounted) return;

        createdUrl = URL.createObjectURL(response.data);
        setBlobUrl(createdUrl);
      } catch (err) {
        if (!isMounted) return;
        console.error('[useAuthenticatedBlob] Failed to load secure media:', err);
        setError(err);
        setBlobUrl(null);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchBlob();

    return () => {
      isMounted = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [fileUrl]);

  return { blobUrl, loading, error };
}

export default useAuthenticatedBlob;

