import { Resend } from 'resend';
import { config } from '../config/env';

const resend = new Resend(config.resend.apiKey);

export const sendPasswordResetEmail = async (
  toEmail: string,
  userName: string,
  resetToken: string
): Promise<void> => {
  const resetUrl = `${config.frontendUrl}/reset-password/${resetToken}`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="UTF-8"></head>
    <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #1d4ed8, #0ea5e9); padding: 30px; border-radius: 12px; text-align: center; margin-bottom: 24px;">
        <h1 style="color: white; margin: 0; font-size: 28px;">📚 EduLearn</h1>
        <p style="color: #bfdbfe; margin: 8px 0 0;">Empowering Rural Education</p>
      </div>
      <h2 style="color: #1e3a8a;">Password Reset Request</h2>
      <p style="color: #374151;">Hi <strong>${userName}</strong>,</p>
      <p style="color: #374151;">We received a request to reset your password. Click the button below to set a new password:</p>
      <div style="text-align: center; margin: 32px 0;">
        <a href="${resetUrl}" style="background: #2563eb; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">
          Reset My Password
        </a>
      </div>
      <p style="color: #6b7280; font-size: 14px;">This link expires in <strong>1 hour</strong>. If you didn't request this, please ignore this email — your password will remain unchanged.</p>
      <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;">
      <p style="color: #9ca3af; font-size: 12px; text-align: center;">EduLearn • Empowering Rural Education</p>
    </body>
    </html>
  `;

  if (!config.resend.apiKey || config.resend.apiKey === '') {
    console.log(`[DEV] Password reset link for ${toEmail}: ${resetUrl}`);
    return;
  }

  await resend.emails.send({
    from: config.resend.fromEmail,
    to: toEmail,
    subject: 'Reset your EduLearn password',
    html,
  });
};
