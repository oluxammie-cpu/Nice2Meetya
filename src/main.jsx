import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import RegApp from './reg/RegApp.jsx'
import HostReg from './reg/HostReg.jsx'
import HostHome from './host/HostHome.jsx'
import PeopleApp from './people/PeopleApp.jsx'
import EditionsApp from './editions/EditionsApp.jsx'
import { CalendarApp, AfterRoomApp, TopicsApp } from './year/YearApps.jsx'
import RoomScreen from './screen/RoomScreen.jsx'
import MeApp from './me/MeApp.jsx'
import CommitApp from './commit/CommitApp.jsx'
import ScreenView from './screen/ScreenView.jsx'
import Fishbowl from './screen/Fishbowl.jsx'
import './index.css'

const path = window.location.pathname
const Root = path.startsWith('/ix') ? RegApp
           : path.startsWith('/c/') ? CommitApp
           : path.startsWith('/screen') ? ScreenView
           : path.startsWith('/fishbowl') ? Fishbowl
           : path.startsWith('/me/') ? MeApp
           : path.startsWith('/room/') ? RoomScreen
           : path.startsWith('/host/editions') ? EditionsApp
           : path.startsWith('/host/people') ? PeopleApp
           : path.startsWith('/host/calendar') ? CalendarApp
           : path.startsWith('/host/afterroom') ? AfterRoomApp
           : path.startsWith('/host/topics') ? TopicsApp
           : path.startsWith('/host/ix') ? HostReg
           : path.startsWith('/host') ? HostHome
           : App

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
)
