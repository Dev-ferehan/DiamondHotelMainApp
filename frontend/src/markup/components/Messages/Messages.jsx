import React, { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import styles from "./messages.module.css";
import avatar from "../../../assets/img/profile-icon.png" ;
import {
  getMessagesBetweenUsersService,
  messagesService,
  sendMessageService,
} from "../../../services/Messages.service.js";

const readStoredUserId = () => {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    return user.id || user.user_id || null;
  } catch {
    return null;
  }
};

const getApiError = (error, fallback) =>
  error.response?.data?.message || error.message || fallback;

function Messages() {
  const currentUserId = readStoredUserId();
  const [selectedUser, setSelectedUser] = useState(null);
  const [newMessageText, setNewMessageText] = useState("");
  const [sidebarSearch, setSidebarSearch] = useState("");
  const [conversations, setConversations] = useState([]);
  const [allMessages, setAllMessages] = useState({});
  const [showMobileChat, setShowMobileChat] = useState(false);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [sending, setSending] = useState(false);
  const [conversationError, setConversationError] = useState("");
  const [messagesError, setMessagesError] = useState("");
  const [sendError, setSendError] = useState("");
  const messagesEndRef = useRef(null);

  useEffect(() => {
    let active = true;
    let timeoutId;

    const refreshConversations = async () => {
      try {
        const response = await messagesService();
        if (!active) return;
        const nextConversations =
          Array.isArray(response) ? response : [];
        setConversations(nextConversations);
        setSelectedUser((current) => {
          if (!current) return nextConversations[0] || null;
          return (
            nextConversations.find(
              (conversation) =>
                String(conversation.user_id) === String(current.user_id),
            ) || current
          );
        });
        setConversationError("");
      } catch (requestError) {
        if (active) {
          setConversationError(
            getApiError(requestError, "Conversations could not be loaded."),
          );
        }
      } finally {
        if (active) setLoadingConversations(false);
        if (active) timeoutId = window.setTimeout(refreshConversations, 4000);
      }
    };

    refreshConversations();
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, []);

  const selectedUserId = selectedUser?.user_id;

  useEffect(() => {
    if (!selectedUserId) return undefined;

    let active = true;
    let timeoutId;
    const refreshMessages = async () => {
      try {
        const response = await getMessagesBetweenUsersService(selectedUserId);
        if (!active) return;
        const nextMessages = Array.isArray(response) ? response : [];
        setAllMessages((previous) => {
          const existing = previous[selectedUserId] || [];
          const messagesById = new Map(
            existing.map((message) => [String(message.id), message]),
          );
          nextMessages.forEach((message) => {
            const id = String(message.id);
            messagesById.set(id, { ...messagesById.get(id), ...message });
          });
          const mergedMessages = [...messagesById.values()].sort((first, second) => {
            const timeDifference =
              new Date(first.created_at).getTime() -
              new Date(second.created_at).getTime();
            return Number.isNaN(timeDifference) || timeDifference === 0 ?
                Number(first.id) - Number(second.id)
              : timeDifference;
          });
          const unchanged =
            existing.length === mergedMessages.length &&
            existing.every((message, index) =>
              Object.keys(mergedMessages[index]).every(
                (key) => message[key] === mergedMessages[index][key],
              ),
            );
          return unchanged ? previous : {
            ...previous,
            [selectedUserId]: mergedMessages,
          };
        });
        setMessagesError("");
      } catch (requestError) {
        if (active) {
          setMessagesError(
            getApiError(requestError, "Messages could not be loaded."),
          );
        }
      } finally {
        if (active) timeoutId = window.setTimeout(refreshMessages, 2500);
      }
    };

    refreshMessages();
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [selectedUserId]);

  const currentMessages =
    selectedUserId ? allMessages[selectedUserId] || [] : [];
  const hasLoadedSelectedThread =
    selectedUserId != null &&
    Object.prototype.hasOwnProperty.call(allMessages, selectedUserId);
  const lastMessageId = currentMessages.at(-1)?.id;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [selectedUserId, currentMessages.length, lastMessageId]);

  const handleSelectUser = (conversation) => {
    setSelectedUser(conversation);
    setMessagesError("");
    setShowMobileChat(true);
  };

  const handleSendMessage = async (event) => {
    event.preventDefault();
    const text = newMessageText.trim();
    if (!text || !selectedUserId || sending) return;

    setSending(true);
    setSendError("");
    try {
      const response = await sendMessageService(selectedUserId, text);
      const sentMessage = response;
      if (!sentMessage?.id) {
        throw new Error("The server did not confirm the sent message.");
      }

      setAllMessages((previous) => {
        const existing = previous[selectedUserId] || [];
        return {
          ...previous,
          [selectedUserId]:
            existing.some((message) => message.id === sentMessage.id) ? existing
            : [...existing, sentMessage],
        };
      });
      setConversations((previous) => {
        const currentConversation =
          previous.find(
            (item) => String(item.user_id) === String(selectedUserId),
          ) || selectedUser;
        const updatedConversation = {
          ...currentConversation,
          last_message: text,
          last_message_time: sentMessage.created_at,
          unread_count: 0,
        };
        return [
          updatedConversation,
          ...previous.filter(
            (item) => String(item.user_id) !== String(selectedUserId),
          ),
        ];
      });
      setSelectedUser((current) =>
        current && String(current.user_id) === String(selectedUserId) ?
          {
            ...current,
            last_message: text,
            last_message_time: sentMessage.created_at,
          }
        : current,
      );
      setNewMessageText((current) =>
        current === newMessageText ? "" : current,
      );
    } catch (requestError) {
      setSendError(getApiError(requestError, "Message could not be sent."));
    } finally {
      setSending(false);
    }
  };

  const formatTime = (value) => {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat(undefined, {
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  const filteredConversations = conversations.filter((conversation) =>
    conversation.full_name?.toLowerCase().includes(sidebarSearch.toLowerCase()),
  );

  return (
    <div className={styles["content-area"]}>
      <h1 className="admin-page-title m-3">Messages</h1>

      <div className="p-3 flex-grow-1 d-flex flex-column">
        <div className={styles["chat-card"]}>
          <div className={styles["chat-row"]}>
            <aside
              className={`col-12 col-lg-4 ${styles["chat-sidebar"]} p-3 ${
                showMobileChat ? styles["hide-on-mobile"] : ""
              }`}
              aria-label="Conversations"
            >
              <div className="d-flex gap-2 mb-3">
                <input
                  type="search"
                  className={`form-control ${styles["search-box"]}`}
                  placeholder="Search name or chat..."
                  value={sidebarSearch}
                  onChange={(event) => setSidebarSearch(event.target.value)}
                  aria-label="Search conversations"
                />
              </div>

              <div className={styles["chat-list"]}>
                {conversationError ?
                  <div className="text-center p-3 text-danger" role="alert">
                    {conversationError}
                  </div>
                : loadingConversations && conversations.length === 0 ?
                  <div className="text-center p-3 text-muted" role="status">
                    Loading conversations...
                  </div>
                : filteredConversations.length === 0 ?
                  <div className="text-center p-3 text-muted">
                    No conversations found.
                  </div>
                : filteredConversations.map((conversation) => {
                    const isActive =
                      String(selectedUserId) === String(conversation.user_id);
                    return (
                      <button
                        type="button"
                        key={conversation.user_id}
                        className={`${styles["chat-item"]} ${
                          isActive ? styles["active"] : ""
                        } d-flex align-items-center gap-2 w-100 text-start`}
                        onClick={() => handleSelectUser(conversation)}
                        aria-pressed={isActive}
                      >
                        <img
                          src= {avatar}
                          className={styles.avatar}
                          alt=""
                        />
                        <span className={`flex-grow-1 ${styles.minWidthZero}`}>
                          <span className="d-flex justify-content-between gap-2">
                            <span className="fw-bold text-truncate">
                              {conversation.full_name}
                            </span>
                            <small className="text-muted">
                              {formatTime(conversation.last_message_time)}
                            </small>
                          </span>
                          <span className="d-flex justify-content-between align-items-center gap-2 mt-1">
                            <small className="text-muted text-truncate">
                              {conversation.last_message ||
                                "Start a conversation"}
                            </small>
                            {Number(conversation.unread_count) > 0 && (
                              <span className={styles["badge-unread"]}>
                                {conversation.unread_count}
                              </span>
                            )}
                          </span>
                        </span>
                      </button>
                    );
                  })
                }
              </div>
            </aside>

            <section
              className={`col-12 col-lg-8 ${styles["chat-main"]} ${
                !showMobileChat ? styles["hide-on-mobile"] : ""
              }`}
              aria-label="Chat messages"
            >
              {selectedUser ?
                <>
                  <header className="p-3 border-bottom d-flex justify-content-between align-items-center">
                    <div
                      className={`d-flex align-items-center gap-2 ${styles.minWidthZero}`}
                    >
                      <button
                        type="button"
                        className="btn btn-sm btn-light d-lg-none me-2"
                        onClick={() => setShowMobileChat(false)}
                        aria-label="Back to conversations"
                      >
                        <i className="bi bi-arrow-left" aria-hidden="true" />
                      </button>
                      <img
                        src={avatar}
                        className={styles.avatar}
                        alt=""
                      />
                      <div className={styles.minWidthZero}>
                        <h2 className="admin-section-title text-truncate">
                          {selectedUser.full_name}
                        </h2>
                        <small className="text-muted">Conversation</small>
                      </div>
                    </div>
                  </header>

                  <div className={styles["chat-messages"]} aria-live="polite">
                    {messagesError ?
                      <div className="text-center p-4 text-danger" role="alert">
                        {messagesError}
                      </div>
                    : !hasLoadedSelectedThread && currentMessages.length === 0 ?
                      <div className="text-center p-4 text-muted" role="status">
                        Loading messages...
                      </div>
                    : currentMessages.length === 0 ?
                      <div className="text-center p-4 text-muted">
                        No messages yet. Say hello!
                      </div>
                    : currentMessages.map((message) => {
                        const isOutgoing =
                          String(message.sender_id) === String(currentUserId);
                        return (
                          <div
                            key={message.id}
                            className={`${styles["message-row"]} ${
                              isOutgoing ? styles.outgoing : styles.incoming
                            }`}
                          >
                            {!isOutgoing && (
                              <img
                                src={
                                  selectedUser.avatar || "/default-avatar.png"
                                }
                                className={styles.avatar}
                                style={{ width: 30, height: 30 }}
                                alt=""
                              />
                            )}
                            <div className={styles.minWidthZero}>
                              <div className={styles.bubble}>
                                {message.subject && (
                                  <div className="fw-semibold mb-1">
                                    {message.subject}
                                  </div>
                                )}
                                {message.message_text || message.message}
                              </div>
                              <div
                                className={`${styles["msg-time"]} ${isOutgoing ? "text-end" : ""}`}
                              >
                                {formatTime(message.created_at)}
                                {message.status && ` · ${message.status}`}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    }
                    <div ref={messagesEndRef} />
                  </div>

                  <div className={styles["chat-footer"]}>
                    {sendError && (
                      <div className="small text-danger mb-2" role="alert">
                        {sendError}
                      </div>
                    )}
                    <form
                      onSubmit={handleSendMessage}
                      className="d-flex align-items-center gap-2"
                    >
                      <input
                        type="text"
                        className={`form-control ${styles["chat-input"]}`}
                        placeholder="Type a message..."
                        value={newMessageText}
                        onChange={(event) =>
                          setNewMessageText(event.target.value)
                        }
                        maxLength={5000}
                        aria-label="Message text"
                      />
                      <button
                        type="submit"
                        className={`btn ${styles["btn-send"]}`}
                        disabled={!newMessageText.trim() || sending}
                        aria-label={
                          sending ? "Sending message" : "Send message"
                        }
                      >
                        {sending ?
                          <span
                            className="spinner-border spinner-border-sm"
                            aria-hidden="true"
                          />
                        : <Send size={18} strokeWidth={2.5} aria-hidden="true" />}
                      </button>
                    </form>
                  </div>
                </>
              : <div className="d-flex justify-content-center align-items-center h-100 text-muted">
                  <p>Select a conversation to start chatting.</p>
                </div>
              }
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Messages;
