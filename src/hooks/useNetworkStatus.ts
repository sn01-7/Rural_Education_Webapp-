import { useEffect } from 'react';
import { useNetworkStore } from '../store/networkStore';

export const useNetworkStatus = () => {
  const { isOnline, setOnline } = useNetworkStore();

  useEffect(() => {
    const updateOnlineStatus = () => setOnline(navigator.onLine);
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    // Initial status
    setOnline(navigator.onLine);
    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, [setOnline]);

  return isOnline;
};
