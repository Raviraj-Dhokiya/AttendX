const QRCode = require('qrcode');
const { v4: uuidv4 } = require('uuid');
const AttendanceSession = require('../models/AttendanceSession');

/**
 * Generate a QR code as base64 data URL from session token
 * QR contains ONLY the sessionId + current QR token (not attendance data)
 */
const generateQRCodeImage = async (sessionId, qrToken) => {
  const payload = JSON.stringify({ sessionId, token: qrToken });

  const qrDataUrl = await QRCode.toDataURL(payload, {
    errorCorrectionLevel: 'M',
    type: 'image/png',
    quality: 0.95,
    margin: 2,
    color: { dark: '#1e293b', light: '#ffffff' },
    width: 300,
  });

  return qrDataUrl;
};

/**
 * Rotate the QR token for an active session (called every 60 seconds)
 */
const rotateSessionQR = async (sessionId) => {
  const newToken = uuidv4();
  const expiresAt = new Date(Date.now() + 60 * 1000);

  const session = await AttendanceSession.findOneAndUpdate(
    { sessionId, active: true },
    { currentQRToken: newToken, qrExpiresAt: expiresAt },
    { new: true }
  );

  if (!session) return null;

  const qrImage = await generateQRCodeImage(session.sessionId, newToken);
  return { session, qrImage, newToken, expiresAt };
};

/**
 * Validate if a QR token is valid for a session
 */
const validateQRToken = async (sessionId, token) => {
  const session = await AttendanceSession.findOne({ sessionId, active: true });

  if (!session) {
    return { valid: false, message: 'Session not found or already closed. Please ask your faculty to check if the session is still active.' };
  }

  if (session.currentQRToken !== token) {
    return { valid: false, message: 'QR code has expired or been refreshed. Please scan the latest QR code displayed on the screen.' };
  }

  // Add 10-second grace period for network latency and processing time
  const gracePeriodMs = 10 * 1000;
  const expiryWithGrace = new Date(session.qrExpiresAt.getTime() + gracePeriodMs);
  if (new Date() > expiryWithGrace) {
    return { valid: false, message: 'QR code has expired. Please scan the latest QR code.' };
  }

  return { valid: true, session };
};

module.exports = { generateQRCodeImage, rotateSessionQR, validateQRToken };
