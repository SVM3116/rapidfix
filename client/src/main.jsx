import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Monitor and measure Content Security Policy violations in browser runtime
if (typeof window !== 'undefined') {
  window.addEventListener('securitypolicyviolation', (e) => {
    console.warn(`[CSP-RO-VIOLATION] directive=${e.effectiveDirective} blockedURI=${e.blockedURI} disposition=${e.disposition}`);
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
