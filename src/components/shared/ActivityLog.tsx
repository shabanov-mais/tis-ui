import { useState, useEffect } from 'react'
import { FaSignInAlt, FaPlus, FaCheck, FaEdit, FaTrash, FaBullhorn, FaUserPlus, FaUserMinus } from 'react-icons/fa'
import { logsAPI } from '../../services/api'
import type { ActivityLogType, LogItem } from './logHelper'
import './ActivityLog.css'

interface ActivityLogProps {
}

function ActivityLog({}: ActivityLogProps) {
  const [logs, setLogs] = useState<LogItem[]>([])
  const [filter, setFilter] = useState<string>('hamisi')

  useEffect(() => {
    logsAPI.getAll().then((data: any[]) => {
      setLogs((data || []).map((l: any) => ({
        id: (l.Id || l.id || '').toString(),
        type: (l.Type || l.type || 'login') as ActivityLogType,
        fullName: l.UserFullName || l.userFullName || '',
        login: l.UserLogin || l.userLogin || '',
        description: l.Description || l.description || '',
        createdAt: (l.CreatedAt || l.createdAt)
          ? new Date(l.CreatedAt || l.createdAt).toLocaleString('az-AZ')
          : '',
      })))
    }).catch(() => {})
  }, [])

  const getIcon = (type: LogItem['type']) => {
    switch (type) {
      case 'login':
        return <FaSignInAlt className="log-icon log-giris" />
      case 'task_created':
      case 'institution_created':
      case 'department_created':
      case 'note_created':
      case 'chat_message_sent':
        return <FaPlus className="log-icon log-yarat" />
      case 'task_completed':
        return <FaCheck className="log-icon log-tamamla" />
      case 'task_updated':
      case 'task_status_changed':
      case 'task_commented':
      case 'subtask_changed':
      case 'user_updated':
      case 'credentials_changed':
      case 'institution_updated':
      case 'department_updated':
      case 'chat_message_updated':
      case 'note_updated':
        return <FaEdit className="log-icon log-redakte" />
      case 'task_deleted':
      case 'announcement_deleted':
      case 'institution_deleted':
      case 'department_deleted':
      case 'chat_message_deleted':
      case 'note_deleted':
        return <FaTrash className="log-icon log-sil" />
      case 'announcement_sent':
        return <FaBullhorn className="log-icon log-elan" />
      case 'user_created':
        return <FaUserPlus className="log-icon log-yarat" />
      case 'user_deleted':
        return <FaUserMinus className="log-icon log-sil" />
      default:
        return <FaEdit className="log-icon log-redakte" />
    }
  }

  const getTypeLabel = (type: LogItem['type']) => {
    switch (type) {
      case 'login': return 'Giriş'
      case 'user_created': return 'İstifadəçi yaratdı'
      case 'credentials_changed': return 'Giriş məlumatını dəyişdi'
      case 'user_updated': return 'İstifadəçi redaktə etdi'
      case 'user_deleted': return 'İstifadəçi sildi'
      case 'task_completed': return 'Tapşırıq tamamladı'
      case 'task_status_changed': return 'Tapşırıq statusunu dəyişdi'
      case 'task_commented': return 'Tapşırığa şərh yazdı'
      case 'subtask_changed': return 'Alt tapşırıq dəyişdi'
      case 'task_created': return 'Tapşırıq yaratdı'
      case 'task_updated': return 'Tapşırıq redaktə etdi'
      case 'task_deleted': return 'Tapşırıq sildi'
      case 'announcement_sent': return 'Elan göndərdi'
      case 'announcement_deleted': return 'Elan sildi'
      case 'institution_created': return 'Müəssisə yaratdı'
      case 'institution_updated': return 'Müəssisə redaktə etdi'
      case 'institution_deleted': return 'Müəssisə sildi'
      case 'department_created': return 'Bölmə yaratdı'
      case 'department_updated': return 'Bölmə redaktə etdi'
      case 'department_deleted': return 'Bölmə sildi'
      case 'chat_message_sent': return 'Mesaj göndərdi'
      case 'chat_message_updated': return 'Mesaj redaktə etdi'
      case 'chat_message_deleted': return 'Mesaj sildi'
      case 'note_created': return 'Qeyd yaratdı'
      case 'note_updated': return 'Qeyd redaktə etdi'
      case 'note_deleted': return 'Qeyd sildi'
      default: return type
    }
  }

  const filteredLogs = filter === 'hamisi'
    ? logs
    : logs.filter(l => l.type === filter)

  return (
    <div >

      {/* FİLTR */}
      <div className="actlog-filter">
        {[
          { key: 'hamisi', label: 'Hamısı' },
          { key: 'login', label: 'Girişlər' },
          { key: 'task_created', label: 'Yaratma' },
          { key: 'task_completed', label: 'Tamamlama' },
          { key: 'task_updated', label: 'Redaktə' },
          { key: 'announcement_sent', label: 'Elanlar' },
          { key: 'user_created', label: 'İst. yaratma' },
          { key: 'user_deleted', label: 'İst. silmə' },
        ].map(f => (
          <button
            key={f.key}
            className={`actlog-filter-btn ${filter === f.key ? 'aktiv' : ''}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* LOG SİYAHISI */}
      <div className="actlog-list">
        {filteredLogs.length === 0 ? (
          <p className="actlog-bos">Hələ heç bir aktivlik qeyd edilməyib</p>
        ) : (
          filteredLogs.map(log => (
            <div key={log.id} className="actlog-item">
              <div className="actlog-icon-wrapper">
                {getIcon(log.type)}
              </div>
              <div className="actlog-info">
                <span className="actlog-ad">{log.fullName}</span>
                <span className="actlog-metn">{log.description}</span>
              </div>
              <div className="actlog-right">
                <span className="actlog-tip">{getTypeLabel(log.type)}</span>
                <span className="actlog-tarix">{log.createdAt}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default ActivityLog