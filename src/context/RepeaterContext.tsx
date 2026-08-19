import React, { createContext, useContext } from 'react';
import { useAudioRepeater as useAudioRepeaterHook, type UseAudioRepeaterReturn } from '../hooks/useAudioRepeater';

export type RepeaterContextValue = UseAudioRepeaterReturn;

const RepeaterContext = createContext<RepeaterContextValue | null>(null);

export function RepeaterProvider({ children }: { children: React.ReactNode }) {
  const repeaterState = useAudioRepeaterHook();
  return <RepeaterContext.Provider value={repeaterState}>{children}</RepeaterContext.Provider>;
}

/** Access the repeater engine from any screen. Throws outside the provider. */
export function useRepeater(): RepeaterContextValue {
  const context = useContext(RepeaterContext);
  if (!context) {
    throw new Error('useRepeater must be used within a RepeaterProvider');
  }
  return context;
}


