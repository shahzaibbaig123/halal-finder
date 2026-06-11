import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App.jsx'
import './i18n/index.js'
// Self-hosted fonts (no Google Fonts CDN — GDPR-relevant for our audience).
import '@fontsource-variable/inter'
import '@fontsource-variable/space-grotesk'
import 'leaflet/dist/leaflet.css'
import './styles.css'

// HashRouter so deep links work on any static host (GitHub Pages included)
// without server-side rewrite rules. Swap to BrowserRouter + a rewrite rule
// on Netlify/Vercel if you prefer clean URLs.
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </React.StrictMode>,
)
