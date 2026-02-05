import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';

const startApp = () => {
  const container = document.getElementById('root');
  if (container) {
    const root = createRoot(container);
    root.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );
    console.log("🚀 ICM Magazijn Shop is operationeel.");
  }
};

// Start de applicatie zodra Babel klaar is
if (document.readyState === 'complete') {
  startApp();
} else {
  window.addEventListener('load', startApp);
}
