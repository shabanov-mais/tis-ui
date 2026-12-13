import { useState, useRef, useEffect } from 'react'
import { FaTimes, FaDownload, FaFile, FaFileImage, FaFilePdf, FaFileWord, FaFileExcel, FaPaperclip } from 'react-icons/fa'
import type { NewTask, FileData, TaskComment } from '../TaskModal/TaskModal'
import './TaskDetailModal.css'

interface User {
  login: string
  password: string
  role: string
  fullName: string
}

interface TaskDetailModalProps {
  isOpen: boolean
  onClose: () => void
  task: NewTask | null
  currentUser: User
  onUpdateTask: (updatedTask: NewTask) => void
}

function TaskDetailModal({ isOpen, onClose, task, currentUser, onUpdateTask }: TaskDetailModalProps) {
  const [newComment, setNewComment] = useState('')
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null)
  const [commentFiles, setCommentFiles] = useState<{name: string, base64: string, type: string}[]>([])
  const [isExecutionModalOpen, setIsExecutionModalOpen] = useState(false)
  const [executionFiles, setExecutionFiles] = useState<{name: string, base64: string, type: string}[]>([])
  const commentsContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (commentsContainerRef.current) {
      commentsContainerRef.current.scrollTop = commentsContainerRef.current.scrollHeight
    }
  }, [task?.comments])

  if (!isOpen || !task) return null

  const myStatus = task.assignees.find(s => s.login === currentUser.login)
  const isCreator = task.creatorLogin === currentUser.login

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return <FaFileImage className="file-type-icon image" />
    if (type === 'application/pdf') return <FaFilePdf className="file-type-icon pdf" />
    if (type.includes('word') || type.includes('document')) return <FaFileWord className="file-type-icon word" />
    if (type.includes('sheet') || type.includes('excel')) return <FaFileExcel className="file-type-icon excel" />
    return <FaFile className="file-type-icon default" />
  }

  const downloadFile = (file: FileData) => {
    const link = document.createElement('a')
    link.href = file.base64
    link.download = file.name
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  const handleSend = () => {
    if (!newComment.trim() && commentFiles.length === 0) return
    if (editingCommentId) {
      const updatedTask: NewTask = {
        ...task,
        comments: (task.comments || []).map(m =>
          m.id === editingCommentId ? { ...m, text: newComment.trim(), isEdited: true } : m
        )
      }
      onUpdateTask(updatedTask)
      setEditingCommentId(null)
    } else {
      const comment: TaskComment = {
        id: Date.now().toString(),
        authorLogin: currentUser.login,
        authorName: currentUser.fullName,
        text: newComment.trim(),
        createdAt: new Date().toLocaleString('az-AZ'),
        isEdited: false,
        files: commentFiles
      }
      onUpdateTask({ ...task, comments: [...(task.comments || []), comment] })
      setCommentFiles([])
    }
    setNewComment('')
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
    if (e.key === 'Escape') {
      setEditingCommentId(null)
      setNewComment('')
    }
  }

  const handleStartEdit = (m: TaskComment) => {
    setEditingCommentId(m.id)
    setNewComment(m.text)
  }

  const handleCommentFileAdd = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files
    if (!selectedFiles) return
    const newFiles: {name: string, base64: string, type: string}[] = []
    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i]
      if (file.size > 5 * 1024 * 1024) continue
      const reader = new FileReader()
      const base64 = await new Promise<string>((resolve) => {
        reader.onload = () => resolve(reader.result as string)
        reader.readAsDataURL(file)
      })
      newFiles.push({ name: file.name, base64, type: file.type })
    }
    setCommentFiles(prev => [...prev, ...newFiles])
    e.target.value = ''
  }

  const handleExecutionFileAdd = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files
    if (!selectedFiles) return
    const newFiles: {name: string, base64: string, type: string}[] = []
    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i]
      const reader = new FileReader()
      const base64 = await new Promise<string>((resolve) => {
        reader.onload = () => resolve(reader.result as string)
        reader.readAsDataURL(file)
      })
      newFiles.push({ name: file.name, base64, type: file.type })
    }
    setExecutionFiles(prev => [...prev, ...newFiles])
    e.target.value = ''
  }

  const handleTakeInProgress = () => {
    const updatedAssignees = task.assignees.map(s =>
      s.login === currentUser.login ? { ...s, status: 'icrada' as const } : s
    )
    onUpdateTask({ ...task, assignees: updatedAssignees })
  }

  const handleMarkExecuted = () => {
    setIsExecutionModalOpen(true)
  }

  const handleConfirmExecution = () => {
    const updatedAssignees = task.assignees.map(s =>
      s.login === currentUser.login ? { ...s, status: 'tamamlandi' as const, isCompleted: true } : s
    )
    if (executionFiles.length > 0) {
      const comment: TaskComment = {
        id: Date.now().toString(),
        authorLogin: currentUser.login,
        authorName: currentUser.fullName,
        text: 'İcra sənədləri əlavə edildi',
        createdAt: new Date().toLocaleString('az-AZ'),
        isEdited: false,
        files: executionFiles
      }
      onUpdateTask({ ...task, assignees: updatedAssignees, comments: [...(task.comments || []), comment] })
    } else {
      onUpdateTask({ ...task, assignees: updatedAssignees })
    }
    setIsExecutionModalOpen(false)
    setExecutionFiles([])
  }

  const visibleComments = (task.comments || []).filter(m => m.text !== 'İcra sənədləri əlavə edildi')

  return (
    <div className="detail-overlay" onClick={onClose}>
      <div className="detail-box" onClick={e => e.stopPropagation()}>

        <div className="detail-header">
          <h3>{task.title}</h3>
          <button className="detail-close" onClick={onClose}>
            <FaTimes />
          </button>
        </div>

        <div className="detail-columns">

          {/* SOL */}
          <div className="detail-left">
            <div className="detail-info-section">
              <div className="detail-row">
                <span className="detail-label">Tapşırığı verən:</span>
                <span className="detail-value">{task.creatorName}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Son tarix:</span>
                <span className="detail-value">{task.deadline}</span>
              </div>
              {task.note && (
                <div className="detail-row">
                  <span className="detail-label">Qeyd:</span>
                  <span className="detail-value">{task.note}</span>
                </div>
              )}
            </div>

            <div className="detail-section">
              <p className="detail-section-title">İcraçılar</p>
              <div className="detail-shexsler">
                {task.assignees.map(s => (
                  <div key={s.login} className={`detail-kvadrat status-${s.status || 'gozlenir'}`}>
                    {s.fullName}
                  </div>
                ))}
              </div>
            </div>

            {task.comments && task.comments.some(m => m.text === 'İcra sənədləri əlavə edildi') && (
              <div className="icra-senedler-box">
                <p className="icra-senedler-baslig">✓ İcra sənədləri</p>
                {task.comments
                  .filter(m => m.text === 'İcra sənədləri əlavə edildi')
                  .map((m, mi) => (
                    <div key={mi} className="icra-senedler-item">
                      <span className="icra-senedler-ad">{m.authorName}</span>
                      {m.files?.map((f, i) => (
                        <a key={i} href={f.base64} download={f.name} className="icra-senedler-fayl">
                          <FaPaperclip /> {f.name}
                        </a>
                      ))}
                    </div>
                  ))
                }
              </div>
            )}

            {task.files.length > 0 && (
              <div className="detail-section">
                <p className="detail-section-title">
                  <FaPaperclip style={{ marginRight: 6 }} />
                  Fayllar ({task.files.length})
                </p>
                <div className="detail-files">
                  {task.files.map((file, index) => (
                    <div key={index} className="detail-file-item">
                      <div className="detail-file-left">
                        {getFileIcon(file.type)}
                        <div className="detail-file-info">
                          <span className="detail-file-name">{file.name}</span>
                          <span className="detail-file-size">{formatFileSize(file.size)}</span>
                        </div>
                      </div>
                      <button className="detail-download-btn" onClick={() => downloadFile(file)}>
                        <FaDownload /> Yüklə
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {myStatus && !task.isCompleted && (
              <div className="detail-status-buttons">
                {(!myStatus.status || myStatus.status === 'gozlenir') && (
                  <button className="btn-icraya-gotur" onClick={handleTakeInProgress}>
                    İcraya götürdüm
                  </button>
                )}
                {myStatus.status === 'icrada' && (
                  <button className="btn-icra-etdim" onClick={handleMarkExecuted}>
                    İcra etdim
                  </button>
                )}
                {myStatus.status === 'tamamlandi' && (
                  <span className="tamamlandi-yazisi">✓ Siz icra etdiniz</span>
                )}
              </div>
            )}

            <div className="detail-close-wrapper">
              <button className="detail-close-btn" onClick={onClose}>
                Bağla
              </button>
            </div>
          </div>

          {/* SAĞ */}
          <div className="detail-right">
            <div className="detail-right-top">
              <p className="detail-section-title">Qeydlər</p>
              <div className="detail-mesajlar" ref={commentsContainerRef}>
                {visibleComments.length === 0 ? (
                  <p className="no-mesaj">Hələ qeyd yoxdur</p>
                ) : (
                  visibleComments.map(m => (
                    <div
                      key={m.id}
                      className={`mesaj-item ${m.authorLogin === currentUser.login ? 'oz-mesaj' : 'basqa-mesaj'}`}
                    >
                      <div className="mesaj-meta">
                        <span className="mesaj-ad">{m.authorName}</span>
                        <span className="mesaj-tarix">{m.createdAt}</span>
                      </div>
                      <div className="mesaj-bubble-wrapper">
                        <div className="mesaj-metn">
                          {m.text}
                          {m.files && m.files.length > 0 && (
                            <div className="mesaj-fayllar">
                              {m.files.map((f, i) => (
                                <div key={i} className="mesaj-fayl-goster">
                                  {f.type.startsWith('image/') ? (
                                    <img src={f.base64} alt={f.name} className="mesaj-sekil" />
                                  ) : (
                                    <a href={f.base64} download={f.name} className="mesaj-fayl-link">
                                      <FaPaperclip /> {f.name}
                                    </a>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        {m.authorLogin === currentUser.login && (
                          <span
                            className="mesaj-qelem-icon"
                            onClick={() => handleStartEdit(m)}
                            title="Redaktə et"
                          >✏️</span>
                        )}
                      </div>
                      {m.isEdited && (
                        <span className="mesaj-redakte-yazisi">redaktə olunub</span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="detail-right-bottom">
              {editingCommentId && (
                <div className="redakte-xəbərdarlıq">
                  <span>✏️ Redaktə rejimi</span>
                  <button onClick={() => { setEditingCommentId(null); setNewComment('') }}>
                    <FaTimes /> Ləğv et
                  </button>
                </div>
              )}

              {commentFiles.length > 0 && (
                <div className="mesaj-fayllar-preview">
                  {commentFiles.map((f, i) => (
                    <div key={i} className="mesaj-fayl-item">
                      {f.type.startsWith('image/') ? (
                        <img src={f.base64} alt={f.name} className="mesaj-fayl-img" />
                      ) : (
                        <span className="mesaj-fayl-ad">{f.name}</span>
                      )}
                      <button className="mesaj-fayl-sil" onClick={() => setCommentFiles(prev => prev.filter((_, idx) => idx !== i))}>
                        <FaTimes />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="mesaj-yazma">
                <textarea
                  value={newComment}
                  onChange={e => setNewComment(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={editingCommentId ? "Redaktə edin..." : "Qeyd yazın... (Enter ilə göndər)"}
                />
                {(myStatus || isCreator) && (
                  <label className="mesaj-fayl-btn" title="Fayl əlavə et">
                    <FaPaperclip />
                    <input
                      type="file"
                      multiple
                      accept="image/*,.pdf,.doc,.docx"
                      onChange={handleCommentFileAdd}
                      style={{ display: 'none' }}
                    />
                  </label>
                )}
                <button className="mesaj-gonder-btn" onClick={handleSend}>
                  {editingCommentId ? 'Yenilə' : 'Göndər'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {isExecutionModalOpen && (
          <div className="icra-modal-overlay" onClick={() => setIsExecutionModalOpen(false)}>
            <div className="icra-modal-box" onClick={e => e.stopPropagation()}>
              <h4 className="icra-modal-baslig">Tapşırığı icra etdiniz?</h4>
              <p className="icra-modal-metn">İstəsəniz icra sənədlərini əlavə edə bilərsiniz</p>
              <label className="icra-fayl-btn">
                <FaPaperclip /> Fayl əlavə et
                <input type="file" multiple onChange={handleExecutionFileAdd} style={{ display: 'none' }} />
              </label>
              {executionFiles.length > 0 && (
                <div className="icra-fayllar-list">
                  {executionFiles.map((f, i) => (
                    <div key={i} className="icra-fayl-item">
                      <span>{f.name}</span>
                      <button onClick={() => setExecutionFiles(prev => prev.filter((_, idx) => idx !== i))}>
                        <FaTimes />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="icra-modal-buttons">
                <button className="icra-legv-btn" onClick={() => { setIsExecutionModalOpen(false); setExecutionFiles([]) }}>
                  Ləğv et
                </button>
                <button className="icra-tedsiq-btn" onClick={handleConfirmExecution}>
                  Təsdiqləyin
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

export default TaskDetailModal