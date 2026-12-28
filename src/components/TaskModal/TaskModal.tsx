import { useState, useEffect } from 'react'
import { FaTimes, FaCloudUploadAlt, FaTrash, FaCalendarAlt } from 'react-icons/fa'
import { usersAPI, mapUserDto, canDelegateTaskTo, getRoleDisplayName, sortUsersByRank } from '../../services/api'
import './TaskModal.css'

interface User {
  id?: string
  login: string
  password: string
  role: string
  fullName: string
  companyId?: string
  departmentId?: string
  rank?: string
  isMilitaryRank?: boolean
  rankHierarchyOrder?: number
}
interface TaskModalProps {
  isOpen: boolean
  onClose: () => void
  currentUser: User
  onSave: (task: NewTask) => void
}

export interface AssigneeStatus {
  id?: string
  login: string
  fullName: string
  isCompleted: boolean
  status?: 'gozlenir' | 'icrada' | 'tamamlandi'
  isObserver?: boolean
  isInformational?: boolean
  isInfoAcknowledged?: boolean
  infoAcknowledgedAt?: string
  position?: string
  rank?: string
  rankHierarchyOrder?: number
}

export interface FileData {
  name: string
  size: number
  type: string
  base64: string
}

export interface TaskComment {
  id: string
  authorLogin: string
  authorName: string
  text: string
  createdAt: string
  isEdited?: boolean
  replyToCommentId?: string
  replyToAuthorName?: string
  replyToText?: string
  readBy?: string[]
  isDeleted?: boolean
  file?: {
    name: string
    size: number
    type: string
    base64: string
  }
  files?: { name: string; base64: string; type: string; size?: number }[]
}
export interface SubTask {
  id: string
  title: string
  isCompleted: boolean
  approvalStatus?: string
  reviewerId?: string
  submittedById?: string
  submittedAt?: string
  reviewedById?: string
  reviewedAt?: string
  assigneeId?: string
  assigneeName?: string
  assigneeLogin?: string
  assignees?: { id: string; name: string; login: string }[]
  completedById?: string
  completedByName?: string
  completedByLogin?: string
  unreadByLogins?: string[]
}
export interface TaskRoutingHistoryStep {
  fromUserId: string
  fromName?: string
  fromLogin?: string
  fromPosition?: string
  fromRank?: string
  fromRole?: string
  assignedAt: string
  recipients: {
    userId: string
    fullName: string
    login: string
    position?: string
    rank?: string
    rankHierarchyOrder?: number
    isInformationOnly: boolean
  }[]
}
export interface NewTask {
  id: string
  title: string
  note: string
  creatorName: string
  creatorLogin: string
  assignees: AssigneeStatus[]
  currentAssignees?: AssigneeStatus[]
  deadline: string
  recurrence?: string
  files: FileData[]
  createdAt: string
  isCompleted: boolean
  completedAt?: string
  completionApprovalStatus?: string
  completionSubmittedById?: string
  completionSubmittedAt?: string
  completionReviewerId?: string
  completionReviewedById?: string
  completionReviewedAt?: string
  comments?: TaskComment[]
  isUrgent?: boolean
  subTasks?: SubTask[]
  routingHistory?: TaskRoutingHistoryStep[]
  hasNewMessage?: boolean
  unreadByLogins?: string[]
}

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

