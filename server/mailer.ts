import nodemailer, { type Transporter } from 'nodemailer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { CURRENCIES } from '../src/data/mockData.js';
import type { Order } from '../src/types/index.js';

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
export function createMailerTransport(customConfig?: SmtpSettings): Transporter {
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

export interface OrderConfirmationEmailPayload {
  order: Order;
  paymentMethod?: string;
  paidAt?: string;
  carrier?: string;
  estimatedDelivery?: string;
  isDemo?: boolean;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatOrderCurrency(usdAmount: number, currencyCode?: string): string {
  const curr = (currencyCode && CURRENCIES[currencyCode]) || CURRENCIES.USD;
  const converted = Number(usdAmount || 0) * curr.rateAgainstUsd;
  if (curr.code === 'JPY') {
    return `${curr.symbol}${Math.round(converted).toLocaleString()}`;
  }
  return `${curr.symbol}${converted.toFixed(2)}`;
}

/**
 * Sends a detailed purchase & payment confirmation email via Nodemailer
 * for both real (Stripe / API) and demo checkout payments.
 */
export async function sendOrderConfirmationEmail(
  payload: OrderConfirmationEmailPayload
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
  const { order, paymentMethod, paidAt, carrier, estimatedDelivery, isDemo } = payload;
  const toEmail = (order.customerEmail || '').trim();

  if (!toEmail || !toEmail.includes('@')) {
    const err: MailerError = new Error('A valid recipient email address is required to send the purchase confirmation email.');
    err.code = 'INVALID_RECIPIENT';
    throw err;
  }

  const config = getSmtpConfig();
  if (!config.user || !config.pass) {
    const err: MailerError = new Error('SMTP credentials missing in .env. Cannot dispatch order confirmation email without SMTP_USER and SMTP_PASS.');
    err.code = 'CONFIG_MISSING';
    console.error('[EcoSphere Mailer] Order confirmation dispatch rejected:', err.message);
    throw err;
  }

  const currencyCode = order.currency || 'USD';
  const fmt = (usdAmount: number) => formatOrderCurrency(usdAmount, currencyCode);
  const taxAmountUsd = Number(order.taxAmount || 0);
  const taxLabel =
    order.taxRatePercent && order.taxRatePercent > 0
      ? `${order.taxSource === 'stripe_tax' ? 'Stripe Tax' : 'Tax'} (${order.taxRatePercent}%)`
      : order.taxSource === 'stripe_tax'
      ? 'Stripe Tax'
      : 'Tax';
  const resolvedPaymentMethod = paymentMethod || (isDemo ? 'Card (Demo)' : 'Card Payment');
  const resolvedPaidAt = paidAt || new Date().toLocaleString();
  const resolvedPaymentStatus = (order.paymentStatus || 'paid').toUpperCase();
  const resolvedTransactionId = order.paymentIntentId || 'Confirmed';
  const resolvedCarrier = carrier || 'Carbon-Neutral Courier';
  const resolvedDelivery = estimatedDelivery || 'Standard Carbon-Neutral Delivery';
  const customerName = order.customerName || toEmail.split('@')[0] || 'Valued Customer';
  const usdReferenceNote =
    currencyCode !== 'USD' ? ` (USD $${Number(order.total || 0).toFixed(2)})` : '';

  const itemRowsHtml = (order.items || [])
    .map((item) => {
      const unitPrice = Number(item.product?.price || 0);
      const qty = Number(item.quantity || 1);
      const lineTotal = unitPrice * qty;
      return `
        <tr>
          <td style="padding: 10px 8px; border-bottom: 1px solid #e2e8f0; color: #1e293b; font-size: 13px;">
            <strong>${escapeHtml(item.product?.name || 'Eco Product')}</strong><br />
            <span style="color: #64748b; font-size: 11px;">${escapeHtml(item.product?.companyName || 'Verified Eco Partner')}</span>
          </td>
          <td style="padding: 10px 8px; border-bottom: 1px solid #e2e8f0; color: #334155; font-size: 13px; text-align: center;">${qty}</td>
          <td style="padding: 10px 8px; border-bottom: 1px solid #e2e8f0; color: #334155; font-size: 13px; text-align: right;">${escapeHtml(fmt(unitPrice))}</td>
          <td style="padding: 10px 8px; border-bottom: 1px solid #e2e8f0; color: #052e16; font-size: 13px; font-weight: bold; text-align: right;">${escapeHtml(fmt(lineTotal))}</td>
        </tr>
      `;
    })
    .join('');

  const subOrdersHtml =
    order.subOrders && order.subOrders.length > 0
      ? `
        <div style="margin-top: 20px; padding: 16px; background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px;">
          <h3 style="margin: 0 0 10px 0; color: #052e16; font-size: 14px;">Vendor Sub-Order Fulfillment (${order.subOrders.length})</h3>
          ${order.subOrders
            .map(
              (sub) => `
                <div style="background-color: #ffffff; border: 1px solid #dcfce7; border-radius: 6px; padding: 10px 12px; margin-bottom: 8px; font-size: 12px; color: #334155;">
                  <div style="font-weight: bold; color: #052e16;">${escapeHtml(sub.vendorName)} — ${escapeHtml(sub.subOrderNumber)}</div>
                  <div style="color: #64748b; margin-top: 3px;">Tracking: <span style="font-family: monospace;">${escapeHtml(sub.trackingNumber)}</span> • Subtotal: <strong>${escapeHtml(fmt(sub.subtotal))}</strong></div>
                </div>
              `
            )
            .join('')}
        </div>
      `
      : '';

  const htmlContent = `
    <div style="font-family: Arial, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 640px; margin: 0 auto; background-color: #ffffff; padding: 24px; border: 1px solid #e2e8f0; border-radius: 10px;">
      <div style="border-bottom: 2px solid #166534; padding-bottom: 14px; margin-bottom: 20px;">
        <h2 style="color: #166534; margin: 0; font-size: 22px; letter-spacing: -0.5px;">EcoSphere</h2>
        <p style="color: #64748b; margin: 4px 0 0 0; font-size: 12px;">
          Purchase &amp; Payment Confirmation${isDemo ? ' (Demo Checkout)' : ''}
        </p>
      </div>

      <p style="color: #1e293b; font-size: 14px; line-height: 1.6; margin-top: 0;">
        Hello <strong>${escapeHtml(customerName)}</strong>,
      </p>
      <p style="color: #334155; font-size: 14px; line-height: 1.6;">
        Thank you for your purchase! Your payment has been confirmed and your sustainable order <strong>${escapeHtml(order.orderNumber)}</strong> is now being prepared by our verified eco-friendly partners.
      </p>

      <!-- Payment Details Box -->
      <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 20px 0;">
        <h3 style="margin: 0 0 12px 0; color: #052e16; font-size: 14px; text-transform: uppercase; letter-spacing: 0.5px;">Payment Details</h3>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr>
            <td style="padding: 4px 0; color: #64748b;">Payment Status:</td>
            <td style="padding: 4px 0; color: #15803d; font-weight: bold; text-align: right;">${escapeHtml(resolvedPaymentStatus)}</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; color: #64748b;">Payment Method:</td>
            <td style="padding: 4px 0; color: #0f172a; font-weight: 600; text-align: right;">${escapeHtml(resolvedPaymentMethod)}</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; color: #64748b;">Order Number:</td>
            <td style="padding: 4px 0; color: #0f172a; font-family: monospace; text-align: right;">${escapeHtml(order.orderNumber)}</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; color: #64748b;">Order ID:</td>
            <td style="padding: 4px 0; color: #0f172a; font-family: monospace; text-align: right;">${escapeHtml(order.id)}</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; color: #64748b;">Transaction ID:</td>
            <td style="padding: 4px 0; color: #0f172a; font-family: monospace; text-align: right;">${escapeHtml(resolvedTransactionId)}</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; color: #64748b;">Payment Date:</td>
            <td style="padding: 4px 0; color: #0f172a; text-align: right;">${escapeHtml(resolvedPaidAt)}</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; color: #64748b;">Currency:</td>
            <td style="padding: 4px 0; color: #0f172a; text-align: right;">${escapeHtml(currencyCode)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0 0 0; color: #052e16; font-weight: bold; border-top: 1px solid #e2e8f0;">Total Paid:</td>
            <td style="padding: 8px 0 0 0; color: #166534; font-weight: bold; font-size: 15px; text-align: right; border-top: 1px solid #e2e8f0;">${escapeHtml(fmt(order.total))}${escapeHtml(usdReferenceNote)}</td>
          </tr>
        </table>
      </div>

      <!-- Items Purchased -->
      <h3 style="margin: 20px 0 10px 0; color: #052e16; font-size: 14px; text-transform: uppercase; letter-spacing: 0.5px;">Order Summary</h3>
      <table style="width: 100%; border-collapse: collapse;">
        <thead>
          <tr style="background-color: #f1f5f9;">
            <th style="padding: 8px; text-align: left; font-size: 11px; color: #475569; text-transform: uppercase;">Item</th>
            <th style="padding: 8px; text-align: center; font-size: 11px; color: #475569; text-transform: uppercase;">Qty</th>
            <th style="padding: 8px; text-align: right; font-size: 11px; color: #475569; text-transform: uppercase;">Price</th>
            <th style="padding: 8px; text-align: right; font-size: 11px; color: #475569; text-transform: uppercase;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${itemRowsHtml}
        </tbody>
      </table>

      <!-- Cost Breakdown -->
      <table style="width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px;">
        <tr>
          <td style="padding: 4px 8px; color: #64748b;">Subtotal</td>
          <td style="padding: 4px 8px; color: #0f172a; text-align: right;">${escapeHtml(fmt(order.subtotal))}</td>
        </tr>
        ${
          order.taxAmount !== undefined
            ? `
        <tr>
          <td style="padding: 4px 8px; color: #64748b;">${escapeHtml(taxLabel)}</td>
          <td style="padding: 4px 8px; color: #0f172a; text-align: right;">${escapeHtml(fmt(taxAmountUsd))}</td>
        </tr>
            `
            : ''
        }
        <tr>
          <td style="padding: 8px; color: #052e16; font-weight: bold; font-size: 14px; border-top: 2px solid #e2e8f0;">Total Paid</td>
          <td style="padding: 8px; color: #166534; font-weight: bold; font-size: 15px; text-align: right; border-top: 2px solid #e2e8f0;">${escapeHtml(fmt(order.total))}${escapeHtml(usdReferenceNote)}</td>
        </tr>
      </table>

      <!-- Shipping Details -->
      <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-top: 20px; font-size: 13px; color: #334155;">
        <h3 style="margin: 0 0 8px 0; color: #052e16; font-size: 14px; text-transform: uppercase; letter-spacing: 0.5px;">Shipping &amp; Delivery</h3>
        <div style="font-weight: bold; color: #0f172a;">${escapeHtml(customerName)}</div>
        <div>${escapeHtml(order.shippingAddress)}</div>
        <div>${escapeHtml(order.destinationCity)}, ${escapeHtml(order.destinationCountry)}</div>
        <div style="margin-top: 8px; color: #166534; font-weight: 600;">
          ${escapeHtml(resolvedCarrier)} • Est. ${escapeHtml(resolvedDelivery)}
        </div>
        <div style="margin-top: 4px; color: #64748b; font-size: 12px;">
          Tracking Number: <span style="font-family: monospace; color: #0f172a;">${escapeHtml(order.trackingNumber)}</span>
        </div>
      </div>

      ${subOrdersHtml}

      <!-- Sustainability Impact -->
      <div style="margin-top: 20px; padding: 14px 16px; background-color: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 8px; font-size: 12px; color: #065f46;">
        <strong>Your Eco Impact:</strong> This order prevented <strong>${escapeHtml(order.plasticEliminatedLbs)} lbs</strong> of single-use plastic and offset <strong>${escapeHtml(order.co2OffsetKg)} kg</strong> of CO₂.
      </div>

      <div style="border-top: 1px solid #e2e8f0; margin-top: 24px; padding-top: 16px; color: #94a3b8; font-size: 11px;">
        <p style="margin: 0;">© ${new Date().getFullYear()} EcoSphere. All rights reserved. Exclusively verified sustainable makers.</p>
      </div>
    </div>
  `;

  const plainItems = (order.items || [])
    .map((item) => {
      const unitPrice = Number(item.product?.price || 0);
      const qty = Number(item.quantity || 1);
      return `- ${qty}x ${item.product?.name || 'Eco Product'} (${item.product?.companyName || 'Verified Eco Partner'}) - ${fmt(unitPrice * qty)}`;
    })
    .join('\n');

  const plainSubOrders =
    order.subOrders && order.subOrders.length > 0
      ? `\nVendor Sub-Orders:\n${order.subOrders
          .map((sub) => `- ${sub.vendorName} (${sub.subOrderNumber}) | Tracking: ${sub.trackingNumber} | Subtotal: ${fmt(sub.subtotal)}`)
          .join('\n')}\n`
      : '';

  const plainTextContent = `Hello ${customerName},

Thank you for your EcoSphere purchase! Your payment has been confirmed.${isDemo ? ' (Demo Checkout)' : ''}

PAYMENT DETAILS
---------------
Payment Status: ${resolvedPaymentStatus}
Payment Method: ${resolvedPaymentMethod}
Order Number:   ${order.orderNumber}
Order ID:       ${order.id}
Transaction ID: ${resolvedTransactionId}
Payment Date:   ${resolvedPaidAt}
Currency:       ${currencyCode}
Total Paid:     ${fmt(order.total)}${usdReferenceNote}

ORDER SUMMARY
-------------
${plainItems}

Subtotal:   ${fmt(order.subtotal)}
${order.taxAmount !== undefined ? `${taxLabel}: ${fmt(taxAmountUsd)}\n` : ''}Total Paid: ${fmt(order.total)}${usdReferenceNote}

SHIPPING DETAILS
----------------
${customerName}
${order.shippingAddress}
${order.destinationCity}, ${order.destinationCountry}
Carrier: ${resolvedCarrier} (Est. ${resolvedDelivery})
Tracking Number: ${order.trackingNumber}
${plainSubOrders}
ECO IMPACT
----------
Plastic Diverted: ${order.plasticEliminatedLbs} lbs
CO2 Offset:       ${order.co2OffsetKg} kg

Thank you for living sustainably,
EcoSphere Team`;

  try {
    const transporter = createMailerTransport(config);
    const from = `"EcoSphere" <${config.user}>`;

    const info = await transporter.sendMail({
      from,
      to: toEmail,
      replyTo: config.user,
      subject: `Order Confirmed: ${order.orderNumber} — Payment Receipt (${fmt(order.total)})`,
      text: plainTextContent,
      html: htmlContent,
      priority: 'high',
      headers: {
        'X-Priority': '1',
        'Importance': 'high',
        'X-Auto-Response-Suppress': 'OOF, AutoReply'
      }
    });

    console.log(`[EcoSphere Mailer] ✅ Order confirmation email accepted by SMTP relay:`);
    console.log(`   To:              ${toEmail}`);
    console.log(`   Order Number:    ${order.orderNumber} (${isDemo ? 'DEMO' : 'REAL'})`);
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

    console.error(`[EcoSphere Mailer] ❌ Order confirmation email dispatch failed to ${toEmail}:`);
    console.error(`   Error Code:     ${enrichedError.code}`);
    console.error(`   Response Code:  ${enrichedError.responseCode || 'N/A'}`);
    console.error(`   SMTP Response:  ${enrichedError.response || 'N/A'}`);
    console.error(`   Message:        ${enrichedError.message}`);

    throw enrichedError;
  }
}
