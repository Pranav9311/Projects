import React, { useMemo, useState } from 'react';
import useChats from '../hooks/useChats';
import useMessages from '../hooks/useMessages';
import { useAuth } from '../contexts/AuthContext';
import ChatList from '../components/messages/ChatList';
import ChatThread from '../components/messages/ChatThread';
import MessageInput from '../components/messages/MessageInput';
import { startChatWithEmail } from '../services/messagingService';

const MessagesPage = () => {
  const { currentUser } = useAuth();
  const { chats, loading: chatsLoading } = useChats();
  const [selectedChat, setSelectedChat] = useState(null);
  const [searchEmail, setSearchEmail] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const chatId = selectedChat?.id || '';
  const { messages, typingUsers, loadMore, reachedStart, loading: messagesLoading } = useMessages(chatId);

  const sortedChats = useMemo(() => chats, [chats]);

  const handleSelectChat = (chat) => {
    setSelectedChat(chat);
    setError('');
  };

  const handleCreateChat = async (event) => {
    event.preventDefault();
    if (!searchEmail.trim()) return;
    try {
      setCreating(true);
      setError('');
      const { chatId: createdId, chat } = await startChatWithEmail(currentUser, searchEmail);
      const existing = sortedChats.find((c) => c.id === createdId);
      setSelectedChat(existing || chat);
      setSearchEmail('');
    } catch (err) {
      setError(err.message || 'Unable to start chat.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Messages</h1>
          <p className="text-sm text-slate-500">Chat privately with other DEV@Deakin members in real-time.</p>
        </div>
        <form onSubmit={handleCreateChat} className="flex items-center gap-2">
          <input
            type="email"
            value={searchEmail}
            onChange={(e) => setSearchEmail(e.target.value)}
            placeholder="Recipient email"
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            required
          />
          <button
            type="submit"
            disabled={creating}
            className="px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg disabled:bg-indigo-300"
          >
            {creating ? 'Creating…' : 'Start chat'}
          </button>
        </form>
      </div>

      {error && <div className="mb-4 text-sm text-red-600">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-1 bg-white border border-slate-200 rounded-xl shadow-sm h-[70vh] overflow-hidden">
          <div className="border-b border-slate-200 px-4 py-3 font-semibold text-sm text-slate-600">Chats</div>
          {chatsLoading ? (
            <div className="p-4 text-sm text-slate-500">Loading chats…</div>
          ) : (
            <ChatList chats={sortedChats} selectedChatId={chatId} onSelectChat={handleSelectChat} />
          )}
        </div>

        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl shadow-sm h-[70vh] overflow-hidden flex flex-col">
          {messagesLoading && !chatId ? (
            <div className="flex-1 flex items-center justify-center text-slate-400">Select a chat to view messages.</div>
          ) : chatId ? (
            <>
              <ChatThread
                messages={messages}
                currentUid={currentUser?.uid}
                onLoadMore={loadMore}
                reachedStart={reachedStart}
                typingUsers={typingUsers}
              />
              <MessageInput chatId={chatId} currentUser={currentUser} />
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-400">Select a chat to begin.</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessagesPage;
