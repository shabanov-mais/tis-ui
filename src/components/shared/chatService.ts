import { getToken } from '../../services/api'

const API_URL = import.meta.env.VITE_API_URL || 'http://10.206.156.142:5128/api'

export interface ChatMessage {
  id: string
  senderLogin: string
  senderName: string
  receiverLogin: string
  receiverName: string
  text: string
  createdAt: string
  createdAtIso: string
  isRead: boolean
  isDeleted?: boolean
  isEdited?: boolean
  replyToMessageId?: string
  replyToSenderName?: string
  replyToText?: string
  file?: { name: string; type: string; base64: string }
}

export interface Conversation {
  partnerLogin: string
  lastMessage: ChatMessage
  unreadCount: number
}

const request = async (endpoint: string, options: RequestInit = {}) => {
  const token = getToken()
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }
  const res = await fetch(`${API_URL}${endpoint}`, { ...options, headers })
  if (!res.ok) throw new Error(`Chat API error: ${res.status}`)
  if (res.status === 204) return null
  return res.json()
}

export const mapChatMessage = (dto: any): ChatMessage => ({
  id: (dto.Id || dto.id || '').toString(),
  senderLogin: dto.SenderLogin || dto.senderLogin || '',
  senderName: dto.SenderName || dto.senderName || '',
  receiverLogin: dto.ReceiverLogin || dto.receiverLogin || '',
  receiverName: dto.ReceiverName || dto.receiverName || '',
  text: dto.Text || dto.text || '',
  createdAtIso: dto.CreatedAt || dto.createdAt || new Date().toISOString(),
  createdAt: (dto.CreatedAt || dto.createdAt)
    ? new Date(dto.CreatedAt || dto.createdAt).toLocaleString('az-AZ')
    : new Date().toLocaleString('az-AZ'),
  isRead: dto.IsRead ?? dto.isRead ?? false,
  isDeleted: dto.IsDeleted ?? dto.isDeleted ?? false,
  isEdited: dto.IsEdited ?? dto.isEdited ?? false,
  replyToMessageId: dto.ReplyToMessageId || dto.replyToMessageId || undefined,
  replyToSenderName: dto.ReplyToSenderName || dto.replyToSenderName || undefined,
  replyToText: dto.ReplyToText || dto.replyToText || undefined,
  file: (dto.FileName || dto.fileName)
    ? { name: dto.FileName || dto.fileName, type: dto.FileType || dto.fileType || '', base64: dto.FileBase64 || dto.fileBase64 || '' }
    : undefined,
})

export const getMessages = async (_login1: string, login2: string): Promise<ChatMessage[]> => {
  const data = await request(`/chat/messages?with=${encodeURIComponent(login2)}`)
  return (data || []).map(mapChatMessage)
}

export const sendMessage = async (message: Omit<ChatMessage, 'id' | 'createdAt' | 'createdAtIso' | 'isRead'>): Promise<ChatMessage> => {
  const dto = {
    ReceiverLogin: message.receiverLogin,
    ReceiverName: message.receiverName,
    Text: message.text,
    FileName: message.file?.name ?? null,
    FileType: message.file?.type ?? null,
    FileBase64: message.file?.base64 ?? null,
    ReplyToMessageId: message.replyToMessageId ?? null,
  }
  const result = await request('/chat/messages', { method: 'POST', body: JSON.stringify(dto) })
  return mapChatMessage(result)
}

export const markAsRead = async (_currentLogin: string, senderLogin: string): Promise<void> => {
  await request(`/chat/messages/read?from=${encodeURIComponent(senderLogin)}`, { method: 'PATCH' })
}

export const deleteMessage = async (messageId: string): Promise<void> => {
  await request(`/chat/messages/${messageId}`, { method: 'DELETE' })
}

export const editMessage = async (messageId: string, text: string): Promise<void> => {
  await request(`/chat/messages/${messageId}`, { method: 'PATCH', body: JSON.stringify({ Text: text }) })
}

export const getUnreadCount = async (): Promise<number> => {
  const data = await request('/chat/unread')
  return data?.count ?? 0
}

export const getConversations = async (): Promise<Conversation[]> => {
  const data = await request('/chat/conversations')
  return (data || []).map((c: any) => ({
    partnerLogin: c.PartnerLogin || c.partnerLogin || '',
    lastMessage: mapChatMessage(c.LastMessage || c.lastMessage || {}),
    unreadCount: c.UnreadCount ?? c.unreadCount ?? 0,
  }))
}

export const heartbeat = async (): Promise<void> => {
  await request('/chat/heartbeat', { method: 'POST' })
}

export const getOnlineUsers = async (): Promise<Set<string>> => {
  const data = await request('/chat/online')
  return new Set<string>(data || [])
}
