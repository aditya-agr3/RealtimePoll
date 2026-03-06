import { useEffect, useMemo, useState } from "react";

export const usePollTimer = (endsAt?: string, syncedRemaining?: number): number => {
  const [remaining, setRemaining] = useState(syncedRemaining ?? 0);

  useEffect(() => {
    setRemaining(syncedRemaining ?? 0);
  }, [syncedRemaining]);

  const endTimestamp = useMemo(() => (endsAt ? new Date(endsAt).getTime() : 0), [endsAt]);

  useEffect(() => {
    if (!endTimestamp) return;
    const intervalId = window.setInterval(() => {
      const nextRemaining = Math.max(0, Math.ceil((endTimestamp - Date.now()) / 1000));
      setRemaining(nextRemaining);
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [endTimestamp]);

  return remaining;
};
