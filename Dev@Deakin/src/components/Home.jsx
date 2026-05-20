import React, { useMemo, useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';

const Home = () => {
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const { isPremium, userProfile } = useAuth();
  const premiumBanner = useMemo(() => userProfile?.preferences?.bannerText, [userProfile]);
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        
        // Fetch user data from Firestore
        try {
          const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
          if (userDoc.exists()) {
            setUserData(userDoc.data());
          }
        } catch (error) {
          console.error('Error fetching user data:', error);
        }
      } else {
        navigate('/login');
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  if (!user || !userData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">DEV@Deakin</h1>
              {isPremium && (
                <p className="text-sm text-indigo-600 mt-1">Premium workspace active</p>
              )}
            </div>
            <button
              onClick={handleLogout}
              className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
            >
              Logout
            </button>
          </div>
        </div>
      </header>
      
      <main className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        <div className={`rounded-lg shadow-md p-6 ${isPremium ? 'bg-gradient-to-br from-indigo-50 to-slate-50 border border-indigo-100' : 'bg-white'}`}>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Welcome to DEV@Deakin!
          </h2>
          
          <div className="space-y-2">
            <p className="text-gray-700">
              <strong>Name:</strong> {userData.firstName} {userData.lastName}
            </p>
            <p className="text-gray-700">
              <strong>Email:</strong> {userData.email}
            </p>
            <p className="text-gray-700">
              <strong>Member since:</strong> {new Date(userData.createdAt).toLocaleDateString()}
            </p>
          </div>
          
          <div className={`${isPremium ? 'mt-6 p-5 rounded-xl border border-indigo-100 bg-white/80 shadow-inner' : 'mt-6 p-4 bg-blue-50 rounded-lg'}`}>
            <p className={`${isPremium ? 'text-indigo-700 font-medium' : 'text-blue-800'}`}>
              {isPremium && premiumBanner
                ? premiumBanner
                : 'You have successfully logged into your DEV@Deakin account. This is your home page where you can access all the features of the platform.'}
            </p>
          </div>
        </div>

        <section className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <header className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Featured Articles</h3>
              <p className="text-sm text-slate-500">Catch up on in-depth tutorials and insights from the community.</p>
            </div>
            <Link
              to="/articles"
              className="inline-flex items-center text-indigo-600 font-semibold hover:text-indigo-700 transition-colors"
            >
              See all articles →
            </Link>
          </header>
          <p className="text-sm text-slate-500">Highlights coming soon.</p>
        </section>
      </main>
    </div>
  );
};

export default Home;