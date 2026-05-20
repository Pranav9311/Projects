import React from 'react';
import clsx from 'clsx';

const ChatList = ({ chats, selectedChatId, onSelectChat }) => {
  if (!chats.length) {
    return (
      <div className="p-6 text-center text-slate-500">
        No conversations yet — start chatting by selecting a contact.
      </div>
    );
  }

  return (
    <ul className="divide-y divide-slate-200">
      {chats.map((chat) => (
        <li
          key={chat.id}
          tabIndex={0}
          onClick={() => onSelectChat(chat)}
          onKeyDown={(event) => event.key === 'Enter' && onSelectChat(chat)}
          className={clsx(
            'px-4 py-3 cursor-pointer hover:bg-indigo-50 focus:bg-indigo-50 focus:outline-none transition',
            selectedChatId === chat.id ? 'bg-indigo-100' : 'bg-white'
          )}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-slate-800">
                {chat?.otherProfile?.displayName || chat?.otherProfile?.email || 'Unknown user'}
              </p>
              <p className="text-sm text-slate-500 truncate max-w-[200px]">
                {chat.lastMessage || 'Say hello!'}
              </p>
            </div>
            {chat.unread > 0 && (
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-semibold">
                {chat.unread}
              </span>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
};

export default ChatList;
