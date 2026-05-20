import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { collection, doc, getDoc, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';

const profileCache = new Map();

const fetchProfile = async (uid) => {
  if (profileCache.has(uid)) return profileCache.get(uid);
  const snapshot = await getDoc(doc(db, 'users', uid));
  if (!snapshot.exists()) return null;
  const data = { uid, ...snapshot.data() };
  profileCache.set(uid, data);
  return data;
};

const useChats = () => {
  const { currentUser } = useAuth();
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const unsubscribeRef = useRef(null);

  const hydrateChats = useCallback(
    async (docs) => {
      const hydrated = await Promise.all(
        docs.map(async (docSnap) => {
          const data = docSnap.data();
          const otherUid = (data.participants || []).find((id) => id !== currentUser?.uid);
          const otherProfile = otherUid ? await fetchProfile(otherUid) : null;
          return {
            id: docSnap.id,
            ...data,
            otherUid,
            otherProfile,
          };
        })
      );
      setChats(hydrated);
    },
    [currentUser?.uid]
  );

  useEffect(() => {
    if (!currentUser) {
      setChats([]);
      setLoading(false);
      if (unsubscribeRef.current) unsubscribeRef.current();
      return;
    }

    const chatsRef = collection(db, 'chats');
    const q = query(
      chatsRef,
      where('participants', 'array-contains', currentUser.uid),
      orderBy('lastUpdated', 'desc')
    );

    setLoading(true);
    unsubscribeRef.current = onSnapshot(
      q,
      async (snapshot) => {
        await hydrateChats(snapshot.docs);
        setLoading(false);
      },
      (error) => {
        console.error('useChats snapshot error', error);
        setLoading(false);
      }
    );

    return () => {
      if (unsubscribeRef.current) unsubscribeRef.current();
    };
  }, [currentUser, hydrateChats]);

  const derived = useMemo(
    () =>
      chats.map((chat) => ({
        ...chat,
        unread: chat.unreadCounts?.[currentUser?.uid] || 0,
        lastMessageAt: chat.lastUpdated?.toDate?.() || null,
      })),
    [chats, currentUser?.uid]
  );

  return { chats: derived, loading };
};

export default useChats;
