import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './ui/components/App';
import './ui/styles/global.css';

// Remove loading indicator
const loadingElement = document.querySelector('.app-loading');
if (loadingElement) {
  loadingElement.remove();
}

// Create root and render app
const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);

root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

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
  // Performance monitoring in production can be added here if needed
  window.addEventListener('load', () => {
    // Performance monitoring can be added here
    // const perfData = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    // console.log('App loaded in:', perfData.loadEventEnd - perfData.fetchStart, 'ms');
  });
}