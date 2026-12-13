import { useState } from 'react'
import { FaTimes, FaSearch } from 'react-icons/fa'
import './CompletedNotesModal.css'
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

interface CompletedNotesModalProps {
  isOpen: boolean
  onClose: () => void
  notes: Note[]
  onRestore: (id: string) => void
}

function CompletedNotesModal({ isOpen, onClose, notes, onRestore }: CompletedNotesModalProps) {
  const [searchQuery, setSearchQuery] = useState('')

  if (!isOpen) return null

  const filteredNotes = notes.filter(n =>
    n.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (n.details && n.details.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  return (
    <div className="completed-overlay" onClick={onClose}>
      <div className="completed-box" onClick={e => e.stopPropagation()}>

        {/* BAŞLIQ */}
        <div className="completed-header">
          <h3>Tamamlanmış qeydlər</h3>
          <button className="completed-close" onClick={onClose}>
            <FaTimes />
          </button>
        </div>

        {/* AXTARIŞ */}
        <div className="completed-search">
          <FaSearch className="completed-search-icon" />
          <input
            type="text"
            placeholder="Qeyd axtar..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>

        {/* QEYDLƏR */}
        <div className="completed-list">
          {filteredNotes.length === 0 ? (
            <p className="completed-bos">
              {searchQuery ? 'Axtarışa uyğun qeyd tapılmadı' : 'Tamamlanmış qeyd yoxdur'}
            </p>
          ) : (
            filteredNotes.map(note => (
<div key={note.id} className="completed-note-card">
                <div className="completed-note-card-left">
                  <div className="completed-note-check">✓</div>
                </div>
                <div className="completed-note-card-body">
                  <span className="completed-note-metn">{note.text}</span>
                  {note.details && (
                    <span className="completed-note-notlar">{note.details}</span>
                  )}
                  <div className="completed-note-meta">
                    {note.date && (
                      <span className="completed-note-tarix">📅 {note.date} {note.time}</span>
                    )}
                    <span className="completed-note-vaxt">{note.createdAt}</span>
                  </div>
                </div>
                <button
                  className="completed-note-restore"
                  onClick={() => onRestore(note.id)}
                  title="Geri qaytır"
                >
                  ↩
                </button>
              </div>
            ))
          )}
        </div>

        <div className="completed-footer">
          <span>{filteredNotes.length} qeyd</span>
        </div>

      </div>
    </div>
  )
}

export default CompletedNotesModal