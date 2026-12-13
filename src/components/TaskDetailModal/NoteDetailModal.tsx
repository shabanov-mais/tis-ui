import { useState, useEffect } from 'react'
import { FaTimes, FaCheck, FaCalendarAlt, FaClock } from 'react-icons/fa'
import './NoteDetailModal.css'

interface Note {
  id: string
  text: string
  details: string
  isCompleted: boolean
  createdAt: string
  isDateEnabled?: boolean
  isTimeEnabled?: boolean
  date?: string
  time?: string
}

interface NoteDetailModalProps {
  isOpen: boolean
  onClose: () => void
  note: Note | null
  onSave: (updatedNote: Note) => void
}

function NoteDetailModal({ isOpen, onClose, note, onSave }: NoteDetailModalProps) {
  const [text, setText] = useState('')
  const [details, setDetails] = useState('')
  const [isDateEnabled, setIsDateEnabled] = useState(false)
  const [isTimeEnabled, setIsTimeEnabled] = useState(false)
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')

  useEffect(() => {
    if (note) {
      setText(note.text || '')
      setDetails(note.details || '')
      setIsDateEnabled(note.isDateEnabled || false)
      setIsTimeEnabled(note.isTimeEnabled || false)
      setDate(note.date || '')
      setTime(note.time || '')
    }
  }, [note])

  if (!isOpen || !note) return null

  const handleSave = () => {
    const updatedNote: Note = {
      ...note,
      text: text || note.text,
      details: details.trim(),
      isDateEnabled,
      isTimeEnabled,
      date: isDateEnabled ? date : '',
      time: isTimeEnabled ? time : ''
    }
    onSave(updatedNote)
    onClose()
  }

  return (
    <div className="note-detail-overlay" onClick={onClose}>
      <div className="note-detail-box" onClick={e => e.stopPropagation()}>


        {/* BAŞLIQ */}
        <div className="note-detail-header">
          <div></div>
          <button className="note-detail-close" onClick={onClose}>
            <FaTimes />
          </button>
        </div>

        {/* QEYD ADI + NOTLAR */}
        <div className="note-detail-section">
          <input
            className="note-detail-metn-input"
            type="text"
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Qeyd"
          />
          <textarea
            className="note-detail-notlar-input"
            value={details}
            onChange={e => setDetails(e.target.value)}
            placeholder="Notlar"
          />
        </div>

        {/* TARİX VƏ SAAT */}
        <div className="note-detail-section">
          <p className="note-detail-section-title">Tarih ve Saat</p>

          <div className="note-detail-row">
            <div className="note-detail-row-left">
              <div className="note-detail-row-icon tarih">
                <FaCalendarAlt />
              </div>
              <span>Tarih</span>
            </div>
            <div className="note-detail-row-right">
              {isDateEnabled && (
                <input
                  type="date"
                  className="note-detail-date-input"
                  value={date}
                  onChange={e => setDate(e.target.value)}
                />
              )}
              <div
                className={`note-toggle ${isDateEnabled ? 'aktiv' : ''}`}
                onClick={() => {
                  setIsDateEnabled(!isDateEnabled)
                  if (isDateEnabled) setIsTimeEnabled(false)
                }}
              >
                <div className="note-toggle-circle" />
              </div>
            </div>
          </div>

          <div className={`note-detail-row ${!isDateEnabled ? 'disabled' : ''}`}>
            <div className="note-detail-row-left">
              <div className="note-detail-row-icon saat">
                <FaClock />
              </div>
              <span>Saat</span>
            </div>
            <div className="note-detail-row-right">
              {isTimeEnabled && isDateEnabled && (
                <input
                  type="time"
                  className="note-detail-date-input"
                  value={time}
                  onChange={e => setTime(e.target.value)}
                />
              )}
              <div
                className={`note-toggle ${isTimeEnabled && isDateEnabled ? 'aktiv' : ''} ${!isDateEnabled ? 'disabled' : ''}`}
                onClick={() => {
                  if (!isDateEnabled) return
                  setIsTimeEnabled(!isTimeEnabled)
                }}
              >
                <div className="note-toggle-circle" />
              </div>
            </div>
          </div>
        </div>
 <div className="note-detail-footer">
          <button className="note-detail-save-btn" onClick={handleSave}>
            <FaCheck /> Təsdiqlə
          </button>
        </div>
      </div>
     
    </div>
  )
}

export default NoteDetailModal