import React, { useEffect, useMemo, useRef } from 'react';
import clsx from 'clsx';

const MessageBubble = ({ message, isOwn }) => {
  const time = message.timestamp?.toDate?.()
    ? message.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : 'Sending…';

  return (
    <div className={clsx('max-w-[75%] rounded-2xl px-4 py-2 shadow-sm text-sm', isOwn ? 'bg-indigo-600 text-white ml-auto' : 'bg-white text-slate-700 border border-slate-100')}
    >
      <p className="whitespace-pre-wrap break-words">{message.text}</p>
      <div className={clsx('mt-1 text-[11px] opacity-70 flex justify-between items-center', isOwn ? 'text-indigo-100' : 'text-slate-400')}>
        <span>{time}</span>
        {isOwn && (
          <span>{message.readBy && Object.keys(message.readBy).length > 1 ? 'Read' : 'Sent'}</span>
        )}
      </div>
    </div>
  );
};

const ChatThread = ({ messages, currentUid, onLoadMore, reachedStart, typingUsers }) => {
  const listRef = useRef(null);

  useEffect(() => {
    if (!listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages.length]);

  const typingText = useMemo(() => {
    if (!typingUsers.length) return '';
    if (typingUsers.length === 1) return 'typing…';
    return 'multiple users typing…';
  }, [typingUsers]);

  return (
    <div className="flex flex-col h-full">
      <div className="flex-shrink-0 border-b border-slate-200 px-4 py-2">
        {!reachedStart && (
          <button
            type="button"
            onClick={onLoadMore}
            className="text-xs text-indigo-600 hover:text-indigo-700 font-semibold"
          >
            Load earlier messages
          </button>
        )}
      </div>
      <div ref={listRef} className="flex-1 overflow-y-auto space-y-3 px-4 py-4 bg-slate-50">
        {messages.map((message) => (
          <div key={message.id} className="flex">
            <MessageBubble message={message} isOwn={message.from === currentUid} />
          </div>
        ))}
      </div>
      {typingText && (
        <div className="px-4 py-2 text-xs text-slate-500">{typingText}</div>
      )}
    </div>
  );
};

export default ChatThread;
