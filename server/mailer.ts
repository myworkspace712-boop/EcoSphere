import nodemailer from 'nodemailer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Authoritative environment file path
const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
}

export interface SmtpSettings {
  host?: string;
  port?: number;
  secure?: boolean;
  user?: string;
  pass?: string;
  from?: string;
  service?: string;
  frontendUrl?: string;
}

export interface MailerError extends Error {
  code?: string;
  responseCode?: number;
  response?: string;
  command?: string;
}

/**
 * Reads SMTP configuration exclusively from .env (the single authoritative source).
 * No hardcoded or legacy configuration file fallback is used.
 */
export function getSmtpConfig(): SmtpSettings {
  let envValues: Record<string, string> = {};
  try {
    if (fs.existsSync(envPath)) {
      const raw = fs.readFileSync(envPath, 'utf-8');
      envValues = dotenv.parse(raw);
    }
  } catch (err) {
    console.warn('[EcoSphere Mailer] Could not read .env file directly:', err);
  }

  const host = process.env.SMTP_HOST || envValues.SMTP_HOST;
  const port = process.env.SMTP_PORT || envValues.SMTP_PORT;
  const user = process.env.SMTP_USER || envValues.SMTP_USER;
  const pass = process.env.SMTP_PASS || envValues.SMTP_PASS;
  const from = process.env.SMTP_FROM || envValues.SMTP_FROM;
  const frontendUrl = process.env.FRONTEND_URL || envValues.FRONTEND_URL || 'http://localhost:3000';

  if (user && pass) {
    const cleanUser = user.trim();
    // Strip all spaces from app passwords (e.g., "abcd efgh ijkl mnop" -> "abcdefghijklmnop")
    const cleanPass = pass.trim().replace(/\s+/g, '');
    const cleanPort = Number(port) || 587;
    const isGmail = (host && host.includes('gmail.com')) || cleanUser.endsWith('@gmail.com');
    const isSecure = process.env.SMTP_SECURE === 'true' || cleanPort === 465;

    return {
      host: host || (isGmail ? 'smtp.gmail.com' : undefined),
      port: cleanPort,
      secure: isSecure,
      user: cleanUser,
      pass: cleanPass,
      from: from || `"EcoSphere" <${cleanUser}>`,
      service: isGmail ? 'gmail' : undefined,
      frontendUrl
    };
  }

  return { frontendUrl };
}

/**
 * Creates a Nodemailer Transporter instance based on the authoritative .env SMTP settings.
 */
export function createMailerTransport(customConfig?: SmtpSettings): nodemailer.Transporter {
  const config = customConfig || getSmtpConfig();
  if (!config.user || !config.pass) {
    const err: MailerError = new Error('SMTP credentials are missing. Please configure SMTP_USER and SMTP_PASS in .env.');
    err.code = 'CONFIG_MISSING';
    throw err;
  }

  const isGmail =
    config.service === 'gmail' ||
    (config.host && config.host.includes('gmail.com')) ||
    (config.user && config.user.endsWith('@gmail.com'));

  let transportOptions: any;

  if (isGmail && config.port === 465) {
    transportOptions = {
      service: 'gmail',
      auth: {
        user: config.user,
        pass: config.pass
      }
    };
  } else {
    transportOptions = {
      host: config.host || 'smtp.gmail.com',
      port: config.port || 587,
      secure: config.secure ?? (config.port === 465),
      auth: {
        user: config.user,
        pass: config.pass
      },
      tls: {
        rejectUnauthorized: false
      }
    };
  }

  return nodemailer.createTransport(transportOptions);
}

/**
 * Validates SMTP authentication on backend startup.
 * Logs actual Nodemailer error codes, response codes, and responses if authentication fails.
 */
