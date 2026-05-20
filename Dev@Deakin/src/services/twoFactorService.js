const metaEnv = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};

const FUNCTIONS_BASE =
  metaEnv.VITE_FUNCTIONS_BASE_URL ||
  process.env.REACT_APP_FUNCTIONS_BASE_URL ||
  '';

const buildUrl = (path) => {
  if (!FUNCTIONS_BASE) {
    throw new Error('Set VITE_FUNCTIONS_BASE_URL/REACT_APP_FUNCTIONS_BASE_URL in .env to use 2FA.');
  }
  return `${FUNCTIONS_BASE}${path.startsWith('/') ? path : `/${path}`}`;
};

export const sendOtpEmail = async (user, isResend = false) => {
  const response = await fetch(buildUrl('/send-otp'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      isResend,
    }),
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || 'Failed to send OTP email.');
  }

  return response.json();
};

export const verifyOtpCode = async (user, otp) => {
  const response = await fetch(buildUrl('/verify-otp'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      uid: user.uid,
      otp,
    }),
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || 'Invalid or expired OTP.');
  }

  return response.json();
};

export const resetOtpState = () => true;
