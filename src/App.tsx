import { useState, useEffect } from 'react'
import Login from './components/Login/Login'
import Dashboard from './components/Dashboard/Dashboard'
import ChatWidget from './components/shared/ChatWidget'
import AppDialogHost from './components/shared/AppDialogHost'
import type { User } from './services/dataService'
import { getToken, removeToken, authAPI, mapUserDto } from './services/api'
import { startRealtime, stopRealtime } from './services/realtime'

function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null)

 useEffect(() => {
  const token = getToken()
  if (!token) return
  // Fast render from cache, then verify with backend
  const saved = localStorage.getItem('currentUser')
  if (saved) {
    try {
      const parsed = JSON.parse(saved)
      setCurrentUser(mapUserDto(parsed) as User)
    } catch { /* ignore */ }
  }
  authAPI.me().then((data: any) => {
    const user = { ...mapUserDto(data), login: data.username || data.Username || '' } as User
    setCurrentUser(user)
    localStorage.setItem('currentUser', JSON.stringify(user))
  }).catch(() => {
    removeToken()
    localStorage.removeItem('currentUser')
    setCurrentUser(null)
  })
}, [])

  const handleLogin = (user: User) => {
    setCurrentUser(user)
  }

  // SignalR əlaqəsi yalnız login vəziyyətində açıqdır
  useEffect(() => {
    if (currentUser) {
      void startRealtime()
    } else {
      void stopRealtime()
    }
  }, [currentUser])

  const handleLogout = () => {
    void stopRealtime()
    removeToken()
    localStorage.removeItem('currentUser')
    setCurrentUser(null)
  }

  if (!currentUser) {
    return (
      <>
        <Login onLogin={handleLogin} />
        <AppDialogHost />
      </>
    )
  }

  return (
    <>
      <Dashboard currentUser={currentUser} onLogout={handleLogout} />
      <ChatWidget currentUser={currentUser} />
      <AppDialogHost />
    </>
  )
}

export default App
