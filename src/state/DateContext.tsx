import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { useAuth } from '@/auth/AuthContext';
import { addDaysIso, deviceTimezone, todayIso } from '@/utils/date';

interface DateContextValue {
  /** The day every daily screen shows, YYYY-MM-DD in `timezone`. */
  date: string;
  today: string;
  timezone: string;
  isToday: boolean;
  setDate: (iso: string) => void;
  shift: (days: number) => void;
  goToToday: () => void;
}

const DateContext = createContext<DateContextValue | null>(null);

/**
 * One selected day shared across the Today, Food and Water tabs, so moving to
 * yesterday on one tab doesn't leave the others showing a different day.
 */
export function DateProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const timezone = user?.timezone ?? deviceTimezone();
  const [today, setToday] = useState(() => todayIso(timezone));
  const [date, setDateState] = useState(today);

  // Roll over at midnight (and when the timezone changes): keep following
  // "today" if the user was on today.
  useEffect(() => {
    const tick = () => {
      const next = todayIso(timezone);
      setToday((prev) => {
        if (prev !== next) setDateState((d) => (d === prev ? next : d));
        return next;
      });
    };
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, [timezone]);

  const setDate = useCallback(
    (iso: string) => setDateState(iso > today ? today : iso),
    [today],
  );
  const shift = useCallback((days: number) => setDate(addDaysIso(date, days)), [date, setDate]);
  const goToToday = useCallback(() => setDateState(today), [today]);

  const value = useMemo(
    () => ({ date, today, timezone, isToday: date === today, setDate, shift, goToToday }),
    [date, today, timezone, setDate, shift, goToToday],
  );

  return <DateContext.Provider value={value}>{children}</DateContext.Provider>;
}

export function useSelectedDate(): DateContextValue {
  const ctx = useContext(DateContext);
  if (!ctx) throw new Error('useSelectedDate must be used inside <DateProvider>');
  return ctx;
}
