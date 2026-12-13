import { logsAPI } from '../../services/api'

export type ActivityLogType =
  | 'login'
  | 'user_created'
  | 'credentials_changed'
  | 'user_updated'
  | 'user_deleted'
  | 'task_completed'
  | 'task_status_changed'
  | 'task_commented'
  | 'subtask_changed'
  | 'task_created'
  | 'task_updated'
  | 'task_deleted'
  | 'announcement_sent'
  | 'announcement_deleted'
  | 'institution_created'
  | 'institution_updated'
  | 'institution_deleted'
  | 'department_created'
  | 'department_updated'
  | 'department_deleted'
  | 'chat_message_sent'
  | 'chat_message_updated'
  | 'chat_message_deleted'
  | 'note_created'
  | 'note_updated'
  | 'note_deleted'

export interface LogItem {
  id: string
  type: ActivityLogType
  fullName: string
  login: string
  description: string
  createdAt: string
}

export const addLog = (
  type: LogItem['type'],
  _fullName: string,
  _login: string,
  description: string
) => {
  logsAPI.create({ type, description }).catch(() => {})
}
