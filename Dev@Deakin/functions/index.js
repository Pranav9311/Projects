const functions = require('firebase-functions');
const logger = functions.logger;
const admin = require('firebase-admin');
const bcrypt = require('bcryptjs');
const sgMail = require('@sendgrid/mail');

// Initialize Firebase Admin
if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

// SendGrid configuration
const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;
const SENDGRID_FROM_EMAIL = process.env.SENDGRID_FROM_EMAIL || 'no-reply@devdeakin.com';

if (SENDGRID_API_KEY) {
  sgMail.setApiKey(SENDGRID_API_KEY);
} else {
  logger.warn('SENDGRID_API_KEY not set. OTP emails will be logged only.');
}

// Constants
const OTP_EXPIRY_MINUTES = 5;
const MAX_ATTEMPTS = 5;
const OTP_LENGTH = 6;

/**
 * Generate a random 6-digit OTP
 */
const generateOtp = () => {
  const digits = '0123456789';
  let otp = '';
  for (let i = 0; i < OTP_LENGTH; i++) {
    otp += digits[Math.floor(Math.random() * digits.length)];
  }
  return otp;
};

/**
 * Hash OTP using bcrypt
 */
const hashOtp = async (otp) => {
  return bcrypt.hash(otp, 10);
};

/**
 * Verify OTP against hash
 */
const verifyOtpHash = async (otp, hash) => {
  return bcrypt.compare(otp, hash);
};

/**
 * Send OTP via email
 * POST /send-otp
 * Body: { uid, email, displayName?, isResend? }
 */
exports.sendOtp = functions.https.onRequest(async (req, res) => {
  // CORS headers
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).send('');
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { uid, email, displayName, isResend } = req.body || {};

  // Validate input
  if (!uid || !email) {
    res.status(400).json({ error: 'uid and email are required' });
    return;
  }

  try {
    // Generate OTP
    const otp = generateOtp();
    const hashedOtp = await hashOtp(otp);
    const expiresAt = admin.firestore.Timestamp.fromDate(
      new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000)
    );

    // Store OTP in Firestore
    await db.doc(`authOtps/${uid}`).set({
      uid,
      hashedOtp,
      expiresAt,
      attempts: 0,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      resendCount: admin.firestore.FieldValue.increment(isResend ? 1 : 0),
    });

    // Prepare email
    const userName = displayName || email.split('@')[0];
    const mailOptions = {
      to: email,
      from: SENDGRID_FROM_EMAIL,
      subject: 'DEV@Deakin - Your Verification Code',
      text: `Hi ${userName},\n\nYour verification code is: ${otp}\n\nThis code expires in ${OTP_EXPIRY_MINUTES} minutes.\n\nIf you didn't request this code, please ignore this email.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #4f46e5;">DEV@Deakin</h2>
          <p>Hi ${userName},</p>
          <p>Your verification code is:</p>
          <div style="background: #f3f4f6; padding: 20px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #1f2937; margin: 20px 0;">
            ${otp}
          </div>
          <p style="color: #6b7280;">This code expires in ${OTP_EXPIRY_MINUTES} minutes.</p>
          <p style="color: #9ca3af; font-size: 12px;">If you didn't request this code, please ignore this email.</p>
        </div>
      `,
    };

    // Send email
    if (SENDGRID_API_KEY) {
      await sgMail.send(mailOptions);
      logger.info(`OTP sent to ${email}`);
    } else {
      logger.info(`OTP for ${email}: ${otp} (SendGrid not configured)`);
    }

    res.json({ success: true, message: 'OTP sent successfully' });
  } catch (error) {
    logger.error('send-otp error:', error);
    res.status(500).json({ error: 'Failed to send OTP' });
  }
});

/**
 * Verify OTP
 * POST /verify-otp
 * Body: { uid, otp }
 */
exports.verifyOtp = functions.https.onRequest(async (req, res) => {
  // CORS headers
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).send('');
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { uid, otp } = req.body || {};

  // Validate input
  if (!uid || !otp) {
    res.status(400).json({ error: 'uid and otp are required' });
    return;
  }

  try {
    const otpDocRef = db.doc(`authOtps/${uid}`);
    const otpDoc = await otpDocRef.get();

    if (!otpDoc.exists) {
      res.status(400).json({ error: 'OTP not found or expired. Please request a new one.' });
      return;
    }

    const otpData = otpDoc.data();
    const now = admin.firestore.Timestamp.now();

    // Check expiry
    if (otpData.expiresAt.toMillis() < now.toMillis()) {
      await otpDocRef.delete();
      res.status(400).json({ error: 'OTP expired. Please request a new one.' });
      return;
    }

    // Check max attempts
    if (otpData.attempts >= MAX_ATTEMPTS) {
      await otpDocRef.delete();
      res.status(429).json({ error: 'Too many failed attempts. Please request a new OTP.' });
      return;
    }

    // Verify OTP
    const isValid = await verifyOtpHash(otp, otpData.hashedOtp);

    if (!isValid) {
      // Increment attempts
      await otpDocRef.update({
        attempts: admin.firestore.FieldValue.increment(1),
        lastAttemptAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      res.status(400).json({ error: `Incorrect code. ${MAX_ATTEMPTS - otpData.attempts - 1} attempts remaining.` });
      return;
    }

    // OTP is valid - clean up and update user
    await Promise.all([
      otpDocRef.delete(),
      db.doc(`users/${uid}`).set(
        {
          secondFactorVerified: true,
          secondFactorVerifiedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      ),
      db.collection('authOtpsLogs').add({
        uid,
        verifiedAt: admin.firestore.FieldValue.serverTimestamp(),
        success: true,
      }),
    ]);

    logger.info(`OTP verified successfully for uid: ${uid}`);
    res.json({ success: true, message: 'OTP verified successfully' });
  } catch (error) {
    logger.error('verify-otp error:', error);
    res.status(500).json({ error: 'Failed to verify OTP' });
  }
});