export async function validateSmtpOnStartup(): Promise<boolean> {
  const config = getSmtpConfig();
  if (!config.user || !config.pass) {
    console.warn('\n[EcoSphere Mailer] ⚠️  SMTP configuration missing in .env (SMTP_USER or SMTP_PASS not set).');
    console.warn('   Real email verification will fail until valid credentials are added.\n');
    return false;
  }

  console.log(`[EcoSphere Mailer] Validating SMTP credentials for: ${config.user} on ${config.host || 'smtp.gmail.com'}:${config.port || 587}...`);
  try {
    const transporter = createMailerTransport(config);
    await transporter.verify();
    console.log(`[EcoSphere Mailer] ✅ SMTP authentication validated successfully!`);
    console.log(`   Authoritative Source: .env`);
    console.log(`   Host: ${config.host || 'smtp.gmail.com'}:${config.port || 587}`);
    console.log(`   Sender: ${config.user}`);
    return true;
  } catch (err: any) {
    console.error(`[EcoSphere Mailer] ❌ SMTP authentication failed on startup:`);
    console.error(`   Error Code:     ${err.code || 'UNKNOWN'}`);
    console.error(`   Response Code:  ${err.responseCode || 'N/A'}`);
    console.error(`   SMTP Response:  ${err.response || 'N/A'}`);
    console.error(`   Command:        ${err.command || 'N/A'}`);
    console.error(`   Message:        ${err.message}`);
    return false;
  }
}

/**
 * Tests an SMTP connection, capturing detailed error codes and responses.
 */
export async function testSmtpConnection(customConfig?: SmtpSettings): Promise<{
  success: boolean;
  message: string;
  code?: string;
  responseCode?: number;
  response?: string;
}> {
  try {
    const config = customConfig || getSmtpConfig();
    const transporter = createMailerTransport(config);
    await transporter.verify();
    return {
      success: true,
      message: `SMTP connection and authentication verified successfully for ${config.user}!`
    };
  } catch (error: any) {
    console.error('[EcoSphere Mailer] SMTP verification test failed:', {
      code: error.code,
      responseCode: error.responseCode,
      response: error.response,
      message: error.message
    });
    return {
      success: false,
      message: error.message || 'SMTP connection failed',
      code: error.code,
      responseCode: error.responseCode,
      response: error.response
    };
  }
}

/**
 * Sends a real verification email via Nodemailer.
 * Clearly captures and distinguishes SMTP relay acceptance from mailbox delivery.
 * Formats sender address with authenticated SMTP_USER to avoid spoofing flags.
 * Includes both clean HTML and plaintext fallback without raw localhost visible text.
 */
