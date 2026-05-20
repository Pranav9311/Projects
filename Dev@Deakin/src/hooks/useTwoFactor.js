import { useContext } from 'react';
import TwoFactorContext from '../contexts/TwoFactorContext';

const useTwoFactor = () => {
  const ctx = useContext(TwoFactorContext);
  if (!ctx) {
    throw new Error('useTwoFactor must be used within TwoFactorProvider');
  }
  return ctx;
};

export default useTwoFactor;
