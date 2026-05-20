import { useCallback, useEffect, useRef, useState } from 'react';
import {
  collection,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  startAfter,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { markMessagesRead } from '../services/messagingService';

const DEFAULT_PAGE_SIZE = 50;

const useMessages = (chatId, { pageSize = DEFAULT_PAGE_SIZE } = {}) => {
  const { currentUser } = useAuth();
  const [messages, setMessages] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [reachedStart, setReachedStart] = useState(false);
  const oldestSnapshotRef = useRef(null);
  const unsubscribeRef = useRef(null);
  const typingUnsubRef = useRef(null);

  useEffect(() => {
    if (!chatId) {
      setMessages([]);
      setTypingUsers([]);
      setReachedStart(false);
      oldestSnapshotRef.current = null;
      if (unsubscribeRef.current) unsubscribeRef.current();
      if (typingUnsubRef.current) typingUnsubRef.current();
      return;
    }

    const messagesRef = collection(db, 'chats', chatId, 'messages');
    const q = query(messagesRef, orderBy('timestamp', 'desc'), limit(pageSize));
    setLoading(true);

    unsubscribeRef.current = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
        if (docs.length) {
          oldestSnapshotRef.current = snapshot.docs[snapshot.docs.length - 1];
        }
        const ordered = docs.slice().reverse();
        setMessages(ordered);
        setLoading(false);

        if (currentUser) {
          markMessagesRead(chatId, currentUser.uid, ordered).catch((err) =>
            console.error('Failed to mark messages read', err)
          );
        }
      },
      (error) => {
        console.error('useMessages snapshot error', error);
        setLoading(false);
      }
    );

    const typingRef = query(collection(db, 'chats', chatId, 'typing'), where('typing', '==', true));
    typingUnsubRef.current = onSnapshot(
      typingRef,
      (snapshot) => {
        const users = snapshot.docs
          .map((docSnap) => docSnap.id)
          .filter((uid) => uid !== currentUser?.uid);
        setTypingUsers(users);
      },
      (err) => console.error('Typing listener error', err)
    );

    return () => {
      if (unsubscribeRef.current) unsubscribeRef.current();
      if (typingUnsubRef.current) typingUnsubRef.current();
      setTypingUsers([]);
    };
  }, [chatId, currentUser, pageSize]);

  const loadMore = useCallback(async () => {
    if (!chatId || reachedStart || !oldestSnapshotRef.current) return;
    const messagesRef = collection(db, 'chats', chatId, 'messages');
    const q = query(
      messagesRef,
      orderBy('timestamp', 'desc'),
      startAfter(oldestSnapshotRef.current),
      limit(pageSize)
    );

    setLoading(true);
    try {
      const snapshot = await getDocs(q);
      const docs = snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
      if (!docs.length) {
        setReachedStart(true);
        return;
      }
      oldestSnapshotRef.current = snapshot.docs[snapshot.docs.length - 1];
      setMessages((prev) => [...docs.slice().reverse(), ...prev]);
    } catch (error) {
      console.error('loadMore fetch error', error);
    } finally {
      setLoading(false);
    }
  }, [chatId, pageSize, reachedStart]);

  return { messages, typingUsers, loadMore, reachedStart, loading };
};

export default useMessages;
