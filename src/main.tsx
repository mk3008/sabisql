// 最初期のログテスト - main.tsx読み込み時
console.log('=== MAIN.TSX LOADED ===', new Date().toISOString());
console.warn('MAIN.TSX WARNING TEST');
console.error('MAIN.TSX ERROR TEST');

import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './ui/components/App';
import './ui/styles/global.css';

// Remove loading indicator
const loadingElement = document.querySelector('.app-loading');
if (loadingElement) {
  loadingElement.remove();
  console.log('=== LOADING ELEMENT REMOVED ===');
}

// Create root and render app
console.log('=== CREATING REACT ROOT ===');
const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);

console.log('=== RENDERING APP ===');
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

console.log('=== REACT APP RENDERED ===');

// Enable hot module replacement in development
if (import.meta.hot) {
  import.meta.hot.accept('./ui/components/App', () => {
    // Re-render app on hot reload
    root.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );
  });
}

// Performance monitoring
if (typeof window !== 'undefined') {
  // Log app start performance
  window.addEventListener('load', () => {
    const perfData = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    console.log('App loaded in:', perfData.loadEventEnd - perfData.fetchStart, 'ms');
  });
}