import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { sendOtpEmail, verifyOtpCode, resetOtpState } from '../services/twoFactorService';

const TwoFactorContext = createContext();

export const TwoFactorProvider = ({ children }) => {
  const { currentUser, userProfile, refreshUserProfile } = useAuth();
  const [otpRequired, setOtpRequired] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');
  const [cooldownEndsAt, setCooldownEndsAt] = useState(null);
  const hasRequested = useRef(false);

  const evaluateRequirement = useCallback(() => {
    if (!currentUser) {
      setOtpRequired(false);
      hasRequested.current = false;
      return;
    }
    setOtpRequired(!userProfile?.secondFactorVerified);
  }, [currentUser, userProfile?.secondFactorVerified]);

  useEffect(() => {
    evaluateRequirement();
  }, [evaluateRequirement]);

  useEffect(() => {
    if (!currentUser || !otpRequired || hasRequested.current) return;
    (async () => {
      try {
        setIsBusy(true);
        await sendOtpEmail(currentUser, false);
        hasRequested.current = true;
        setError('');
      } catch (err) {
        console.error('Failed to send OTP email', err);
        setError(err.message || 'Unable to send OTP email. Try again.');
      } finally {
        setIsBusy(false);
      }
    })();
  }, [currentUser, otpRequired]);

  useEffect(() => {
    if (!cooldownEndsAt) return undefined;
    const interval = setInterval(() => {
      if (Date.now() >= cooldownEndsAt) {
        setCooldownEndsAt(null);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [cooldownEndsAt]);

  const resendOtp = useCallback(async () => {
    if (!currentUser) return;
    if (cooldownEndsAt && cooldownEndsAt > Date.now()) return;
    try {
      setIsBusy(true);
      await sendOtpEmail(currentUser, true);
      setCooldownEndsAt(Date.now() + 60 * 1000);
      setError('');
    } catch (err) {
      console.error('OTP resend failed', err);
      setError(err.message || 'Unable to resend OTP right now.');
    } finally {
      setIsBusy(false);
    }
  }, [currentUser, cooldownEndsAt]);

  const verifyOtp = useCallback(
    async (code) => {
      if (!currentUser) throw new Error('No authenticated user');
      try {
        setIsBusy(true);
        await verifyOtpCode(currentUser, code);
        await refreshUserProfile();
        setOtpRequired(false);
        setError('');
        hasRequested.current = false;
      } catch (err) {
        setError(err.message || 'Invalid OTP. Try again.');
        throw err;
      } finally {
        setIsBusy(false);
      }
    },
    [currentUser, refreshUserProfile]
  );

  const resetState = useCallback(() => {
    setOtpRequired(false);
    setIsBusy(false);
    setError('');
    setCooldownEndsAt(null);
    hasRequested.current = false;
    resetOtpState();
  }, []);

  useEffect(() => {
    if (!currentUser) {
      resetState();
    }
  }, [currentUser, resetState]);

  const value = useMemo(
    () => ({
      otpRequired,
      isBusy,
      error,
      setError,
      cooldownEndsAt,
      resendOtp,
      verifyOtp,
      resetState,
    }),
    [otpRequired, isBusy, error, resendOtp, verifyOtp, resetState, cooldownEndsAt]
  );

  return <TwoFactorContext.Provider value={value}>{children}</TwoFactorContext.Provider>;
};

export const useTwoFactor = () => {
  const ctx = useContext(TwoFactorContext);
  if (!ctx) throw new Error('useTwoFactor must be used within TwoFactorProvider');
  return ctx;
};

export default TwoFactorContext;
