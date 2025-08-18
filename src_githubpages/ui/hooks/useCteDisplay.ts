/**
 * CTE display state management hook
 * Manages current CTE name display for toolbar
 */

import { useState, useCallback } from 'react';

export interface UseCteDisplayReturn {
  currentCte: string | null;
  setCurrentCte: (cteName: string | null) => void;
  clearCte: () => void;
}

export const useCteDisplay = (): UseCteDisplayReturn => {
  const [currentCte, setCurrentCteState] = useState<string | null>(null);

  const setCurrentCte = useCallback((cteName: string | null) => {
    setCurrentCteState(cteName);
  }, []);

  const clearCte = useCallback(() => {
    setCurrentCteState(null);
  }, []);

  return {
    currentCte,
    setCurrentCte,
    clearCte
  };
};