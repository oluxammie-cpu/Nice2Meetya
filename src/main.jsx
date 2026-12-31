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

// Each visitor downloads only the page they opened
const RegApp = lazy(() => import('./reg/RegApp.jsx')), HostReg = lazy(() => import('./reg/HostReg.jsx')), HostApp = lazy(() => import('./host/HostApp.jsx'))
const MeApp = lazy(() => import('./me/MeApp.jsx')), JoinApp = lazy(() => import('./join/JoinApp.jsx'))
const RoomScreen = lazy(() => import('./screen/RoomScreen.jsx')), Fishbowl = lazy(() => import('./screen/Fishbowl.jsx'))

const path = window.location.pathname
const Root = path.startsWith('/ix') ? RegApp
           : path.startsWith('/join') ? JoinApp
           : path.startsWith('/fishbowl') ? Fishbowl
           : path.startsWith('/me/') ? MeApp
           : path.startsWith('/room/') ? RoomScreen
           : path.startsWith('/host/ix') ? HostReg
           : path.startsWith('/host') ? HostApp
           : App

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Suspense fallback={null}><Root /></Suspense>
  </React.StrictMode>
)
