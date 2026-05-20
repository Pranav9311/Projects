import React, { useMemo, useState } from 'react';
import useTwoFactor from '../../hooks/useTwoFactor';

const pad = (value) => value.toString().padStart(6, '0');

const TwoFactorModal = () => {
  const { otpRequired, error, setError, verifyOtp, resendOtp, isBusy, cooldownEndsAt } = useTwoFactor();
  const [otp, setOtp] = useState('');

  const cooldownSeconds = useMemo(() => {
    if (!cooldownEndsAt) return 0;
    return Math.max(Math.ceil((cooldownEndsAt - Date.now()) / 1000), 0);
  }, [cooldownEndsAt]);

  if (!otpRequired) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!otp || otp.length !== 6) {
      setError('Enter the 6-digit code.');
      return;
    }

    try {
      await verifyOtp(pad(otp));
      setOtp('');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/70 backdrop-blur">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8">
        <h2 className="text-2xl font-semibold text-slate-900 mb-2">Verify your login</h2>
        <p className="text-sm text-slate-500 mb-4">
          Check your email for a verification code. It expires in 5 minutes.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="otp" className="block text-sm font-medium text-slate-600 mb-1">
              One-time passcode
            </label>
            <input
              id="otp"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={otp}
              onChange={(e) => {
                setOtp(e.target.value.replace(/\D/g, '').slice(0, 6));
                setError('');
              }}
              className="w-full border border-slate-200 rounded-lg px-4 py-3 text-center text-lg tracking-[0.6em] focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="••••••"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2 text-sm text-red-600">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isBusy}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white font-semibold rounded-lg py-3 transition"
          >
            {isBusy ? 'Verifying…' : 'Verify'}
          </button>
        </form>

        <div className="mt-4 text-sm text-center text-slate-500">
          Didn&apos;t get the code?{' '}
          <button
            type="button"
            onClick={resendOtp}
            disabled={cooldownSeconds > 0 || isBusy}
            className="text-indigo-600 hover:text-indigo-700 disabled:text-indigo-300 font-semibold"
          >
            {cooldownSeconds > 0 ? `Resend in ${cooldownSeconds}s` : 'Resend code'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TwoFactorModal;
