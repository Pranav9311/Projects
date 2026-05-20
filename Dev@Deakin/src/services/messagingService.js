import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import sanitizeMessage from '../utils/sanitizeMessage';

const sortParticipants = (uidA, uidB) => (uidA < uidB ? [uidA, uidB] : [uidB, uidA]);

const ensureChat = async (currentUser, otherUser) => {
  const [uidA, uidB] = sortParticipants(currentUser.uid, otherUser.uid);
  const chatId = `${uidA}_${uidB}`;
  const chatRef = doc(db, 'chats', chatId);
  const chatSnap = await getDoc(chatRef);

  if (!chatSnap.exists()) {
    await setDoc(chatRef, {
      participants: [uidA, uidB],
      participantProfiles: {
        [uidA]: {
          displayName: currentUser.displayName || currentUser.email,
          avatarURL: currentUser.photoURL || null,
          email: currentUser.email,
        },
        [uidB]: {
          displayName: otherUser.displayName || otherUser.email,
          avatarURL: otherUser.photoURL || null,
          email: otherUser.email,
        },
      },
      unreadCounts: {
        [uidA]: 0,
        [uidB]: 0,
      },
      createdAt: serverTimestamp(),
      lastUpdated: serverTimestamp(),
    });
  }

  return { chatId, chatRef };
};

export const startChatWithEmail = async (currentUser, email) => {
  if (!currentUser) throw new Error('Must be logged in to start a chat');
  if (!email) throw new Error('Recipient email required');

  const trimmedEmail = email.trim().toLowerCase();
  const usersCollection = collection(db, 'users');
  const q = query(usersCollection, where('email', '==', trimmedEmail), limit(1));
  const results = await getDocs(q);

  if (results.empty) {
    throw new Error('Recipient not found. Ask them to register.');
  }

  const userDoc = results.docs[0];
  const otherUserProfile = { uid: userDoc.id, ...userDoc.data() };

  if (otherUserProfile.uid === currentUser.uid) throw new Error('Cannot message yourself');

  const { chatId, chatRef } = await ensureChat(currentUser, otherUserProfile);
  const chatSnap = await getDoc(chatRef);
  const chatData = chatSnap.data();

  return {
    chatId,
    chat: {
      id: chatId,
      ...chatData,
      otherUid: otherUserProfile.uid,
      otherProfile: otherUserProfile,
    },
  };
};

export const sendMessage = async (chatId, currentUser, rawText) => {
  if (!chatId) throw new Error('chatId required');
  if (!currentUser?.uid) throw new Error('Authentication required');
  const cleaned = sanitizeMessage(rawText);
  if (!cleaned.trim()) throw new Error('Message cannot be empty');

  const chatRef = doc(db, 'chats', chatId);
  const chatSnap = await getDoc(chatRef);
  if (!chatSnap.exists()) throw new Error('Chat no longer exists');

  const chatData = chatSnap.data();
  const participants = chatData.participants || [];
  const otherUid = participants.find((uid) => uid !== currentUser.uid);

  const messageRef = collection(chatRef, 'messages');
  const messagePayload = {
    from: currentUser.uid,
    text: cleaned,
    timestamp: serverTimestamp(),
    readBy: {
      [currentUser.uid]: true,
    },
    delivered: true,
  };

  await addDoc(messageRef, messagePayload);

  const updates = {
    lastUpdated: serverTimestamp(),
    lastMessage: cleaned,
    lastMessageFrom: currentUser.uid,
    [`unreadCounts.${currentUser.uid}`]: 0,
  };

  if (otherUid) {
    const currentUnread = chatData.unreadCounts?.[otherUid] || 0;
    updates[`unreadCounts.${otherUid}`] = currentUnread + 1;
  }

  await updateDoc(chatRef, updates);
};

export const markMessagesRead = async (chatId, uid, messages = []) => {
  if (!chatId || !uid) return;
  const chatRef = doc(db, 'chats', chatId);
  const batch = writeBatch(db);

  messages.forEach((message) => {
    if (!message?.id) return;
    if (message.readBy?.[uid]) return;
    const messageRef = doc(db, 'chats', chatId, 'messages', message.id);
    batch.update(messageRef, {
      [`readBy.${uid}`]: true,
    });
  });

  batch.update(chatRef, {
    [`unreadCounts.${uid}`]: 0,
  });

  await batch.commit();
};

export const registerTyping = async (chatId, uid, typing) => {
  if (!chatId || !uid) return;
  const typingRef = doc(db, 'chats', chatId, 'typing', uid);
  await setDoc(typingRef, {
    typing: Boolean(typing),
    updatedAt: serverTimestamp(),
  });
};

export const sendAttachmentPlaceholder = async () => {
  throw new Error('Attachment sending not implemented yet. Coming soon!');
};
