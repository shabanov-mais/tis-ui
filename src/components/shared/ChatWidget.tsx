import { useState, useEffect, useRef } from "react";
import { usersAPI, mapUserDto, institutionsAPI, departmentsAPI, mapInstitutionDto, mapDepartmentDto, getRoleDisplayName } from "../../services/api";
import {
  FaComments,
  FaTimes,
  FaMinus,
  FaExpand,
  FaCompress,
  FaSearch,
  FaPaperPlane,
  FaArrowLeft,
  FaPaperclip,
  FaTrash,
  FaCheck,
  FaCheckDouble,
  FaCircle,
  FaPencilAlt,
  FaReply,
} from "react-icons/fa";
import {
  getMessages,
  sendMessage,
  markAsRead,
  deleteMessage,
  editMessage,
  getUnreadCount,
  getConversations,
  getOnlineUsers,
  mapChatMessage,
} from "./chatService";
import type { ChatMessage, Conversation } from "./chatService";
import {
  onRealtimeEvent,
  onRealtimeReconnect,
  type ChatMessageChangedPayload,
} from "../../services/realtime";
import { appAlert } from "../../services/dialogService";
import { stripTaskMarkerSuffix } from "../../services/notificationMessage";
import "./ChatWidget.css";

interface User {
  login: string;
  password: string;
  role: string;
  fullName: string;
  companyId?: string;
  departmentId?: string;
  rank?: string;
  position?: string;
}

interface ChatWidgetProps {
  currentUser: User;
  hidden?: boolean;
}

type ChatView = "closed" | "list" | "chat";
type ChatSize = "normal" | "minimized" | "maximized";

