import { useState } from 'react'
import { FaTimes, FaCheckCircle, FaSearch } from 'react-icons/fa'
import type { NewTask } from '../TaskModal/TaskModal'
import './CompletedModal.css'

interface User {
  login: string
  password: string
  role: string
  fullName: string
}

interface CompletedModalProps {
  isOpen: boolean
  onClose: () => void
  completedTasks: NewTask[]
  currentUser: User
  onTaskClick: (task: NewTask) => void
}

function CompletedModal({ isOpen, onClose, completedTasks, currentUser, onTaskClick }: CompletedModalProps) {
  const [titleSearch, setTitleSearch] = useState('')
  const [noteSearch, setNoteSearch] = useState('')

  if (!isOpen) return null

  const getLabel = (task: NewTask): string => {
    const assignedToMe = task.assignees.some(s => s.login === currentUser.login)
    const createdByMe = task.creatorLogin === currentUser.login
    if (assignedToMe && createdByMe) return 'Özünə qoymusan'
    if (assignedToMe) return 'Sənə qoyulub'
    return 'Sən qoymusan'
  }

  const getLabelClass = (task: NewTask): string => {
    const assignedToMe = task.assignees.some(s => s.login === currentUser.login)
    const createdByMe = task.creatorLogin === currentUser.login
    if (assignedToMe && createdByMe) return 'etiket-ozune'
    if (assignedToMe) return 'etiket-sene'
    return 'etiket-sen'
  }

  // Filtrləmə - ad və qeydə görə
  const filteredTasks = completedTasks.filter(task => {
    const titleMatches = task.title.toLowerCase().includes(titleSearch.toLowerCase())
    const noteMatches = task.note.toLowerCase().includes(noteSearch.toLowerCase())
    return titleMatches && noteMatches
  })

  return (
    <div className="completed-overlay" onClick={onClose}>
      <div className="completed-box" onClick={e => e.stopPropagation()}>

        {/* BAŞLIQ */}
        <div className="completed-header">
          <div className="completed-header-left">
            <FaCheckCircle className="completed-header-icon" />
            <h3>Tamamlanmış tapşırıqlar</h3>
            <span className="completed-sayi">{completedTasks.length}</span>
          </div>
          <button className="completed-close" onClick={onClose}>
            <FaTimes />
          </button>
        </div>

        {/* AXTARIŞ */}
        <div className="completed-axtaris">
          <div className="axtaris-group">
            <div className="axtaris-input-box">
              <FaSearch className="axtaris-icon" />
              <input
                type="text"
                value={titleSearch}
                onChange={e => setTitleSearch(e.target.value)}
                placeholder="Tapşırıq adına görə axtar..."
              />
              {titleSearch && (
                <button className="axtaris-temizle" onClick={() => setTitleSearch('')}>
                  <FaTimes />
                </button>
              )}
            </div>
          </div>

          <div className="axtaris-group">
            <div className="axtaris-input-box">
              <FaSearch className="axtaris-icon" />
              <input
                type="text"
                value={noteSearch}
                onChange={e => setNoteSearch(e.target.value)}
                placeholder="Qeydə görə axtar..."
              />
              {noteSearch && (
                <button className="axtaris-temizle" onClick={() => setNoteSearch('')}>
                  <FaTimes />
                </button>
              )}
            </div>
          </div>

          {/* NƏTİCƏ SAYI */}
          {(titleSearch || noteSearch) && (
            <p className="axtaris-netice">
              {filteredTasks.length} nəticə tapıldı
            </p>
          )}
        </div>

        {/* İÇƏRİK */}
        <div className="completed-body">
          {completedTasks.length === 0 ? (
            <div className="completed-bos">
              <FaCheckCircle className="completed-bos-icon" />
              <p>Hələ tamamlanmış tapşırıq yoxdur</p>
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="completed-bos">
              <FaSearch className="completed-bos-icon" style={{ color: '#8BB8B5' }} />
              <p>Axtarış nəticəsi tapılmadı</p>
            </div>
          ) : (
            <div className="completed-list">
              {filteredTasks.map(task => (
                <div
                  key={task.id}
                  className="completed-item"
                  onClick={() => onTaskClick(task)}
                >
                  <div className="completed-item-header">
                    <FaCheckCircle className="completed-check-icon" />
                    <span className="completed-item-ad">{task.title}</span>
                    <span className={`etiket ${getLabelClass(task)}`}>
                      {getLabel(task)}
                    </span>
                  </div>

                  <div className="completed-item-details">
                    <div className="completed-detail-row">
                      <span className="completed-label">Verən:</span>
                      <span className="completed-value">{task.creatorName}</span>
                    </div>
                    <div className="completed-detail-row">
                      <span className="completed-label">Son tarix:</span>
                      <span className="completed-value">{task.deadline}</span>
                    </div>
                    {task.completedAt && (
                      <div className="completed-detail-row">
                        <span className="completed-label">Tamamlandı:</span>
                        <span className="completed-value green">{task.completedAt}</span>
                      </div>
                    )}
                    {task.note && (
                      <div className="completed-detail-row">
                        <span className="completed-label">Qeyd:</span>
                        <span className="completed-value">{task.note}</span>
                      </div>
                    )}
                    <div className="completed-detail-row">
                      <span className="completed-label">İcraçılar:</span>
                      <div className="completed-shexsler">
                        {task.assignees.map(s => (
                          <div
                            key={s.login}
                            className={`completed-kvadrat status-${s.status || 'gozlenir'}`}
                          >
                            {s.fullName}
                          </div>
                        ))}
                      </div>
                    </div>
                    {task.comments && task.comments.length > 0 && (
                      <div className="completed-detail-row">
                        <span className="completed-label">Qeydlər:</span>
                        <span className="completed-value">{task.comments.length} qeyd var</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  )
}

export default CompletedModal