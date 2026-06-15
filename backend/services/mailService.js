const nodemailer = require('nodemailer');

let transporterInstance = null;

const createTransporter = async () => {
  if (transporterInstance) return transporterInstance;

  let user = process.env.SMTP_USER;
  let pass = process.env.SMTP_PASS;
  let host = process.env.SMTP_HOST || 'smtp.ethereal.email';
  let port = parseInt(process.env.SMTP_PORT, 10) || 587;
  let secure = process.env.SMTP_SECURE === 'true';

  if (!user || !pass) {
    console.log('✉️  No SMTP credentials in .env. Requesting Ethereal test account...');
    try {
      const testAccount = await nodemailer.createTestAccount();
      user = testAccount.user;
      pass = testAccount.pass;
      host = 'smtp.ethereal.email';
      port = 587;
      secure = false;
      console.log('✉️  Generated Ethereal Test SMTP credentials successfully:');
      console.log(`   User: ${user}`);
      console.log(`   Pass: ${pass}`);
    } catch (err) {
      console.error('❌ Ethereal test account generation failed:', err.message);
    }
  }

  transporterInstance = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass,
    },
  });

  return transporterInstance;
};

/**
 * Sends a registration verification email containing a 6-digit OTP code
 * @param {string} email Receiver email
 * @param {string} name Receiver user name
 * @param {string} otp 6-digit verification code
 * @returns {Promise<string|null>} Message preview URL if using Ethereal, or null
 */
const sendVerificationEmail = async (email, name, otp) => {
  try {
    const transporter = await createTransporter();
    const info = await transporter.sendMail({
      from: '"AttendX Support" <noreply@attendx.com>',
      to: email,
      subject: 'AttendX - Verify your email address',
      text: `Hello ${name},\n\nThank you for registering at AttendX. Please verify your email using the following One-Time Password (OTP):\n\n${otp}\n\nThis code will expire in 10 minutes.\n\nBest regards,\nAttendX Team`,
      html: `
        <div style="font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff; color: #1e293b;">
          <div style="text-align: center; margin-bottom: 24px;">
            <div style="display: inline-block; background-color: #2563eb; width: 48px; height: 48px; border-radius: 12px; line-height: 48px; text-align: center; color: #ffffff; font-size: 20px; font-weight: bold; margin-bottom: 12px;">AX</div>
            <h2 style="color: #0f172a; margin: 0; font-size: 22px; font-weight: 800; tracking: -0.5px;">Verify Your AttendX Account</h2>
          </div>
          <p style="font-size: 15px; line-height: 1.5; color: #334155;">Hello <strong>${name}</strong>,</p>
          <p style="font-size: 15px; line-height: 1.5; color: #334155;">Thank you for joining AttendX! To complete your registration and activate your account, please enter the following One-Time Password (OTP) in your browser window:</p>
          <div style="text-align: center; margin: 32px 0;">
            <span style="font-size: 32px; font-weight: 800; letter-spacing: 6px; color: #2563eb; background-color: #f8fafc; padding: 12px 28px; border-radius: 12px; border: 1px solid #e2e8f0; display: inline-block;">${otp}</span>
          </div>
          <p style="color: #64748b; font-size: 13px; line-height: 1.4; margin-top: 16px;">This verification code is valid for <strong>10 minutes</strong>. If you did not request this registration code, you can safely ignore this email.</p>
          <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 24px 0;" />
          <p style="color: #94a3b8; font-size: 11px; text-align: center; margin: 0;">© ${new Date().getFullYear()} AttendX – Smart Attendance Management System</p>
        </div>
      `,
    });

    console.log(`✉️  Verification email sent to ${email} (MessageID: ${info.messageId})`);
    
    // Return Ethereal message preview URL if generated
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log(`✉️  Ethereal Mail Preview URL: ${previewUrl}`);
      return previewUrl;
    }
    return null;
  } catch (error) {
    console.error('❌ Failed to send verification email:', error.message);
    throw error;
  }
};

module.exports = {
  sendVerificationEmail,
};
