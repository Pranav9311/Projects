import {
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp,
  doc,
  updateDoc,
  deleteDoc,
  where,
  limit as fbLimit
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';

const getCollectionRef = (name) => collection(db, name);

// Article Operations

export const createArticle = async (articleData) => {
  try {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('You must be logged in to create an article');
    }
    
    const docRef = await addDoc(getCollectionRef('articles'), {
      ...articleData,
      userId: user.uid,
      userEmail: user.email,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      likes: 0,
      comments: []
    });
    return { success: true, id: docRef.id };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const getArticles = async (pageLimit = 10) => {
  try {
    const q = query(
      getCollectionRef('articles'),
      orderBy('createdAt', 'desc'),
      fbLimit(pageLimit)
    );
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error getting articles:', error);
    return [];
  }
};

// Question Operations

export const createQuestion = async (questionData) => {
  try {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('You must be logged in to create a question');
    }
    
    const docRef = await addDoc(getCollectionRef('questions'), {
      ...questionData,
      userId: user.uid,
      userEmail: user.email,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      answers: [],
      votes: 0,
      views: 0
    });
    return { success: true, id: docRef.id };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const getQuestions = async (pageLimit = 10) => {
  try {
    const q = query(
      getCollectionRef('questions'),
      orderBy('createdAt', 'desc'),
      fbLimit(pageLimit)
    );
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error getting questions:', error);
    return [];
  }
};

// Common Operations

export const updateDocument = async (collectionName, docId, data) => {
  try {
    const docRef = doc(db, collectionName, docId);
    await updateDoc(docRef, {
      ...data,
      updatedAt: serverTimestamp()
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

export const deleteDocument = async (collectionName, docId) => {
  try {
    const docRef = doc(db, collectionName, docId);
    await deleteDoc(docRef);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// Backwards-compatible helpers expected by CreatePostPage
export const saveArticle = async (payload) => {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('You must be logged in to create an article');
  }
  
  const docRef = await addDoc(getCollectionRef('articles'), {
    ...payload,
    userId: user.uid,
    userEmail: user.email,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
};

export const saveQuestion = async (payload) => {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('You must be logged in to create a question');
  }
  
  const docRef = await addDoc(getCollectionRef('questions'), {
    ...payload,
    userId: user.uid,
    userEmail: user.email,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
};

export const fetchPosts = async () => {
  const [questionSnapshot, articleSnapshot] = await Promise.all([
    getDocs(query(getCollectionRef('questions'), orderBy('createdAt', 'desc'))),
    getDocs(query(getCollectionRef('articles'), orderBy('createdAt', 'desc'))),
  ]);

  const questions = questionSnapshot.docs.map((doc) => ({
    id: doc.id,
    type: 'question',
    ...doc.data(),
  }));

  const articles = articleSnapshot.docs.map((doc) => ({
    id: doc.id,
    type: 'article',
    ...doc.data(),
  }));

  return [...questions, ...articles].sort((a, b) => {
    const aTime = a.createdAt?.seconds ?? 0;
    const bTime = b.createdAt?.seconds ?? 0;
    return bTime - aTime;
  });
};
