import { useState, useEffect } from 'react'
import { FaTimes, FaCloudUploadAlt, FaTrash, FaCalendarAlt } from 'react-icons/fa'
import type { NewTask, FileData, AssigneeStatus } from '../TaskModal/TaskModal'
import { usersAPI, mapUserDto, getRoleDisplayName } from '../../services/api'
import './EditTaskModal.css'

interface User {
  id?: string
  login: string
  password: string
  role: string
  fullName: string
}

interface EditTaskModalProps {
  isOpen: boolean
  onClose: () => void
  task: NewTask | null
  currentUser: User
  onSave: (updatedTask: NewTask) => void
}

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

function EditTaskModal({ isOpen, onClose, task, currentUser, onSave }: EditTaskModalProps) {
  const [editTitle, setEditTitle] = useState('')
  const [editNote, setEditNote] = useState('')
  const [editDeadline, setEditDeadline] = useState('')
  const [editRecurrence, setEditRecurrence] = useState('None')
  const [editFiles, setEditFiles] = useState<FileData[]>([])
  const [editAssignees, setEditAssignees] = useState<AssigneeStatus[]>([])
  const [allUsers, setAllUsers] = useState<User[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (isOpen && task) {
      setEditTitle(task.title)
      setEditNote(task.note)
      setEditDeadline(task.deadline)
      setEditRecurrence(task.recurrence || 'None')
      setEditFiles([...task.files])
      setEditAssignees([...task.assignees])
      setError('')
      usersAPI.getAll().then((data: any[]) => {
        const others = (data || []).map(mapUserDto).filter((u: any) => u.login !== currentUser.login)
        setAllUsers(others as User[])
      }).catch(() => setAllUsers([]))
    }
  }, [isOpen, task, currentUser.login])

  if (!isOpen || !task) return null

  const togglePerson = (user: User) => {
    const exists = editAssignees.find(s => s.login === user.login)
    if (exists) {
      if (editAssignees.length === 1) return
      setEditAssignees(prev => prev.filter(s => s.login !== user.login))
    } else {
      setEditAssignees(prev => [...prev, {
        id: user.id,
        login: user.login,
        fullName: user.fullName,
        isCompleted: false,
        status: 'gozlenir' as const
      }])
    }
  }

  const toggleAll = () => {
    if (editAssignees.length === allUsers.length) {
      if (allUsers.length === 1) return
      setEditAssignees([])
    } else {
      setEditAssignees(allUsers.map(u => ({
        id: u.id,
        login: u.login,
        fullName: u.fullName,
        isCompleted: false,
        status: 'gozlenir' as const
      })))
    }
  }

  const handleFileAdd = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files
    if (!selectedFiles) return
    setIsUploading(true)
    const newFiles: FileData[] = []
    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i]
      if (file.size > 2 * 1024 * 1024) {
        setError(`"${file.name}" 2MB-dan böyükdür`)
        continue
      }
      const base64 = await fileToBase64(file)
      newFiles.push({ name: file.name, size: file.size, type: file.type, base64 })
    }
    setEditFiles(prev => [...prev, ...newFiles])
    setIsUploading(false)
    e.target.value = ''
  }

  const removeFile = (index: number) => {
    setEditFiles(prev => prev.filter((_, i) => i !== index))
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  const handleSave = () => {
    if (!editTitle.trim()) { setError('Tapşırığın adını daxil edin'); return }
    if (!editDeadline) { setError('Son tarixi seçin'); return }
    if (editAssignees.length === 0) { setError('Ən azı bir icraçı seçin'); return }

    const updatedTask: NewTask = {
      ...task,
      title: editTitle.trim(),
      note: editNote.trim(),
      deadline: editDeadline,
      recurrence: editRecurrence,
      files: editFiles,
      assignees: editAssignees
    }

    onSave(updatedTask)
    onClose()
  }

  return (
    <div className="task-modal-overlay" onClick={onClose}>
      <div className="task-modal-box" onClick={e => e.stopPropagation()}>

        <div className="task-modal-header">
          <h3>Tapşırığı redaktə et</h3>
          <button className="task-modal-close" onClick={onClose}>
            <FaTimes />
          </button>
        </div>

        <div className="task-modal-columns">

          {/* SOL */}
          <div className="task-modal-left">
            <div className="task-form-group">
              <label>Tapşırığın adı *</label>
              <input
                type="text"
                value={editTitle}
                onChange={e => setEditTitle(e.target.value)}
                placeholder="Tapşırığın adını daxil edin"
              />
            </div>

            <div className="task-form-group">
              <label>Qeyd</label>
              <textarea
                value={editNote}
                onChange={e => setEditNote(e.target.value)}
                placeholder="Əlavə qeydlər yazın..."
              />
            </div>

            <div className="task-form-group">
              <label><FaCalendarAlt className="label-icon" /> Son tarix *</label>
              <input
                type="date"
                value={editDeadline}
                onChange={e => setEditDeadline(e.target.value)}
              />
            </div>

            <div className="task-form-group">
              <label>Təkrarlanma</label>
              <select
                value={editRecurrence}
                onChange={e => setEditRecurrence(e.target.value)}
              >
                <option value="None">Təkrarlanmır</option>
                <option value="Daily">Hər gün</option>
                <option value="Weekly">Hər həftə</option>
                <option value="Monthly">Hər ay</option>
                <option value="Yearly">Hər il</option>
              </select>
            </div>

            <div className="task-form-group">
              <label><FaCloudUploadAlt className="label-icon" /> Sənəd / Şəkil (max 2MB)</label>
              <div className="file-upload-area">
                <label className="file-upload-btn">
                  <FaCloudUploadAlt /> {isUploading ? 'Yüklənir...' : 'Fayl seç'}
                  <input
                    type="file"
                    multiple
                    onChange={handleFileAdd}
                    style={{ display: 'none' }}
                    disabled={isUploading}
                  />
                </label>
                <span className="file-hint">Bir neçə fayl seçə bilərsiniz</span>
              </div>

              {editFiles.length > 0 && (
                <div className="files-list">
                  {editFiles.map((file, index) => (
                    <div key={index} className="file-item">
                      <div className="file-info">
                        <span className="file-name">{file.name}</span>
                        <span className="file-size">{formatFileSize(file.size)}</span>
                      </div>
                      <button className="file-remove" onClick={() => removeFile(index)}>
                        <FaTrash />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {error && <p className="task-form-error">{error}</p>}
          </div>

          {/* SAĞ - ŞƏXSLƏR */}
          <div className="task-modal-right">
            <div className="task-form-group" style={{ height: '100%' }}>
              <label>İcraçılar * ({editAssignees.length} seçilib)</label>
              <div className="shexsler-list" style={{ maxHeight: '100%' }}>
                {allUsers.length === 0 ? (
                  <p className="no-users">Başqa istifadəçi yoxdur</p>
                ) : (
                  <>
                    <div className="shexs-item select-all" onClick={toggleAll}>
                      <input
                        type="checkbox"
                        checked={editAssignees.length === allUsers.length && allUsers.length > 0}
                        readOnly
                      />
                      <span className="shexs-name">Hamısını seç</span>
                    </div>
                    {allUsers.map(user => {
                      const selected = editAssignees.some(s => s.login === user.login)
                      return (
                        <div
                          key={user.login}
                          className={`shexs-item ${selected ? 'selected' : ''}`}
                          onClick={() => togglePerson(user)}
                        >
                          <input type="checkbox" checked={selected} readOnly />
                          <span className="shexs-name">{user.fullName}</span>
                          <span className="shexs-rol">{getRoleDisplayName(user.role)}</span>
                        </div>
                      )
                    })}
                  </>
                )}
              </div>
            </div>
          </div>

        </div>

        {/* FOOTER */}
        <div className="task-modal-footer">
          <div className="task-footer-left">
            <div className="veren-info">
              <span className="veren-label">Verən:</span>
              <span className="veren-ad">{currentUser.fullName}</span>
              <span className="veren-rol">{getRoleDisplayName(currentUser.role)}</span>
            </div>
          </div>
          <div className="task-footer-right">
            <button className="task-cancel-btn" onClick={onClose}>Ləğv et</button>
            <button className="task-save-btn" onClick={handleSave}>Yadda saxla</button>
          </div>
        </div>

      </div>
    </div>
  )
}

export default EditTaskModal
