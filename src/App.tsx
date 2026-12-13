import { useState, useEffect } from 'react'
import Login from './components/Login/Login'
import Dashboard from './components/Dashboard/Dashboard'
import SuperAdminPanel from './components/SuperAdminPanel/SuperAdminPanel'
import InstitutionAdminPanel from './components/InstitutionAdminPanel/InstitutionAdminPanel'
import DepartmentAdminPanel from './components/DepartmentAdminPanel/DepartmentAdminPanel'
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
      const parsed = JSON.parse(saved)
      setCurrentUser(mapUserDto(parsed) as User)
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
    if (currentUser.role === 'SuperAdmin') {
      return (
        <SuperAdminPanel
          currentUser={currentUser}
          onLogout={handleLogout}
        />
      )
    }

    if (currentUser.role === 'Admin') {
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
        <InstitutionAdminPanel
          currentUser={currentUser}
          onLogout={handleLogout}
          onGoToDashboard={() => setAdminInDashboard(true)}
        />
      )
    }

    if (currentUser.role === 'DepartmentAdmin') {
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
        <DepartmentAdminPanel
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
      {(currentUser.role === 'SuperAdmin' ||
        ((currentUser.role === 'Admin' || currentUser.role === 'DepartmentAdmin') && !adminInDashboard)) && (
        <NotificationCenter />
      )}
      <ChatWidget currentUser={currentUser} />
      <AppDialogHost />
    </>
  )
}

export default App
