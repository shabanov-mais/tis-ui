import { useState, useEffect } from 'react'
import Login from './components/Login/Login'
import Dashboard from './components/Dashboard/Dashboard'
import SuperAdminPanel from './components/SuperAdminPanel/SuperAdminPanel'
import MuessiseAdminPanel from './components/MuessiseAdminPanel/MuessiseAdminPanel'
import BolmeAdminPanel from './components/BolmeAdminPanel/BolmeAdminPanel'
import ChatWidget from './components/shared/ChatWidget'
import NotificationCenter from './components/shared/NotificationCenter'
import AppDialogHost from './components/shared/AppDialogHost'
import type { User } from './services/dataService'
import { getToken, removeToken, authAPI, mapUserDto } from './services/api'

function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [adminInDashboard, setAdminInDashboard] = useState(false)

 useEffect(() => {
  const token = getToken()
  if (!token) return
  // Fast render from cache, then verify with backend
  const saved = localStorage.getItem('currentUser')
  if (saved) {
    try {
      setCurrentUser(JSON.parse(saved))
      setAdminInDashboard(true)
    } catch { /* ignore */ }
  }
  authAPI.me().then((data: any) => {
    const user = { ...mapUserDto(data), login: data.username || data.Username || '' } as User
    setCurrentUser(user)
    setAdminInDashboard(true)
    localStorage.setItem('currentUser', JSON.stringify(user))
  }).catch(() => {
    removeToken()
    localStorage.removeItem('currentUser')
    setCurrentUser(null)
  })
}, [])

  const handleLogin = (user: User) => {
    setCurrentUser(user)
    setAdminInDashboard(true)
  }

  const handleLogout = () => {
    removeToken()
    localStorage.removeItem('currentUser')
    setCurrentUser(null)
    setAdminInDashboard(false)
  }

  if (!currentUser) {
    return (
      <>
        <Login onLogin={handleLogin} />
        <AppDialogHost />
      </>
    )
  }

  const renderPanel = () => {
    if (currentUser.rol === 'SuperAdmin') {
      return (
        <SuperAdminPanel
          currentUser={currentUser}
          onLogout={handleLogout}
        />
      )
    }

    if (currentUser.rol === 'Admin') {
      if (adminInDashboard) {
        return (
          <Dashboard
            currentUser={currentUser}
            onLogout={handleLogout}
            onGoToAdminPanel={() => setAdminInDashboard(false)}
          />
        )
      }
      return (
        <MuessiseAdminPanel
          currentUser={currentUser}
          onLogout={handleLogout}
          onGoToDashboard={() => setAdminInDashboard(true)}
        />
      )
    }

    if (currentUser.rol === 'BolmeAdmin') {
      if (adminInDashboard) {
        return (
          <Dashboard
            currentUser={currentUser}
            onLogout={handleLogout}
            onGoToAdminPanel={() => setAdminInDashboard(false)}
          />
        )
      }
      return (
        <BolmeAdminPanel
          currentUser={currentUser}
          onLogout={handleLogout}
          onGoToDashboard={() => setAdminInDashboard(true)}
        />
      )
    }

    return (
      <Dashboard
        currentUser={currentUser}
        onLogout={handleLogout}
        onGoToAdminPanel={() => {}}
      />
    )
  }

  return (
    <>
      {renderPanel()}
      {(currentUser.rol === 'SuperAdmin' ||
        ((currentUser.rol === 'Admin' || currentUser.rol === 'BolmeAdmin') && !adminInDashboard)) && (
        <NotificationCenter />
      )}
      <ChatWidget currentUser={currentUser} />
      <AppDialogHost />
    </>
  )
}

export default App
