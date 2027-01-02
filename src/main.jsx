import React, { lazy, Suspense } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import '@fontsource/bebas-neue/400.css'
import '@fontsource/cormorant-garamond/400.css'
import '@fontsource/cormorant-garamond/400-italic.css'
import '@fontsource/cormorant-garamond/600.css'
import '@fontsource/cormorant-garamond/600-italic.css'
import '@fontsource/dm-sans/400.css'
import '@fontsource/dm-sans/500.css'
import './index.css'
import { REHEARSAL } from './lib/backend.js'

// Each visitor downloads only the page they opened
const RegApp = lazy(() => import('./reg/RegApp.jsx')), HostReg = lazy(() => import('./reg/HostReg.jsx')), HostApp = lazy(() => import('./host/HostApp.jsx')), Rehearsal = lazy(() => import('./host/Rehearsal.jsx'))
const CrewApp = lazy(() => import('./crew/CrewApp.jsx'))
const MeApp = lazy(() => import('./me/MeApp.jsx')), JoinApp = lazy(() => import('./join/JoinApp.jsx'))
const RoomScreen = lazy(() => import('./screen/RoomScreen.jsx')), Fishbowl = lazy(() => import('./screen/Fishbowl.jsx'))

const path = window.location.pathname
const Root = path.startsWith('/ix') ? RegApp
           : path.startsWith('/join') ? JoinApp
           : path.startsWith('/fishbowl') ? Fishbowl
           : path.startsWith('/me/') ? MeApp
           : path.startsWith('/crew/') ? CrewApp
           : path.startsWith('/room/') ? RoomScreen
           : path.startsWith('/host/ix') ? HostReg
           : path.startsWith('/practice') ? Rehearsal
           : path.startsWith('/host') ? HostApp
           : App

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {REHEARSAL && !path.startsWith('/practice') && <p style={{ background: '#f2ead6', color: '#1a1710', textAlign: 'center', fontSize: 15, padding: '8px 16px', ...(path.startsWith('/room') ? { position: 'fixed', top: '4vh', left: '50%', transform: 'translateX(-50%)', borderRadius: 24, padding: '8px 22px' } : {}) }}>Practice</p>}
    <Suspense fallback={null}><Root /></Suspense>
  </React.StrictMode>
)
