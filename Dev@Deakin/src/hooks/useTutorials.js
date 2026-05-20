import { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../lib/firebase';

const useTutorials = () => {
  const [tutorials, setTutorials] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const tutorialsRef = collection(db, 'tutorials');
    const q = query(tutorialsRef, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
        setTutorials(docs);
        setLoading(false);
      },
      (error) => {
        console.error('useTutorials snapshot error', error);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, []);

  return { tutorials, loading };
};

export default useTutorials;
