import { useState, useEffect } from 'react'
import { FaTrash, FaPlus, FaCheck, FaTimes, FaEye } from 'react-icons/fa'
import { announcementsAPI, getRoleDisplayName } from '../../services/api'
import './AnnouncementPanel.css'

interface User {
  login: string
  password: string
  role: string
  fullName: string
  companyId?: string
  departmentId?: string
}

export interface Announcement {
  id: string
  title: string
  text: string
  createdAt: string
  readByLogins: string[]
  recipients: string[] | 'hamisi'
  senderLogin: string
  senderName: string
  senderRole: string
  companyId?: string
  departmentId?: string
}

interface AnnouncementPanelProps {
  users: User[]
  currentUser: User
}

function AnnouncementPanel({ users, currentUser }: AnnouncementPanelProps) {
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([])
  const [sendToAll, setSendToAll] = useState(true)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [expandedAnnouncementId, setExpandedAnnouncementId] = useState<string | null>(null)

  const [announcements, setAnnouncements] = useState<Announcement[]>([])

  useEffect(() => { loadAnnouncements() }, [currentUser.login])

  const loadAnnouncements = async () => {
    try {
      const all: Announcement[] = await announcementsAPI.getAllSent()
      setAnnouncements((all || []).filter(e => e.senderLogin === currentUser.login).reverse())
    } catch {
      try {
        const all: Announcement[] = await announcementsAPI.getAll()
        setAnnouncements((all || []).filter(e => e.senderLogin === currentUser.login).reverse())
      } catch { setAnnouncements([]) }
    }
  }

  const toggleRecipient = (login: string) => {
    setSelectedRecipients(prev =>
      prev.includes(login) ? prev.filter(l => l !== login) : [...prev, login]
    )
  }

  const handleSend = async () => {
    if (!title.trim()) { setError('Başlıq daxil edin'); return }
    if (!text.trim()) { setError('Elan mətni daxil edin'); return }
    if (!sendToAll && selectedRecipients.length === 0) { setError('Ən azı bir alıcı seçin'); return }
    try {
      await announcementsAPI.create({
        title: title.trim(),
        text: text.trim(),
        recipients: sendToAll ? 'hamisi' : selectedRecipients,
      })
      setTitle(''); setText(''); setSelectedRecipients([]); setError('')
      setSuccessMessage('Elan uğurla göndərildi!')
      setTimeout(() => setSuccessMessage(''), 3000)
      await loadAnnouncements()
    } catch (err: any) { setError(err.message || 'Xəta baş verdi') }
  }

  const handleDelete = async (id: string) => {
    try {
      await announcementsAPI.delete(id)
      setAnnouncements(prev => prev.filter(e => e.id !== id))
    } catch (err: any) { setError(err.message || 'Xəta baş verdi') }
  }

  // Elanın alıcı listəsi
  const getRecipients = (announcement: Announcement): User[] => {
    if (announcement.recipients === 'hamisi') return users.filter(u => u.login !== currentUser.login)
    return users.filter(u => (announcement.recipients as string[]).includes(u.login))
  }

  const otherUsers = users.filter(u => u.login !== currentUser.login && u.role !== 'SuperAdmin')

  return (
    <div>
      <div className="elan-icerik">

        {/* YENİ ELAN FORMU */}
        <div className="elan-form">
          <h4 className="elan-form-baslig">Yeni elan göndər</h4>

          <div className="elan-form-group">
            <label>Başlıq *</label>
            <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="Elanın başlığı..." />
          </div>

          <div className="elan-form-group">
            <label>Mətn *</label>
            <textarea value={text} onChange={e => setText(e.target.value)} placeholder="Elanın mətni..." rows={4} />
          </div>

          <div className="elan-form-group">
            <label>Alıcılar</label>
            <div className="elan-alici-secim">
              <div className={`elan-alici-btn ${sendToAll ? 'selected' : ''}`} onClick={() => setSendToAll(true)}>
                Hamısına göndər
              </div>
              <div className={`elan-alici-btn ${!sendToAll ? 'selected' : ''}`} onClick={() => setSendToAll(false)}>
                Seçilmişlərə göndər
              </div>
            </div>

            {!sendToAll && (
              <div className="elan-alici-list">
                {otherUsers.map(user => (
                  <div key={user.login} className={`elan-alici-item ${selectedRecipients.includes(user.login) ? 'selected' : ''}`} onClick={() => toggleRecipient(user.login)}>
                    <input type="checkbox" checked={selectedRecipients.includes(user.login)} readOnly />
                    <span>{user.fullName}</span>
                    <span className="elan-alici-rol">{getRoleDisplayName(user.role)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && <p className="elan-xeta">{error}</p>}
          {successMessage && <p className="elan-ugurlu">{successMessage}</p>}

          <button className="elan-gonder-btn" onClick={handleSend}>
            <FaPlus /> Elan göndər
          </button>
        </div>

        {/* GÖNDƏRILMIŞ ELANLAR */}
        <div className="elan-list-wrapper">
          <h4 className="elan-form-baslig">Göndərilmiş elanlar ({announcements.length})</h4>
          {announcements.length === 0 ? (
            <p className="elan-bos">Hələ elan göndərilməyib</p>
          ) : (
            <div className="elan-list">
              {announcements.map(announcement => {
                const recipients = getRecipients(announcement)
                const readCount = announcement.readByLogins.length
                const totalCount = recipients.length
                const isOpen = expandedAnnouncementId === announcement.id

                return (
                  <div key={announcement.id} className="elan-item">
                    <div className="elan-item-header">
                      <span className="elan-item-baslig">{announcement.title}</span>
                      <div className="elan-item-actions">
                        <button
                          className="elan-oxuyan-btn"
                          onClick={() => setExpandedAnnouncementId(isOpen ? null : announcement.id)}
                          title="Oxuyanları gör"
                        >
                          <FaEye /> {readCount}/{totalCount}
                        </button>
                        <button className="elan-sil-btn" onClick={() => handleDelete(announcement.id)} title="Sil">
                          <FaTrash />
                        </button>
                      </div>
                    </div>

                    <p className="elan-item-metn">{announcement.text}</p>

                    {/* OXUYANLAR SİYAHISI */}
                    {isOpen && (
                      <div className="elan-oxuyanlar-panel">
                        <div className="elan-oxuyanlar-baslig">
                          <FaEye /> Oxuyanlar ({readCount}/{totalCount})
                          <button onClick={() => setExpandedAnnouncementId(null)}><FaTimes /></button>
                        </div>
                        <div className="elan-oxuyanlar-list">
                          {recipients.map(u => {
                            const hasRead = announcement.readByLogins.includes(u.login)
                            return (
                              <div key={u.login} className={`elan-oxuyan-item ${hasRead ? 'oxuyub' : 'oxumayib'}`}>
                                <div className="elan-oxuyan-avatar">{u.fullName.charAt(0)}</div>
                                <span className="elan-oxuyan-ad">{u.fullName}</span>
                                <span className="elan-oxuyan-rol">{getRoleDisplayName(u.role)}</span>
                                <span className={`elan-oxuyan-status ${hasRead ? 'oxuyub' : 'oxumayib'}`}>
                                  {hasRead ? <><FaCheck /> Oxudu</> : <><FaTimes /> Oxumadı</>}
                                </span>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )}

                    <div className="elan-item-footer">
                      <span className="elan-item-tarix">{announcement.createdAt}</span>
                      <span className="elan-item-alici">
                        {announcement.recipients === 'hamisi' ? 'Hamısına' : `${(announcement.recipients as string[]).length} nəfərə`} göndərildi
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

      </div>
    </div>
  )
}

export default AnnouncementPanel