export async function sendVerificationEmail(
  toEmail: string,
  secondArg: string,
  thirdArg?: string
): Promise<{
  success: boolean;
  acceptedByRelay: boolean;
  messageId: string;
  relayResponse: string;
  acceptedRecipients: string[];
  rejectedRecipients: string[];
  isRealSmtp: boolean;
  previewUrl: false;
}> {
  const isSecondArgLink = secondArg.startsWith('http://') || secondArg.startsWith('https://');
  const verificationLink = isSecondArgLink ? secondArg : (thirdArg || '');
  const recipientName = isSecondArgLink ? (toEmail.split('@')[0] || 'Member') : secondArg;

  const config = getSmtpConfig();
  if (!config.user || !config.pass) {
    const err: MailerError = new Error('SMTP credentials missing in .env. Cannot dispatch verification email without SMTP_USER and SMTP_PASS.');
    err.code = 'CONFIG_MISSING';
    console.error('[EcoSphere Mailer] Dispatch rejected:', err.message);
    throw err;
  }

  try {
    const transporter = createMailerTransport(config);
    // Always use the exact authenticated SMTP_USER address to prevent Gmail spoofing/spam flags
    const from = `"EcoSphere" <${config.user}>`;

    const htmlContent = `
      <div style="font-family: Arial, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 580px; margin: 0 auto; background-color: #ffffff; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <div style="border-bottom: 2px solid #166534; padding-bottom: 12px; margin-bottom: 20px;">
          <h2 style="color: #166534; margin: 0; font-size: 20px; letter-spacing: -0.5px;">EcoSphere</h2>
          <p style="color: #64748b; margin: 4px 0 0 0; font-size: 12px;">Account Email Verification</p>
        </div>

        <p style="color: #1e293b; font-size: 14px; line-height: 1.6;">
          Hello <strong>${recipientName}</strong>,
        </p>
        <p style="color: #334155; font-size: 14px; line-height: 1.6;">
          Thank you for joining EcoSphere. To activate your account and verify your email address, please click the button below (this verification link is valid for 5 minutes):
        </p>

        <div style="margin: 24px 0; text-align: center;">
          <a href="${verificationLink}" style="background-color: #166534; color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 14px; display: inline-block;">
            Verify Account
          </a>
        </div>

        <p style="color: #64748b; font-size: 12px; line-height: 1.5; margin-top: 16px;">
          If the button does not work, you can <a href="${verificationLink}" style="color: #166534; font-weight: bold; text-decoration: underline;">click here to verify your account</a>.
        </p>

        <div style="border-top: 1px solid #e2e8f0; margin-top: 24px; padding-top: 16px; color: #94a3b8; font-size: 11px;">
          <p>© ${new Date().getFullYear()} EcoSphere. All rights reserved. Exclusively verified sustainable makers.</p>
        </div>
      </div>
    `;

    const plainTextContent = `Hello ${recipientName},

Thank you for joining EcoSphere.

To activate your account and verify your email address, please click the link below (valid for 5 minutes):
${verificationLink}

Thank you,
EcoSphere Team`;

    const info = await transporter.sendMail({
      from,
      to: toEmail,
      replyTo: config.user,
      subject: 'Verify your EcoSphere account',
      text: plainTextContent,
      html: htmlContent,
      priority: 'high',
      headers: {
        'X-Priority': '1',
        'Importance': 'high',
        'X-Auto-Response-Suppress': 'OOF, AutoReply'
      }
    });

    console.log(`[EcoSphere Mailer] ✅ Email accepted by SMTP relay:`);
    console.log(`   To:              ${toEmail}`);
    console.log(`   Message ID:      ${info.messageId}`);
    console.log(`   Relay Response:  ${info.response}`);
    console.log(`   Accepted:        ${JSON.stringify(info.accepted)}`);

    return {
      success: true,
      acceptedByRelay: true,
      messageId: info.messageId,
      relayResponse: String(info.response || '250 OK'),
      acceptedRecipients: Array.isArray(info.accepted) ? info.accepted.map(String) : [toEmail],
      rejectedRecipients: Array.isArray(info.rejected) ? info.rejected.map(String) : [],
      isRealSmtp: true,
      previewUrl: false
    };
  } catch (error: any) {
    const enrichedError: MailerError = new Error(error.message || 'SMTP dispatch failed');
    enrichedError.code = error.code || 'UNKNOWN';
    enrichedError.responseCode = error.responseCode;
    enrichedError.response = error.response;
    enrichedError.command = error.command;

    console.error(`[EcoSphere Mailer] ❌ Email dispatch failed to ${toEmail}:`);
    console.error(`   Error Code:     ${enrichedError.code}`);
    console.error(`   Response Code:  ${enrichedError.responseCode || 'N/A'}`);
    console.error(`   SMTP Response:  ${enrichedError.response || 'N/A'}`);
    console.error(`   Command:        ${enrichedError.command || 'N/A'}`);
    console.error(`   Message:        ${enrichedError.message}`);

    throw enrichedError;
  }
}

/**
 * Sends a password reset verification email via Nodemailer.
 * Uses authenticated SMTP_USER from .env and clean anchor text without visible raw localhost URLs.
 */
