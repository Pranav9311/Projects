import {
  collection,
  doc,
  getDoc,
  increment,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { db, storage } from '../lib/firebase';

export const uploadTutorial = async ({ currentUser, file, thumbnailBlob, metadata, onProgress }) => {
  if (!currentUser) throw new Error('Authentication required');
  if (!file) throw new Error('Video file is required');

  const tutorialsRef = collection(db, 'tutorials');
  const tutorialDoc = doc(tutorialsRef);
  const basePath = `tutorials/${currentUser.uid}/${tutorialDoc.id}`;
  const videoRef = ref(storage, `${basePath}/${file.name}`);
  const uploadTask = uploadBytesResumable(videoRef, file, {
    contentType: file.type,
    cacheControl: 'public,max-age=3600',
  });

  await new Promise((resolve, reject) => {
    uploadTask.on(
      'state_changed',
      (snapshot) => {
        const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
        onProgress?.(pct);
      },
      reject,
      resolve
    );
  });

  const videoURL = await getDownloadURL(uploadTask.snapshot.ref);

  let thumbnailURL = null;
  if (thumbnailBlob) {
    const thumbRef = ref(storage, `${basePath}/thumbnail.jpg`);
    const thumbTask = uploadBytesResumable(thumbRef, thumbnailBlob, {
      contentType: 'image/jpeg',
      cacheControl: 'public,max-age=3600',
    });
    await thumbTask;
    thumbnailURL = await getDownloadURL(thumbRef);
  }

  await setDoc(tutorialDoc, {
    title: metadata.title,
    description: metadata.description,
    tags: metadata.tags || [],
    uploaderUid: currentUser.uid,
    uploaderName: currentUser.displayName || currentUser.email,
    videoURL,
    thumbnailURL,
    createdAt: serverTimestamp(),
    views: 0,
    ratings: {
      total: 0,
      count: 0,
    },
  });

  return tutorialDoc.id;
};

export const recordView = async ({ tutorialId, uid }) => {
  const viewDoc = doc(db, 'tutorials', tutorialId, 'views', uid || 'anonymous');
  const tutorialDoc = doc(db, 'tutorials', tutorialId);

  const existing = await getDoc(viewDoc);
  if (existing.exists()) return;

  await setDoc(viewDoc, {
    viewedAt: serverTimestamp(),
  });

  await updateDoc(tutorialDoc, {
    views: increment(1),
  });
};

export const rateTutorial = async ({ tutorialId, uid, stars }) => {
  if (!uid) throw new Error('Authentication required');
  if (stars < 1 || stars > 5) throw new Error('Stars must be 1-5');

  const ratingDoc = doc(db, 'tutorials', tutorialId, 'ratings', uid);
  const tutorialDoc = doc(db, 'tutorials', tutorialId);
  const previous = await getDoc(ratingDoc);

  if (previous.exists()) {
    const priorStars = previous.data().stars;
    await updateDoc(ratingDoc, {
      stars,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(tutorialDoc, {
      'ratings.total': increment(stars - priorStars),
    });
  } else {
    await setDoc(ratingDoc, {
      stars,
      createdAt: serverTimestamp(),
    });
    await updateDoc(tutorialDoc, {
      'ratings.total': increment(stars),
      'ratings.count': increment(1),
    });
  }
};

export const getUserRating = async ({ tutorialId, uid }) => {
  if (!uid) return null;
  const ratingDoc = doc(db, 'tutorials', tutorialId, 'ratings', uid);
  const snapshot = await getDoc(ratingDoc);
  return snapshot.exists() ? snapshot.data() : null;
};

export const subscribeTutorial = (tutorialId, callback) => {
  const docRef = doc(db, 'tutorials', tutorialId);
  return onSnapshot(docRef, (snapshot) => {
    if (snapshot.exists()) {
      callback({ id: snapshot.id, ...snapshot.data() });
    } else {
      callback(null);
    }
  });
};

export default {
  uploadTutorial,
  recordView,
  rateTutorial,
  getUserRating,
  subscribeTutorial,
};
