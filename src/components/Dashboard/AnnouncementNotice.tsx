import { useState, useEffect } from 'react'
import { FaBullhorn, FaCheck } from 'react-icons/fa'
import { announcementsAPI } from '../../services/api'
import { onRealtimeEvent, onRealtimeReconnect } from '../../services/realtime'
import './AnnouncementNotice.css'

interface User {
  login: string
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

interface Props {
  currentUser: User
}

function AnnouncementNotice({ currentUser }: Props) {
  const [unreadAnnouncements, setUnreadAnnouncements] = useState<Announcement[]>([])
  const [activeIndex, setActiveIndex] = useState(0)

  const loadAnnouncements = async () => {
    try {
      const all: Announcement[] = await announcementsAPI.getAll()
      const unread = (all || []).filter(e => {
        if (e.senderLogin === currentUser.login) return false
        const isForMe = e.recipients === 'hamisi' ||
          (Array.isArray(e.recipients) && e.recipients.includes(currentUser.login))
        if (!isForMe) return false
        return !e.readByLogins.includes(currentUser.login)
      })
      setUnreadAnnouncements(unread)
    } catch { setUnreadAnnouncements([]) }
  }

  useEffect(() => {
    loadAnnouncements()
    const offChanged = onRealtimeEvent('AnnouncementChanged', () => {
      loadAnnouncements()
    })
    const offReconnect = onRealtimeReconnect(() => {
      loadAnnouncements()
    })
    return () => {
      offChanged()
      offReconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser.login])

  const handleMarkAsRead = async () => {
    const announcement = unreadAnnouncements[activeIndex]
    if (!announcement) return
    try { await announcementsAPI.markAsRead(announcement.id, currentUser.login) } catch {}
    setUnreadAnnouncements(prev => prev.filter(e => e.id !== announcement.id))
    setActiveIndex(0)
  }

  if (unreadAnnouncements.length === 0) return null

  const announcement = unreadAnnouncements[activeIndex]

  return (
    <div className="elan-bildirisi-overlay">
      <div className="elan-bildirisi-box">

        {/* BAŞLIQ */}
        <div className="elan-bildirisi-header">
          <div className="elan-bildirisi-header-left">
            <div className="elan-bildirisi-icon">
              <FaBullhorn className="elan-bildirisi-ikon" />
            </div>
            <div>
              <span className="elan-bildirisi-label">Yeni Elan</span>
              <p className="elan-bildirisi-gonderen">{announcement.senderName}</p>
            </div>
            {unreadAnnouncements.length > 1 && (
              <span className="elan-bildirisi-say">
                {activeIndex + 1}/{unreadAnnouncements.length}
              </span>
            )}
          </div>
        </div>

        {/* MƏZMUN */}
        <div className="elan-bildirisi-body">
          <h3 className="elan-bildirisi-baslig">{announcement.title}</h3>
          <p className="elan-bildirisi-metn">{announcement.text}</p>
          <span className="elan-bildirisi-tarix">{announcement.createdAt}</span>
        </div>

        {/* XƏBƏRDARLIQ */}
        <div className="elan-bildirisi-xeberdarlig">
          ⚠️ Bu elanı oxuyana qədər tapşırıqlara daxil ola bilməzsiniz
        </div>

        {/* NAVİQASİYA NOKTALAR */}
        {unreadAnnouncements.length > 1 && (
          <div className="elan-nav">
            {unreadAnnouncements.map((_, i) => (
              <div
                key={i}
                className={`elan-nav-nokta ${i === activeIndex ? 'aktiv' : ''}`}
                onClick={() => setActiveIndex(i)}
              />
            ))}
          </div>
        )}

        {/* DÜYMƏ */}
        <div className="elan-bildirisi-footer">
          <div className="elan-bildirisi-footer-right">
            <button className="elan-oxudum-btn" onClick={handleMarkAsRead}>
              <FaCheck /> Oxudum, bağla
            </button>
          </div>
        </div>

      </div>
    </div>
  )
}

export default AnnouncementNotice