export async function sendPasswordResetEmail(
  toEmail: string,
  resetLink: string,
  recipientName?: string
): Promise<{
  success: boolean;
  acceptedByRelay: boolean;
  messageId: string;
  relayResponse: string;
  acceptedRecipients: string[];
  rejectedRecipients: string[];
  isRealSmtp: boolean;
  previewUrl: false;
}> {
  const displayName = recipientName || toEmail.split('@')[0] || 'Member';
  const config = getSmtpConfig();
  if (!config.user || !config.pass) {
    const err: MailerError = new Error('SMTP credentials missing in .env. Cannot dispatch password reset email without SMTP_USER and SMTP_PASS.');
    err.code = 'CONFIG_MISSING';
    console.error('[EcoSphere Mailer] Password reset dispatch rejected:', err.message);
    throw err;
  }

  try {
    const transporter = createMailerTransport(config);
    const from = `"EcoSphere" <${config.user}>`;

    const htmlContent = `
      <div style="font-family: Arial, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 580px; margin: 0 auto; background-color: #ffffff; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <div style="border-bottom: 2px solid #166534; padding-bottom: 12px; margin-bottom: 20px;">
          <h2 style="color: #166534; margin: 0; font-size: 20px; letter-spacing: -0.5px;">EcoSphere</h2>
          <p style="color: #64748b; margin: 4px 0 0 0; font-size: 12px;">Password Reset Verification</p>
        </div>

        <p style="color: #1e293b; font-size: 14px; line-height: 1.6;">
          Hello <strong>${displayName}</strong>,
        </p>
        <p style="color: #334155; font-size: 14px; line-height: 1.6;">
          We received a request to reset the password for your EcoSphere account. Click the button below to verify your email and create a new password (this link is valid for 5 minutes):
        </p>

        <div style="margin: 24px 0; text-align: center;">
          <a href="${resetLink}" style="background-color: #166534; color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 14px; display: inline-block;">
            Reset Password
          </a>
        </div>

        <p style="color: #64748b; font-size: 12px; line-height: 1.5; margin-top: 16px;">
          If the button does not work, you can <a href="${resetLink}" style="color: #166534; font-weight: bold; text-decoration: underline;">click here to reset your password</a>. If you did not request a password reset, you can safely ignore this email.
        </p>

        <div style="border-top: 1px solid #e2e8f0; margin-top: 24px; padding-top: 16px; color: #94a3b8; font-size: 11px;">
          <p>© ${new Date().getFullYear()} EcoSphere. All rights reserved. Exclusively verified sustainable makers.</p>
        </div>
      </div>
    `;

    const plainTextContent = `Hello ${displayName},

We received a request to reset the password for your EcoSphere account.

Click the link below to verify your email and create a new password (valid for 5 minutes):
${resetLink}

If you did not request this, you can safely ignore this email.

Thank you,
EcoSphere Team`;

    const info = await transporter.sendMail({
      from,
      to: toEmail,
      replyTo: config.user,
      subject: 'Reset your EcoSphere password',
      text: plainTextContent,
      html: htmlContent,
      priority: 'high',
      headers: {
        'X-Priority': '1',
        'Importance': 'high',
        'X-Auto-Response-Suppress': 'OOF, AutoReply'
      }
    });

    console.log(`[EcoSphere Mailer] ✅ Password reset email accepted by SMTP relay:`);
    console.log(`   To:              ${toEmail}`);
    console.log(`   Message ID:      ${info.messageId}`);
    console.log(`   Relay Response:  ${info.response}`);

    return {
      success: true,
      acceptedByRelay: true,
      messageId: info.messageId,
      relayResponse: String(info.response || '250 OK'),
      acceptedRecipients: Array.isArray(info.accepted) ? info.accepted.map(String) : [toEmail],
      rejectedRecipients: Array.isArray(info.rejected) ? info.rejected.map(String) : [],
      isRealSmtp: true,
      previewUrl: false
    };
  } catch (error: any) {
    const enrichedError: MailerError = new Error(error.message || 'SMTP dispatch failed');
    enrichedError.code = error.code || 'UNKNOWN';
    enrichedError.responseCode = error.responseCode;
    enrichedError.response = error.response;
    enrichedError.command = error.command;

    console.error(`[EcoSphere Mailer] ❌ Password reset email dispatch failed to ${toEmail}:`);
    console.error(`   Error Code:     ${enrichedError.code}`);
    console.error(`   Response Code:  ${enrichedError.responseCode || 'N/A'}`);
    console.error(`   SMTP Response:  ${enrichedError.response || 'N/A'}`);
    console.error(`   Message:        ${enrichedError.message}`);

    throw enrichedError;
  }
}
