import React, { useEffect, useState } from 'react';
import { sendMessage, registerTyping } from '../../services/messagingService';

const MessageInput = ({ chatId, currentUser }) => {
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const handleBeforeUnload = () => {
      if (!chatId || !currentUser) return;
      registerTyping(chatId, currentUser.uid, false);
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [chatId, currentUser]);

  const handleTyping = async (value) => {
    setMessage(value);
    if (!chatId || !currentUser) return;
    registerTyping(chatId, currentUser.uid, Boolean(value));
  };

  const handleSend = async (event) => {
    event.preventDefault();
    if (!chatId || !currentUser || !message.trim()) return;
    try {
      setSending(true);
      await sendMessage(chatId, currentUser, message);
      setMessage('');
      await registerTyping(chatId, currentUser.uid, false);
    } catch (err) {
      console.error('Failed to send message', err);
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={handleSend} className="border-t border-slate-200 bg-white px-4 py-3">
      <div className="flex items-end gap-3">
        <textarea
          value={message}
          onChange={(e) => handleTyping(e.target.value)}
          rows={1}
          placeholder="Type a message"
          className="flex-1 resize-none rounded-xl border border-slate-200 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <button
          type="submit"
          disabled={sending || !message.trim()}
          className="px-5 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold disabled:bg-indigo-300"
        >
          {sending ? 'Sending…' : 'Send'}
        </button>
      </div>
    </form>
  );
};

export default MessageInput;