function TaskModal({ isOpen, onClose, currentUser, onSave }: TaskModalProps) {
  const [title, setTitle] = useState('')
  const [note, setNote] = useState('')
  const [selectedLogins, setSelectedLogins] = useState<string[]>([])
  const [deadline, setDeadline] = useState('')
  const [recurrence, setRecurrence] = useState('None')
  const [files, setFiles] = useState<FileData[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [error, setError] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [isUrgent, setIsUrgent] = useState(false)

  useEffect(() => {
    if (isOpen) {
      usersAPI.getAll().then((data: any[]) => {
        const allUsers: User[] = (data || []).map(mapUserDto)
        const assigner = allUsers.find((u) =>
          (currentUser.id && u.id === currentUser.id) || u.login === currentUser.login,
        ) || currentUser
        const others = allUsers.filter(u => {
          return (
            u.login !== currentUser.login &&
            canDelegateTaskTo(assigner, u)
          )
        })
        setUsers(sortUsersByRank(others))
      }).catch(() => setUsers([]))
      setTitle('')
      setNote('')
      setSelectedLogins([])
      setDeadline('')
      setRecurrence('None')
      setFiles([])
      setError('')
      setIsUrgent(false)
    }
  }, [isOpen, currentUser.login, currentUser.departmentId, currentUser.companyId])

  const togglePerson = (login: string) => {
    setSelectedLogins(prev =>
      prev.includes(login) ? prev.filter(l => l !== login) : [...prev, login]
    )
  }

  const toggleAll = () => {
    setSelectedLogins(
      selectedLogins.length === users.length ? [] : users.map(u => u.login)
    )
  }

  const handleFileAdd = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files
    if (!selectedFiles) return
    setIsUploading(true)
    const newFiles: FileData[] = []
    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i]
      if (file.size > 2 * 1024 * 1024) {
        setError(`"${file.name}" 2MB-dan böyükdür.`)
        continue
      }
      const base64 = await fileToBase64(file)
      newFiles.push({ name: file.name, size: file.size, type: file.type, base64 })
    }
    setFiles(prev => [...prev, ...newFiles])
    setIsUploading(false)
    e.target.value = ''
  }

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index))
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  const handleSave = () => {
    if (!title.trim()) { setError('Tapşırığın adını daxil edin'); return }
    if (selectedLogins.length === 0) { setError('Ən azı bir şəxs seçin'); return }
    if (!deadline) { setError('Son tarixi seçin'); return }

    const assigneeStatuses: AssigneeStatus[] = selectedLogins.map(login => {
      const user = users.find(u => u.login === login)
      return { id: (user as any)?.id, login, fullName: user ? user.fullName : login, isCompleted: false }
    })

    const newTask: NewTask = {
      id: Date.now().toString(),
      title: title.trim(),
      note: note.trim(),
      creatorName: currentUser.fullName,
      creatorLogin: currentUser.login,
      assignees: assigneeStatuses,
      deadline,
      recurrence,
      files,
      createdAt: new Date().toLocaleString('az-AZ'),
      isCompleted: false,
      isUrgent
    }

    onSave(newTask)
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="task-modal-overlay" onClick={onClose}>
      <div className="task-modal-box" onClick={e => e.stopPropagation()}>

        <div className="task-modal-header">
          <h3>Yeni tapşırıq yarat</h3>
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
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Tapşırığın adını daxil edin"
              />
            </div>

            <div className="task-form-group">
              <label>Qeyd</label>
              <textarea
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="Əlavə qeydlər yazın..."
              />
            </div>

            <div className="task-form-group">
              <label><FaCalendarAlt className="label-icon" /> Son tarix *</label>
              <input
                type="date"
                value={deadline}
                onChange={e => setDeadline(e.target.value)}
              />
            </div>

            <div className="task-form-group">
              <label>Təkrarlanma</label>
              <select
                value={recurrence}
                onChange={e => setRecurrence(e.target.value)}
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

              {files.length > 0 && (
                <div className="files-list">
                  {files.map((file, index) => (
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

          {/* SAĞ */}
          <div className="task-modal-right">
            <div className="task-form-group" style={{ height: '100%' }}>
              <label>Tapşırıq qoyulan şəxslər * ({selectedLogins.length} seçilib)</label>
              <div className="shexsler-list" style={{ maxHeight: '100%' }}>
                {users.length === 0 ? (
                  <p className="no-users">
                    Səlahiyyətiniz daxilində təyin edilə bilən şəxs yoxdur
                  </p>
                ) : (
                  <>
                    <div className="shexs-item select-all" onClick={toggleAll}>
                      <input
                        type="checkbox"
                        checked={selectedLogins.length === users.length && users.length > 0}
                        readOnly
                      />
                      <span className="shexs-name">Hamısını seç</span>
                    </div>
                    {users.map(user => (
                      <div
                        key={user.login}
                        className={`shexs-item ${selectedLogins.includes(user.login) ? 'selected' : ''}`}
                        onClick={() => togglePerson(user.login)}
                      >
                        <input
                          type="checkbox"
                          checked={selectedLogins.includes(user.login)}
                          readOnly
                        />
                        <span className="shexs-name">{user.fullName}</span>
                        <span className="shexs-rol">
                          {getRoleDisplayName(user.role)}
                          {user.rank ? ` • ${user.rank}` : ''}
                        </span>
                      </div>
                    ))}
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
              <span className="veren-label">Tapşırığı icra edən:</span>
              <span className="veren-ad">{currentUser.fullName}</span>
              <span className="veren-rol">{getRoleDisplayName(currentUser.role)}</span>
            </div>
            <button
              className={`tecili-btn ${isUrgent ? 'aktiv' : ''}`}
              onClick={() => setIsUrgent(!isUrgent)}
            >
              🔴 Təcili
            </button>
          </div>
          <div className="task-footer-right">
            <button className="task-cancel-btn" onClick={onClose}>Ləğv et</button>
            <button className="task-save-btn" onClick={handleSave}>Tapşırıq yarat</button>
          </div>
        </div>

      </div>
    </div>
  )
}

export default TaskModal
