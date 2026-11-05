import { useEffect, useState } from 'react';
// Refresh local clocks and the visible forecast hour while a screen stays open.
export function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(timer); }, []);
  return now;
}
