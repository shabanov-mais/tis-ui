import { useState, useEffect } from 'react'
import { FaTrophy } from 'react-icons/fa'
import { tasksAPI, getRoleDisplayName } from '../../services/api'
import './PerformancePanel.css'

interface User {
  login: string
  password: string
  role: string
  fullName: string
  companyId?: string
  departmentId?: string
}

interface PerformancePanelProps {
  users: User[]
  currentUser: User
}

function PerformancePanel({ users, currentUser }: PerformancePanelProps) {
  const [allTasks, setAllTasks] = useState<any[]>([])

  useEffect(() => {
    tasksAPI.getAll().then(data => setAllTasks(data || [])).catch(() => setAllTasks([]))
  }, [currentUser.login])

  const getPerformanceStats = () => {
    const allUsers = users.some(u => u.login === currentUser.login)
      ? users
      : [...users, currentUser]

    return allUsers
      .filter(u => u.role !== 'SuperAdmin')
      .map(user => {
        const userTasks = allTasks.filter((t: any) =>
          t.assignees.some((s: any) => s.login === user.login) ||
          t.creatorLogin === user.login
        )
        const activeCount = userTasks.filter((t: any) => !t.isCompleted).length
        const completedCount = userTasks.filter((t: any) => t.isCompleted).length
        const totalCount = userTasks.length
        const completionRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0
        return { login: user.login, fullName: user.fullName, role: user.role, totalCount, activeCount, completedCount, completionRate }
      })
      .sort((a, b) => b.completionRate - a.completionRate)
  }

  const performanceData = getPerformanceStats()

  const getTrophyColor = (index: number) => {
    if (index === 0) return '#FFD700'
    if (index === 1) return '#C0C0C0'
    if (index === 2) return '#CD7F32'
    return null
  }

  return (
    <div>
      <div className="performans-list">
        {performanceData.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#8BB8B5', padding: '20px' }}>
            Hələ tapşırıq yoxdur
          </p>
        ) : (
          performanceData.map((p, index) => (
            <div key={p.login} className="performans-item">
              <div className="performans-item-left">
                <div className="performans-sira">
                  {getTrophyColor(index) ? (
                    <FaTrophy style={{ color: getTrophyColor(index)!, fontSize: 18 }} />
                  ) : (
                    <span style={{ color: '#8BB8B5', fontSize: 13 }}>#{index + 1}</span>
                  )}
                </div>
                <div className="performans-user-info">
                  <span className="performans-ad">{p.fullName}</span>
                  <span className="performans-rol">{getRoleDisplayName(p.role)}</span>
                </div>
              </div>

              <div className="performans-stats">
                <div className="performans-stat">
                  <span className="pstat-sayi">{p.totalCount}</span>
                  <span className="pstat-ad">Ümumi</span>
                </div>
                <div className="performans-stat">
                  <span className="pstat-sayi aktiv">{p.activeCount}</span>
                  <span className="pstat-ad">Aktiv</span>
                </div>
                <div className="performans-stat">
                  <span className="pstat-sayi tamamlandi">{p.completedCount}</span>
                  <span className="pstat-ad">Tamamlandı</span>
                </div>
                <div className="performans-faiz-wrapper">
                  <div className="performans-faiz-bar">
                    <div
                      className="performans-faiz-dolu"
                      style={{ width: `${p.completionRate}%` }}
                    />
                  </div>
                  <span className="performans-faiz-metn">{p.completionRate}%</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default PerformancePanel
