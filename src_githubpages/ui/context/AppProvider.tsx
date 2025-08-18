/**
 * App Provider Component
 * Provides AppContext to child components
 */

import React, { useReducer, ReactNode } from 'react';
import { AppContext } from './AppContext';
import { appReducer, initialAppState } from './AppContext';

interface AppProviderProps {
  children: ReactNode;
}

export const AppProvider: React.FC<AppProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialAppState);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
};