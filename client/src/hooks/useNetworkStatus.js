import { useState, useEffect } from 'react';

/**
 * useNetworkStatus Hook
 * 
 * Provides reactive browser connectivity detection using `navigator.onLine`
 * and native window 'online' / 'offline' event listeners.
 * 
 * Guarantees:
 * - Immediate initial state detection on mount.
 * - Single pair of event listeners with strict cleanup on unmount.
 * - Prevents redundant re-renders when state has not changed.
 * 
 * @returns {{ isOnline: boolean, isOffline: boolean }}
 */
export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(() => {
    return typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean'
      ? navigator.onLine
      : true;
  });

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Re-verify on mount in case network status changed during script evaluation
    if (typeof navigator !== 'undefined' && navigator.onLine !== isOnline) {
      setIsOnline(navigator.onLine);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [isOnline]);

  return {
    isOnline,
    isOffline: !isOnline,
  };
}

export default useNetworkStatus;

