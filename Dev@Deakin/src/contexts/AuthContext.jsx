import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { auth } from '../lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { getUserProfile, updateUserProfile } from '../services/authService';

const AuthContext = createContext();

const defaultPreferences = {
  theme: 'default',
  bannerText: 'Welcome to DEV@Deakin!',
};

const availableThemes = ['default', 'midnight', 'ocean'];

const withProfileDefaults = (profile) => {
  if (!profile) return null;
  const preferences = {
    ...defaultPreferences,
    ...(profile.preferences || {}),
  };

  return {
    ...profile,
    isPremium: Boolean(profile.isPremium),
    premiumSince: profile.premiumSince || null,
    secondFactorVerified: Boolean(profile.secondFactorVerified),
    preferences,
  };
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const applyProfile = useCallback((profile) => {
    setUserProfile(withProfileDefaults(profile));
  }, []);

  const refreshUserProfile = useCallback(async () => {
    const user = auth.currentUser;
    if (!user) {
      setUserProfile(null);
      return null;
    }

    try {
      const profile = await getUserProfile(user.uid);
      applyProfile(profile);
      return profile;
    } catch (err) {
      console.error('AuthContext: failed to refresh user profile:', err);
      setUserProfile(null);
      return null;
    }
  }, [applyProfile]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      try {
        if (user) {
          await refreshUserProfile();
        } else {
          setUserProfile(null);
        }
      } finally {
        setLoading(false);
      }
    });

    // Cleanup subscription
    return () => unsubscribe();
  }, []);

  const updateProfile = useCallback(
    async (updates) => {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('Cannot update profile without an authenticated user');
      }

      await updateUserProfile(user.uid, updates);
      await refreshUserProfile();
    },
    [refreshUserProfile]
  );

  const value = useMemo(
    () => ({
      currentUser,
      userProfile,
      isPremium: Boolean(userProfile?.isPremium),
      isAuthenticated: !!currentUser,
      secondFactorVerified: Boolean(userProfile?.secondFactorVerified),
      loading,
      refreshUserProfile,
      updateProfile,
    }),
    [currentUser, userProfile, loading, updateProfile, refreshUserProfile]
  );

  useEffect(() => {
    if (typeof document === 'undefined') {
      return undefined;
    }

    const body = document.body;
    const themeName = userProfile?.preferences?.theme || defaultPreferences.theme;
    const className = `theme-${themeName}`;

    availableThemes.forEach((theme) => {
      body.classList.remove(`theme-${theme}`);
    });
    body.classList.add(className);

    return () => {
      body.classList.remove(className);
    };
  }, [userProfile?.preferences?.theme]);

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