function ChatWidget({ currentUser, hidden }: ChatWidgetProps) {
  const [view, setView] = useState<ChatView>("closed");
  const [size, setSize] = useState<ChatSize>("normal");
  const [search, setSearch] = useState("");
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [unreadTotal, setUnreadTotal] = useState(0);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  const [institutions, setInstitutions] = useState<{ id: string; name: string }[]>([]);
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Widget (FAB / minimized bar) sürüklənə bilər; vəziyyət yadda saxlanılmır —
  // refresh-də default (sağ aşağı) vəziyyətə qayıdır.
  const [widgetPos, setWidgetPos] = useState<{ x: number; y: number } | null>(null);
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    width: number;
    height: number;
    lastX: number;
    lastY: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const [isDraggingWidget, setIsDraggingWidget] = useState(false);

  const clampWidgetPos = (x: number, y: number, width: number, height: number) => ({
    x: Math.min(Math.max(0, x), Math.max(0, window.innerWidth - width)),
    y: Math.min(Math.max(0, y), Math.max(0, window.innerHeight - height)),
  });

  const handleWidgetDragStart = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: rect.left,
      origY: rect.top,
      width: rect.width,
      height: rect.height,
      lastX: rect.left,
      lastY: rect.top,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleWidgetDragMove = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragStateRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
    drag.moved = true;
    setIsDraggingWidget(true);
    const next = clampWidgetPos(drag.origX + dx, drag.origY + dy, drag.width, drag.height);
    drag.lastX = next.x;
    drag.lastY = next.y;
    setWidgetPos(next);
  };

  const handleWidgetDragEnd = () => {
    const drag = dragStateRef.current;
    dragStateRef.current = null;
    setIsDraggingWidget(false);
    if (drag?.moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    }
  };

  const consumeWidgetClick = () => {
    if (!suppressClickRef.current) return false;
    suppressClickRef.current = false;
    return true;
  };

  useEffect(() => {
    const onResize = () => {
      setWidgetPos((prev) => {
        if (!prev) return prev;
        const clamped = clampWidgetPos(prev.x, prev.y, 140, 56);
        return clamped.x === prev.x && clamped.y === prev.y ? prev : clamped;
      });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  const msgInputRef = useRef<HTMLInputElement>(null);

  // Presence artıq hub connection-ı ilə saxlanılır (heartbeat polling-i
  // aradan qaldırıldı); siyahı PresenceChanged hadisəsi ilə yenilənir.

  useEffect(() => {
    usersAPI.getAll().then((data: any[]) => {
      setAllUsers(
        (data || []).map(mapUserDto).filter(
          (u: any) => u.login !== currentUser.login,
        ) as User[],
      );
    }).catch(() => setAllUsers([]));

    institutionsAPI.getAll().then((data: any[]) => {
      setInstitutions((data || []).map(mapInstitutionDto).map((m: any) => ({ id: m.id, name: m.name })));
    }).catch(() => {});

    departmentsAPI.getAll().then((data: any[]) => {
      setDepartments((data || []).map(mapDepartmentDto).map((b: any) => ({ id: b.id, name: b.name })));
    }).catch(() => {});
  }, [currentUser.login]);

  // Realtime: unread sayı + söhbətlər ilkin yükləmədə alınır, sonra
  // ChatMessageChanged / PresenceChanged hadisələri ilə yenilənir.
  useEffect(() => {
    const update = async () => {
      try {
        const [count, convs, online] = await Promise.all([getUnreadCount(), getConversations(), getOnlineUsers()])
        setUnreadTotal(count)
        setConversations(convs)
        setOnlineUsers(online)
      } catch { /* ignore */ }
    }
    update()

    const offChat = onRealtimeEvent("ChatMessageChanged", () => {
      void update()
    })
    const offPresence = onRealtimeEvent("PresenceChanged", (logins: string[]) => {
      if (Array.isArray(logins)) setOnlineUsers(new Set(logins))
    })
    const offReconnect = onRealtimeReconnect(() => {
      void update()
    })

    return () => {
      offChat()
      offPresence()
      offReconnect()
    }
  }, [currentUser.login]);

  // Mesajlar: ilkin yükləmə REST ilə, yeniləri ChatMessageChanged push-u ilə.
  // Göndərən tərəf də hadisəni alır (digər cihazlar), ona görə id ilə dedupe vacibdir.
  useEffect(() => {
    if (!selectedUser) return;
    const partnerLogin = selectedUser.login;
    const update = async () => {
      try {
        const msgs = await getMessages(currentUser.login, partnerLogin)
        setMessages(msgs)
        await markAsRead(currentUser.login, partnerLogin)
      } catch { /* ignore */ }
    };
    update();

    const offChat = onRealtimeEvent("ChatMessageChanged", (payload: ChatMessageChangedPayload) => {
      if (payload.action === "read") {
        // Müxbir mənim mesajlarımı oxudu
        if (payload.fromLogin === partnerLogin) {
          setMessages((prev) =>
            prev.map((m) => (m.senderLogin === currentUser.login ? { ...m, isRead: true } : m)),
          );
        }
        return;
      }

      if (!payload.message) return;
      const incoming = mapChatMessage(payload.message);
      const belongsToOpenChat =
        (incoming.senderLogin === partnerLogin && incoming.receiverLogin === currentUser.login) ||
        (incoming.senderLogin === currentUser.login && incoming.receiverLogin === partnerLogin);
      if (!belongsToOpenChat) return;

      setMessages((prev) => {
        const existingIndex = prev.findIndex((m) => m.id === incoming.id);
        if (existingIndex >= 0) {
          const next = [...prev];
          next[existingIndex] = incoming;
          return next;
        }
        return [...prev, incoming];
      });

      // Açıq söhbətdə gələn mesajı oxunmuş işarələ (polling əvvəllər bunu edirdi)
      if (incoming.senderLogin === partnerLogin) {
        void markAsRead(currentUser.login, partnerLogin).catch(() => {});
      }
    });

    const offReconnect = onRealtimeReconnect(() => {
      void update();
    });

    return () => {
      offChat();
      offReconnect();
    };
  }, [selectedUser, currentUser.login]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const filteredUsers = allUsers.filter((u) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      u.fullName.toLowerCase().includes(q) ||
      u.login.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q)
    );
  });

  const getUsersWithChats = () => {
    return conversations
      .map((conv) => ({
        user: allUsers.find((u) => u.login === conv.partnerLogin),
        lastMsg: conv.lastMessage,
        unread: conv.unreadCount,
      }))
      .filter((item): item is { user: User; lastMsg: ChatMessage; unread: number } => !!item.user)
      .sort((a, b) => new Date(b.lastMsg.createdAtIso).getTime() - new Date(a.lastMsg.createdAtIso).getTime());
  };

  const getUnreadFromConvs = (partnerLogin: string): number =>
    conversations.find((c) => c.partnerLogin === partnerLogin)?.unreadCount ?? 0;

  const handleSend = async () => {
    if (!newMessage.trim() || !selectedUser) return;

    if (editingMsgId) {
      try {
        await editMessage(editingMsgId, newMessage.trim())
        const msgs = await getMessages(currentUser.login, selectedUser.login)
        setMessages(msgs)
        setEditingMsgId(null)
        setNewMessage("")
      } catch { /* ignore */ }
    } else {
      try {
        await sendMessage({
          senderLogin: currentUser.login,
          senderName: currentUser.fullName,
          receiverLogin: selectedUser.login,
          receiverName: selectedUser.fullName,
          text: newMessage.trim(),
          replyToMessageId: replyingTo?.id,
        })
        setNewMessage("")
        setReplyingTo(null)
        const msgs = await getMessages(currentUser.login, selectedUser.login)
        setMessages(msgs)
      } catch { /* ignore */ }
    }
  };

  const handleStartEdit = (msg: ChatMessage) => {
    setEditingMsgId(msg.id);
    setReplyingTo(null);
    setNewMessage(msg.text);
    setTimeout(() => msgInputRef.current?.focus(), 50);
  };

  const handleReply = (msg: ChatMessage) => {
    setEditingMsgId(null);
    setReplyingTo(msg);
    setNewMessage("");
    setTimeout(() => msgInputRef.current?.focus(), 50);
  };

  const handleCancelEdit = () => {
    setEditingMsgId(null);
    setNewMessage("");
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedUser) return;
    if (file.size > 2 * 1024 * 1024) {
      void appAlert("Fayl 2MB-dan böyükdür");
      return;
    }
    const base64 = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsDataURL(file);
    });
    try {
      await sendMessage({
        senderLogin: currentUser.login,
        senderName: currentUser.fullName,
        receiverLogin: selectedUser.login,
        receiverName: selectedUser.fullName,
        text: `📎 ${file.name}`,
        replyToMessageId: replyingTo?.id,
        file: { name: file.name, type: file.type, base64 },
      })
      setReplyingTo(null);
      e.target.value = "";
      const msgs = await getMessages(currentUser.login, selectedUser.login)
      setMessages(msgs)
    } catch { /* ignore */ }
  };

  const handleDelete = async (msgId: string) => {
    try {
      await deleteMessage(msgId)
      setMessages((prev) => prev.filter((m) => m.id !== msgId))
    } catch { /* ignore */ }
  };

  const getCompanyName = (companyId?: string) =>
    !companyId ? "" : institutions.find((m) => m.id === companyId)?.name ?? "";

  const getDepartmentName = (departmentId?: string) =>
    !departmentId ? "" : departments.find((b) => b.id === departmentId)?.name ?? "";

  const getUserLine1 = (user: User) => {
    const parts = [getRoleDisplayName(user.role)];
    if (user.rank) parts.push(user.rank);
    if (user.position) parts.push(user.position);
    return parts.join(" • ");
  };

  const getUserLine2 = (user: User) => {
    const parts = [];
    const company = getCompanyName(user.companyId);
    const department = getDepartmentName(user.departmentId);
    if (company) parts.push(company);
    if (department) parts.push(department);
    return parts.join(" • ");
  };

  const openChat = async (user: User) => {
    setSelectedUser(user);
    setReplyingTo(null);
    setEditingMsgId(null);
    setNewMessage("");
    setView("chat");
    try { await markAsRead(currentUser.login, user.login) } catch { /* ignore */ }
  };

  if (view === "closed") {
    if (hidden) return null;
    return (
      <div
        className={`chat-fab${isDraggingWidget ? " dragging" : ""}`}
        style={
          widgetPos
            ? { left: widgetPos.x, top: widgetPos.y, right: "auto", bottom: "auto" }
            : undefined
        }
        onPointerDown={handleWidgetDragStart}
        onPointerMove={handleWidgetDragMove}
        onPointerUp={handleWidgetDragEnd}
        onPointerCancel={handleWidgetDragEnd}
        onClick={() => {
          if (!consumeWidgetClick()) setView("list");
        }}
      >
        <FaComments />
        {unreadTotal > 0 && <span className="chat-fab-badge">{unreadTotal}</span>}
      </div>
    );
  }

  if (size === "minimized") {
    return (
      <div
        className={`chat-minimized${isDraggingWidget ? " dragging" : ""}`}
        style={
          widgetPos
            ? { left: widgetPos.x, top: widgetPos.y, right: "auto", bottom: "auto" }
            : undefined
        }
        onPointerDown={handleWidgetDragStart}
        onPointerMove={handleWidgetDragMove}
        onPointerUp={handleWidgetDragEnd}
        onPointerCancel={handleWidgetDragEnd}
        onClick={() => {
          if (!consumeWidgetClick()) setSize("normal");
        }}
      >
        <FaComments style={{ marginRight: 8 }} />
        <span>Chat</span>
        {unreadTotal > 0 && <span className="chat-min-badge">{unreadTotal}</span>}
        <button
          className="chat-min-close"
          onClick={(e) => {
            e.stopPropagation();
            if (consumeWidgetClick()) return;
            setView("closed");
            setSize("normal");
          }}
        >
          <FaTimes />
        </button>
      </div>
    );
  }

  return (
    <div className={`chat-widget ${size === "maximized" ? "chat-maximized" : "chat-normal"}`}>
      {/* BAŞLIQ */}
      <div className="chat-header">
        <div className="chat-header-left">
          {view === "chat" && (
            <button
              className="chat-back-btn"
              onClick={() => {
                setView("list");
                setSelectedUser(null);
                setEditingMsgId(null);
                setReplyingTo(null);
                setNewMessage("");
              }}
            >
              <FaArrowLeft />
            </button>
          )}
          {view === "chat" && selectedUser ? (
            <div className="chat-header-user">
              <span className="chat-header-name">{selectedUser.fullName}</span>
              <span className="chat-header-status">
                {onlineUsers.has(selectedUser.login) ? (
                  <><FaCircle className="online-dot" /> Online</>
                ) : (
                  <><FaCircle className="offline-dot" /> Offline</>
                )}
              </span>
            </div>
          ) : (
            <span className="chat-header-title">💬 Chat</span>
          )}
        </div>
        <div className="chat-header-btns">
          <button onClick={() => setSize("minimized")} title="Kiçilt"><FaMinus /></button>
          <button
            onClick={() => setSize(size === "maximized" ? "normal" : "maximized")}
            title={size === "maximized" ? "Normal" : "Tam ekran"}
          >
            {size === "maximized" ? <FaCompress /> : <FaExpand />}
          </button>
          <button
            onClick={() => { setView("closed"); setSize("normal"); setSelectedUser(null); setEditingMsgId(null); setReplyingTo(null); setNewMessage(""); }}
            title="Bağla"
          >
            <FaTimes />
          </button>
        </div>
      </div>

      {/* İSTİFADƏÇİ SİYAHISI */}
      {view === "list" && (
        <div className="chat-body">
          <div className="chat-search">
            <FaSearch className="chat-search-icon" />
            <input
              type="text"
              placeholder="Ad Soyad axtar..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="chat-user-list">
            {!search.trim() && getUsersWithChats().length > 0 && (
              <>
                <p className="chat-section-title">Son yazışmalar</p>
                {getUsersWithChats().map(({ user, lastMsg, unread }) => (
                  <div key={user.login} className="chat-user-item" onClick={() => openChat(user)}>
                    <div className="chat-user-avatar">
                      {user.fullName.charAt(0).toUpperCase()}
                      <span className={`chat-user-dot ${onlineUsers.has(user.login) ? "online" : "offline"}`} />
                    </div>
                    <div className="chat-user-info">
                      <span className="chat-user-name">{user.fullName}</span>
                      <span className="chat-user-meta">{getUserLine1(user)}</span>
                      {getUserLine2(user) && <span className="chat-user-meta">{getUserLine2(user)}</span>}
                      <span className="chat-user-last">{stripTaskMarkerSuffix(lastMsg?.text ?? "")}</span>
                    </div>
                    {unread > 0 && <span className="chat-user-unread">{unread}</span>}
                  </div>
                ))}
              </>
            )}

            {search.trim() && (
              <>
                <p className="chat-section-title">Axtarış nəticəsi</p>
                {filteredUsers.length === 0 ? (
                  <p className="chat-empty">İstifadəçi tapılmadı</p>
                ) : (
                  filteredUsers.map((user) => (
                    <div key={user.login} className="chat-user-item" onClick={() => openChat(user)}>
                      <div className="chat-user-avatar">
                        {user.fullName.charAt(0).toUpperCase()}
                        <span className={`chat-user-dot ${onlineUsers.has(user.login) ? "online" : "offline"}`} />
                      </div>
                      <div className="chat-user-info">
                        <span className="chat-user-name">{user.fullName}</span>
                        <span className="chat-user-meta">{getUserLine1(user)}</span>
                        {getUserLine2(user) && <span className="chat-user-meta">{getUserLine2(user)}</span>}
                      </div>
                      {getUnreadFromConvs(user.login) > 0 && (
                        <span className="chat-user-unread">{getUnreadFromConvs(user.login)}</span>
                      )}
                    </div>
                  ))
                )}
              </>
            )}

            {!search.trim() && getUsersWithChats().length === 0 && (
              <p className="chat-empty">Hələ yazışma yoxdur. Axtarışdan istifadəçi tapın.</p>
            )}
          </div>
        </div>
      )}

      {/* MESAJLAŞMA */}
      {view === "chat" && selectedUser && (
        <>
          <div className="chat-messages">
            {messages.length === 0 ? (
              <p className="chat-empty">Hələ mesaj yoxdur. İlk mesajı göndər!</p>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`chat-msg ${msg.senderLogin === currentUser.login ? "chat-msg-mine" : "chat-msg-other"}`}
                >
                  {msg.replyToMessageId && (
                    <div className="chat-msg-reply-quote">
                      <span className="chat-msg-reply-sender">
                        {msg.replyToSenderName || "Cavab verilən mesaj"}
                      </span>
                      <span className="chat-msg-reply-text">
                        {msg.replyToText || "Mesaj mətni yoxdur"}
                      </span>
                    </div>
                  )}
                  {msg.file && msg.file.type.startsWith("image/") ? (
                    <img src={msg.file.base64} alt={msg.file.name} className="chat-msg-img" />
                  ) : msg.file ? (
                    <a href={msg.file.base64} download={msg.file.name} className="chat-msg-file">
                      📎 {msg.file.name}
                    </a>
                  ) : (
                    <div className="chat-msg-metn-row">
                      <span className="chat-msg-text">
                        {stripTaskMarkerSuffix(msg.text)}
                        {msg.isEdited && <span className="chat-msg-redakte"> ✎</span>}
                      </span>
                      {msg.senderLogin === currentUser.login && (
                        <button
                          className="chat-msg-edit-btn"
                          onClick={() => handleStartEdit(msg)}
                          title="Redaktə et"
                        >
                          <FaPencilAlt />
                        </button>
                      )}
                    </div>
                  )}
                  <div className="chat-msg-footer">
                    <span className="chat-msg-time">{msg.createdAt}</span>
                    <button
                      className="chat-msg-reply-btn"
                      onClick={() => handleReply(msg)}
                      title="Cavablandır"
                      aria-label="Mesaja cavab yaz"
                    >
                      <FaReply />
                    </button>
                    {msg.senderLogin === currentUser.login && (
                      <>
                        {msg.isRead ? (
                          <FaCheckDouble className="chat-msg-read" />
                        ) : (
                          <FaCheck className="chat-msg-unread" />
                        )}
                        <button className="chat-msg-del" onClick={() => handleDelete(msg.id)}>
                          <FaTrash />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* INPUT */}
          <div className={`chat-input-bar${editingMsgId ? " editing" : replyingTo ? " replying" : ""}`}>
            {editingMsgId && (
              <div className="chat-edit-indicator">
                <span>✎ Redaktə rejimi</span>
                <button onClick={handleCancelEdit}><FaTimes /></button>
              </div>
            )}
            {replyingTo && (
              <div className="chat-reply-indicator">
                <div className="chat-reply-preview">
                  <span>Cavab: {replyingTo.senderName}</span>
                  <span>{stripTaskMarkerSuffix(replyingTo.text || replyingTo.file?.name || "Fayl")}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setReplyingTo(null)}
                  title="Cavabı ləğv et"
                  aria-label="Cavabı ləğv et"
                >
                  <FaTimes />
                </button>
              </div>
            )}
            <div className="chat-input-row">
              {!editingMsgId && (
                <>
                  <button className="chat-attach-btn" onClick={() => fileInputRef.current?.click()}>
                    <FaPaperclip />
                  </button>
                  <input ref={fileInputRef} type="file" style={{ display: "none" }} onChange={handleFileSelect} />
                </>
              )}
              <input
                ref={msgInputRef}
                type="text"
                className="chat-input"
                placeholder={editingMsgId ? "Mesajı düzəldin..." : "Mesaj yazın..."}
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSend();
                  if (e.key === "Escape" && editingMsgId) handleCancelEdit();
                }}
              />
              <button className="chat-send-btn" onClick={handleSend}>
                <FaPaperPlane />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default ChatWidget;
