import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import type Stripe from 'stripe';
import { fileURLToPath } from 'url';
import { db } from './db.js';
import { getStripeClient, getStripeWebhookSecret, getStripePublishableKey } from './stripe.js';
import { calculateStripeTax, commitStripeTaxTransaction } from './stripeTax.js';
import { 
  sendVerificationEmail, 
  sendPasswordResetEmail,
  sendOrderConfirmationEmail,
  type OrderConfirmationEmailPayload,
  getSmtpConfig, 
  testSmtpConnection, 
  validateSmtpOnStartup, 
  type SmtpSettings 
} from './mailer.js';
import { WORLDWIDE_DESTINATIONS } from '../src/data/mockData.js';
import type { Company, Product, CartItem, Order, VendorSubOrder, AuditRecord, AdminStats, User } from '../src/types/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());

let mongoInitPromise: Promise<boolean> | null = null;
function ensureMongoReady(): Promise<boolean> {
  if (!mongoInitPromise) {
    mongoInitPromise = db
      .connectMongo()
      .then((connected) => {
        if (!connected && db.getConnectionStatus().error) {
          mongoInitPromise = null;
        }
        return connected;
      })
      .catch(() => {
        mongoInitPromise = null;
        return false;
      });
  }
  return mongoInitPromise;
}

app.use('/api', async (_req, _res, next) => {
  await ensureMongoReady();
  next();
});

// Deduplication guard so real Stripe webhook + confirm-order never send duplicate receipts
const sentOrderConfirmationKeys = new Set<string>();
const committedStripeTaxCalculations = new Set<string>();

async function ensureStripeTaxTransactionCommitted(
  order: Order,
  fallbackCalculationId?: string
): Promise<Order> {
  if (order.taxTransactionId) return order;
  const calcId = order.taxCalculationId || fallbackCalculationId;
  if (!calcId || !calcId.startsWith('taxcalc_') || committedStripeTaxCalculations.has(calcId)) {
    return order;
  }

  committedStripeTaxCalculations.add(calcId);
  const taxTxId = await commitStripeTaxTransaction(calcId, order.orderNumber || order.id);
  if (taxTxId) {
    return (
      db.updateOrderPayment(order.id, {
        taxTransactionId: taxTxId
      }) || { ...order, taxTransactionId: taxTxId }
    );
  }
  committedStripeTaxCalculations.delete(calcId);
  return order;
}

function extractStripePaymentMethodLabel(paymentIntent: Stripe.PaymentIntent): string {
  const pm = paymentIntent.payment_method;
  if (pm && typeof pm === 'object') {
    if (pm.type === 'card' && pm.card) {
      const brand = pm.card.brand
        ? pm.card.brand.charAt(0).toUpperCase() + pm.card.brand.slice(1)
        : 'Card';
      return pm.card.last4 ? `${brand} •••• ${pm.card.last4}` : brand;
    }
    if (pm.type) {
      return pm.type
        .split('_')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
    }
  }
  const firstType = paymentIntent.payment_method_types?.[0];
  if (firstType) {
    return firstType
      .split('_')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }
  return 'Card Payment';
}

async function dispatchOrderConfirmationEmailOnce(
  payload: OrderConfirmationEmailPayload
): Promise<{
  success: boolean;
  alreadySent?: boolean;
  acceptedByRelay?: boolean;
  messageId?: string;
  relayResponse?: string;
  isRealSmtp: boolean;
  error?: string;
  code?: string;
}> {
  const { order } = payload;
  const keys = [order.id, order.paymentIntentId].filter(
    (k): k is string => typeof k === 'string' && k.trim().length > 0
  );

  if (keys.some((k) => sentOrderConfirmationKeys.has(k))) {
    return {
      success: true,
      alreadySent: true,
      isRealSmtp: true
    };
  }

  keys.forEach((k) => sentOrderConfirmationKeys.add(k));

  const matchedDest = WORLDWIDE_DESTINATIONS.find(
    (d) => d.name === order.destinationCountry
  );

  try {
    const result = await sendOrderConfirmationEmail({
      ...payload,
      carrier: payload.carrier || matchedDest?.carbonNeutralCarrier,
      estimatedDelivery: payload.estimatedDelivery || matchedDest?.estimatedDeliveryDays,
      paidAt: payload.paidAt || new Date().toLocaleString()
    });
    return {
      success: true,
      acceptedByRelay: result.acceptedByRelay,
      messageId: result.messageId,
      relayResponse: result.relayResponse,
      isRealSmtp: result.isRealSmtp
    };
  } catch (err: any) {
    keys.forEach((k) => sentOrderConfirmationKeys.delete(k));
    return {
      success: false,
      isRealSmtp: false,
      error: err?.message || 'Failed to send order confirmation email.',
      code: err?.code
    };
  }
}

// Stripe Webhook MUST be registered with express.raw() BEFORE express.json()
app.post(
  '/api/payments/webhook',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    const signature = req.headers['stripe-signature'];
    const webhookSecret = getStripeWebhookSecret();

    if (!signature || typeof signature !== 'string') {
      return res.status(400).send('Missing stripe-signature header.');
    }

    if (!webhookSecret) {
      console.error('[Stripe Webhook] STRIPE_WEBHOOK_SECRET is not configured in .env.');
      return res.status(500).send('Webhook secret is not configured.');
    }

    let event: Stripe.Event;
    try {
      const stripe = getStripeClient();
      event = stripe.webhooks.constructEvent(req.body, signature, webhookSecret);
    } catch (err: any) {
      console.error('[Stripe Webhook] Signature verification failed:', err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    switch (event.type) {
      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        const orderId = paymentIntent.metadata?.orderId;
        const order =
          (orderId ? db.getOrderById(orderId) : undefined) ||
          db.getOrderByPaymentIntentId(paymentIntent.id);

        if (order) {
          let updatedOrder = db.updateOrderPayment(order.id, {
            paymentStatus: 'paid',
            paymentIntentId: paymentIntent.id
          }) || order;
          updatedOrder = await ensureStripeTaxTransactionCommitted(
            updatedOrder,
            paymentIntent.metadata?.taxCalculationId
          );
          console.log(`[Stripe Webhook] Order ${updatedOrder.orderNumber} (${updatedOrder.id}) marked as paid.`);

          let paymentMethodLabel = extractStripePaymentMethodLabel(paymentIntent);
          if (typeof paymentIntent.payment_method === 'string') {
            try {
              const stripe = getStripeClient();
              const expandedPi = await stripe.paymentIntents.retrieve(paymentIntent.id, {
                expand: ['payment_method']
              });
              paymentMethodLabel = extractStripePaymentMethodLabel(expandedPi);
            } catch {
              // Keep fallback payment method label
            }
          }

          void dispatchOrderConfirmationEmailOnce({
            order: updatedOrder,
            paymentMethod: paymentMethodLabel,
            paidAt: new Date((paymentIntent.created || Math.floor(Date.now() / 1000)) * 1000).toLocaleString(),
            isDemo: false
          });
        }
        break;
      }
      case 'payment_intent.payment_failed': {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        const orderId = paymentIntent.metadata?.orderId;
        const order =
          (orderId ? db.getOrderById(orderId) : undefined) ||
          db.getOrderByPaymentIntentId(paymentIntent.id);

        if (order) {
          db.updateOrderPayment(order.id, {
            paymentStatus: 'failed',
            paymentIntentId: paymentIntent.id
          });
          console.warn(`[Stripe Webhook] Order ${order.orderNumber} (${order.id}) marked as failed.`);
        }
        break;
      }
      default:
        break;
    }

    return res.json({ received: true });
  }
);

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Request logger
app.use((req, res, next) => {
  console.log(`[EcoSphere Backend] ${req.method} ${req.url}`);
  next();
});

/**
 * Resolves the actual deployment frontend URL dynamically rather than hardcoding localhost.
 */
function getFrontendUrl(req: express.Request): string {
  const origin = req.headers.origin;
  if (origin && typeof origin === 'string') {
    return origin.replace(/\/$/, '');
  }
  const referer = req.headers.referer;
  if (referer && typeof referer === 'string') {
    try {
      const u = new URL(referer);
      return `${u.protocol}//${u.host}`;
    } catch {
      // ignore parse error
    }
  }
  const config = getSmtpConfig();
  if (process.env.FRONTEND_URL || config.frontendUrl) {
    return (process.env.FRONTEND_URL || config.frontendUrl || 'http://localhost:3000').replace(/\/$/, '');
  }
  const host = req.get('host');
  if (host) {
    return `${req.protocol}://${host}`;
  }
  return 'http://localhost:3000';
}

/**
 * Checks whether an email matches the configured ADMIN_EMAIL in .env (never hardcoded in source).
 */
function isAdminEmail(email: string): boolean {
  let adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) {
    try {
      const envPath = path.join(__dirname, '..', '.env');
      if (fs.existsSync(envPath)) {
        const parsed = dotenv.parse(fs.readFileSync(envPath, 'utf-8'));
        adminEmail = parsed.ADMIN_EMAIL;
      }
    } catch {
      // ignore .env read errors
    }
  }
  const normalizedAdmin = (adminEmail || '').trim().toLowerCase();
  return Boolean(normalizedAdmin) && email.trim().toLowerCase() === normalizedAdmin;
}

/**
 * Middleware protecting SMTP configuration and diagnostic testing endpoints from unauthorized access.
 */
const requireAdmin = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const authHeader = req.headers.authorization;
  const adminKey = req.headers['x-admin-key'];
  const userEmail = req.headers['x-user-email'] as string | undefined;

  const adminSecret = process.env.ADMIN_SECRET || 'ecosphere-admin-secret';

  // 1. Direct admin API secret header
  if (adminKey && adminKey === adminSecret) {
    return next();
  }
  // 2. Bearer token
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    if (token === adminSecret) {
      return next();
    }
  }
  // 3. Authenticated admin user email
  if (userEmail) {
    const user = db.findUserByEmail(userEmail);
    if (user && user.role === 'admin') {
      return next();
    }
  }

  return res.status(403).json({
    error: 'Access denied. Administrator privileges are required to view or modify SMTP configuration.'
  });
};

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'EcoSphere API Server',
    environment: 'development',
    runtime: process.env.VERCEL ? 'vercel-serverless' : 'render-or-node',
    renderService: process.env.RENDER_SERVICE_NAME || null,
    hasStripeSecretKey: Boolean((process.env.STRIPE_SECRET_KEY || '').trim()),
    hasMongoUri: Boolean((process.env.MONGODB_URI || '').trim()),
    timestamp: new Date().toISOString()
  });
});

// ==================== AUTHENTICATION API ====================
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, country } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const existing = db.findUserByEmail(cleanEmail);
    if (existing) {
      if (!existing.isVerified) {
        return res.status(409).json({
          error: 'An unverified account with this email already exists. You can request another verification email.',
          unverified: true,
          email: existing.email,
          verificationToken: existing.verificationToken
        });
      }
      return res.status(409).json({ error: 'An eco account with this email already exists.' });
    }

    const token = `verify_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    const newUser: User = {
      id: `user-${Date.now()}`,
      name,
      email: cleanEmail,
      password,
      role: isAdminEmail(cleanEmail) ? 'admin' : 'user',
      country: country || 'United States',
      plasticDivertedLbs: 0,
      createdAt: new Date().toISOString().split('T')[0],
      isVerified: false,
      verificationToken: token,
      verificationTokenExpires: Date.now() + 5 * 60 * 1000 // 5 minutes validity
    };

    db.addUser(newUser);

    const frontendUrl = getFrontendUrl(req);
    const verificationLink = `${frontendUrl}/verify-email?token=${token}&email=${encodeURIComponent(newUser.email)}`;

    // Await sending real email via Nodemailer before sending HTTP response
    try {
      const emailDelivery = await sendVerificationEmail(newUser.email, verificationLink, newUser.name);
      
      // Log for easy local debugging in development
      if (process.env.NODE_ENV !== 'production') {
        console.log(`\n======================================================`);
        console.log(`[EcoSphere Auth Dev] Registration Verification for: ${newUser.email}`);
        console.log(`  Direct Link: ${verificationLink}`);
        console.log(`======================================================\n`);
      }

      const { password: _, ...userSafe } = newUser;
      return res.status(201).json({
        message: `Verification email accepted by mail relay (${emailDelivery.messageId}). Please check your inbox and spam folder.`,
        verificationToken: token,
        verificationLink,
        acceptedByRelay: true,
        emailDelivery,
        user: userSafe
      });
    } catch (mailError: any) {
      console.error('[Registration] Failed to deliver verification email:', mailError);
      return res.status(500).json({
        error: `Account created, but verification email could not be delivered: ${mailError.message || 'SMTP delivery failed'}. You can request another verification email.`,
        userCreated: true,
        email: newUser.email,
        verificationToken: token,
        verificationLink,
        details: {
          code: mailError.code,
          responseCode: mailError.responseCode,
          response: mailError.response
        }
      });
    }
  } catch (err: any) {
    console.error('[Registration] Server error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error during registration.' });
  }
});

// Verification handler verifying solely via the email verification token link
const handleVerification = (req: express.Request, res: express.Response) => {
  const token = (req.body?.token || req.query?.token || req.query?.verify_token) as string | undefined;

  if (!token) {
    return res.status(400).json({ error: 'Verification token is required. Please click the link in your verification email.' });
  }

  const result = db.verifyUser(token);
  if (!result.success) {
    return res.status(400).json({
      error: result.error || 'Invalid or expired verification link.',
      expired: Boolean(result.expired),
      email: result.email || (req.query?.email as string) || (req.body?.email as string),
      token
    });
  }

  const verifiedUser = result.user!;
  const expectedRole = isAdminEmail(verifiedUser.email) ? 'admin' : 'user';
  if (verifiedUser.role !== expectedRole) {
    verifiedUser.role = expectedRole;
    db.updateUser(verifiedUser);
  }

  const { password: _, ...userSafe } = verifiedUser;
  return res.json({
    message: 'Email successfully verified! Your account is now active.',
    user: userSafe
  });
};

// GET /api/auth/verify-email?token=...
app.get('/api/auth/verify-email', (req, res) => {
  return handleVerification(req, res);
});

// POST /api/auth/verify-email
app.post('/api/auth/verify-email', (req, res) => {
  return handleVerification(req, res);
});

// POST /api/auth/verify (backwards compatibility)
app.post('/api/auth/verify', (req, res) => {
  return handleVerification(req, res);
});

app.post('/api/auth/resend-verification', async (req, res) => {
  const { email, token: requestToken } = req.body;
  if (!email && !requestToken) {
    return res.status(400).json({ error: 'Email or verification token is required to resend verification.' });
  }

  let user: User | undefined;
  if (email) {
    user = db.findUserByEmail(email.toLowerCase().trim());
  }
  if (!user && requestToken) {
    user = db.findUserByVerificationToken(requestToken);
  }

  if (!user) {
    return res.status(404).json({ error: 'No account found for this request. Please register or check your email.' });
  }

  if (user.isVerified && !user.verificationToken) {
    return res.status(400).json({ error: 'This email is already verified. You can sign in directly.' });
  }

  // Issue a fresh 5-minute verification token
  const token = `verify_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  user.verificationToken = token;
  user.verificationTokenExpires = Date.now() + 5 * 60 * 1000;
  db.updateUser(user);
  
  const frontendUrl = getFrontendUrl(req);
  const verificationLink = `${frontendUrl}/verify-email?token=${token}&email=${encodeURIComponent(user.email)}`;

  try {
    const emailDelivery = await sendVerificationEmail(user.email, verificationLink, user.name);
    
    // Log for easy local debugging in development
    if (process.env.NODE_ENV !== 'production') {
      console.log(`\n======================================================`);
      console.log(`[EcoSphere Auth Dev] Resend Verification for: ${user.email} (valid 5 mins)`);
      console.log(`  Direct Link: ${verificationLink}`);
      console.log(`======================================================\n`);
    }

    return res.json({
      message: `Verification email accepted by mail relay (${emailDelivery.messageId}). Please check your inbox and spam folder.`,
      verificationToken: token,
      verificationLink,
      email: user.email,
      acceptedByRelay: true,
      emailDelivery
    });
  } catch (error: any) {
    console.error('[Resend] Failed to send verification email:', error);
    return res.status(500).json({
      error: `Failed to deliver verification email: ${error.message || 'SMTP delivery failed'}`,
      details: {
        code: error.code,
        responseCode: error.responseCode,
        response: error.response
      }
    });
  }
});

// SMTP Status and Configuration Endpoints (Protected by Admin Auth)
app.get('/api/auth/smtp-status', requireAdmin, (req, res) => {
  const config = getSmtpConfig();
  res.json({
    configured: Boolean(config.user && config.pass),
    user: config.user ? `${config.user.substring(0, 3)}***@${config.user.split('@')[1] || 'domain'}` : undefined,
    fullUser: config.user || undefined,
    host: config.host || (config.service ? `${config.service} service` : undefined),
    service: config.service || (config.user?.includes('@gmail.com') ? 'gmail' : undefined)
  });
});

app.post('/api/auth/smtp-config', requireAdmin, async (req, res) => {
  const { host, port, user, pass, from, service } = req.body;
  if (!user || !pass) {
    return res.status(400).json({ error: 'User email and password are required.' });
  }

  const newConfig: SmtpSettings = {
    host: host || 'smtp.gmail.com',
    port: Number(port) || 587,
    user: user.trim(),
    pass: pass.trim(),
    from: from || `"EcoSphere" <${user.trim()}>`,
    service: service || (user.includes('@gmail.com') ? 'gmail' : undefined)
  };

  // Test credentials first to ensure real inbox delivery works
  const testResult = await testSmtpConnection(newConfig);
  if (!testResult.success) {
    return res.status(400).json({
      error: `SMTP authentication failed: ${testResult.message}. For Gmail, please make sure you are using a 16-character Google App Password (not your normal Google login password).`,
      details: testResult
    });
  }

  // Update .env as the authoritative source
  try {
    const envPath = path.join(__dirname, '..', '.env');
    if (fs.existsSync(envPath)) {
      let envContent = fs.readFileSync(envPath, 'utf-8');
      envContent = envContent.replace(/SMTP_USER=.*/, `SMTP_USER=${newConfig.user}`);
      envContent = envContent.replace(/SMTP_PASS=.*/, `SMTP_PASS=${newConfig.pass}`);
      if (newConfig.host) envContent = envContent.replace(/SMTP_HOST=.*/, `SMTP_HOST=${newConfig.host}`);
      if (newConfig.port) envContent = envContent.replace(/SMTP_PORT=.*/, `SMTP_PORT=${newConfig.port}`);
      fs.writeFileSync(envPath, envContent);
    }
  } catch (err) {
    console.warn('Could not update .env file:', err);
  }

  res.json({
    success: true,
    message: `SMTP sender verified and active in .env for ${newConfig.user}! Verification emails will be dispatched using .env credentials.`
  });
});

app.delete('/api/auth/smtp-config', requireAdmin, (req, res) => {
  res.json({ success: true, message: 'SMTP credentials should be modified or cleared directly in .env.' });
});

app.post('/api/auth/test-email', requireAdmin, async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Recipient email address is required.' });
  }

  const dummyLink = `${getFrontendUrl(req)}/verify-email?token=test_${Date.now()}`;
  try {
    const delivery = await sendVerificationEmail(email, 'Valued Eco Member', dummyLink);
    res.json({
      success: true,
      acceptedByRelay: true,
      message: `Test email accepted by SMTP relay (${delivery.messageId})! Please check your inbox and spam folder.`,
      previewUrl: delivery.previewUrl
    });
  } catch (err: any) {
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to dispatch email.',
      details: {
        code: err.code,
        responseCode: err.responseCode,
        response: err.response
      }
    });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = db.findUserByEmail(email);
    if (!user || user.password !== password) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // Sync admin role strictly against ADMIN_EMAIL from .env
    user.role = isAdminEmail(user.email) ? 'admin' : 'user';

    // Generate a fresh 5-minute verification token and send verification email to authenticate sign-in
    const token = `verify_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    user.verificationToken = token;
    user.verificationTokenExpires = Date.now() + 5 * 60 * 1000; // 5 minutes validity
    db.updateUser(user);

    const frontendUrl = getFrontendUrl(req);
    const verificationLink = `${frontendUrl}/verify-email?token=${token}&email=${encodeURIComponent(user.email)}`;

    try {
      const emailDelivery = await sendVerificationEmail(user.email, verificationLink, user.name);

      if (process.env.NODE_ENV !== 'production') {
        console.log(`\n======================================================`);
        console.log(`[EcoSphere Auth Dev] Sign-In Verification for: ${user.email} (valid 5 mins)`);
        console.log(`  Direct Link: ${verificationLink}`);
        console.log(`======================================================\n`);
      }

      return res.json({
        requiresVerification: true,
        unverified: !user.isVerified,
        message: `Verification email sent to ${user.email}. Click "Verify Account" in your inbox within 5 minutes to complete sign-in.`,
        verificationToken: token,
        verificationLink,
        email: user.email,
        acceptedByRelay: true,
        emailDelivery
      });
    } catch (mailError: any) {
      console.error('[Sign-In] Failed to deliver verification email:', mailError);
      return res.status(500).json({
        error: `Credentials verified, but verification email could not be delivered: ${mailError.message || 'SMTP delivery failed'}. You can retry sending the verification email.`,
        requiresVerification: true,
        unverified: !user.isVerified,
        email: user.email,
        verificationToken: token,
        verificationLink,
        details: {
          code: mailError.code,
          responseCode: mailError.responseCode,
          response: mailError.response
        }
      });
    }
  } catch (err: any) {
    console.error('[Sign-In] Server error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error during sign-in.' });
  }
});

// POST /api/auth/forgot-password - verifies email exists and dispatches a 5-min reset link
app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const { email, token: existingToken } = req.body;
    if (!email && !existingToken) {
      return res.status(400).json({ error: 'Email address is required.' });
    }

    let user: User | undefined;
    if (email) {
      user = db.findUserByEmail(String(email).toLowerCase().trim());
    }
    if (!user && existingToken) {
      user = db.findUserByResetToken(String(existingToken));
    }

    if (!user) {
      return res.status(404).json({ error: 'No account found with this email address.' });
    }

    const resetToken = `reset_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = Date.now() + 5 * 60 * 1000; // 5 minutes validity
    db.updateUser(user);

    const frontendUrl = getFrontendUrl(req);
    const resetLink = `${frontendUrl}/reset-password?token=${resetToken}&email=${encodeURIComponent(user.email)}`;

    try {
      const emailDelivery = await sendPasswordResetEmail(user.email, resetLink, user.name);

      if (process.env.NODE_ENV !== 'production') {
        console.log(`\n======================================================`);
        console.log(`[EcoSphere Auth Dev] Password Reset for: ${user.email} (valid 5 mins)`);
        console.log(`  Direct Reset Link: ${resetLink}`);
        console.log(`======================================================\n`);
      }

      return res.json({
        success: true,
        message: `Password reset verification email sent to ${user.email}. Click "Reset Password" in your inbox within 5 minutes.`,
        email: user.email,
        resetToken,
        resetLink,
        acceptedByRelay: true,
        emailDelivery
      });
    } catch (mailError: any) {
      console.error('[Forgot Password] Failed to deliver password reset email:', mailError);
      return res.status(500).json({
        error: `Failed to deliver password reset email: ${mailError.message || 'SMTP delivery failed'}.`,
        details: {
          code: mailError.code,
          responseCode: mailError.responseCode,
          response: mailError.response
        }
      });
    }
  } catch (err: any) {
    console.error('[Forgot Password] Server error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error during password reset request.' });
  }
});

// GET /api/auth/verify-reset-token?token=... - verifies reset link before allowing new password creation
app.get('/api/auth/verify-reset-token', (req, res) => {
  const token = (req.query?.token || req.query?.reset_token) as string | undefined;
  if (!token) {
    return res.status(400).json({ valid: false, error: 'Password reset token is required.' });
  }

  const check = db.verifyResetToken(token);
  if (!check.valid) {
    return res.status(400).json({
      valid: false,
      expired: Boolean(check.expired),
      email: check.email || (req.query?.email as string),
      error: check.error
    });
  }

  return res.json({
    valid: true,
    email: check.email
  });
});

// POST /api/auth/reset-password - updates the user's password after email token verification
app.post('/api/auth/reset-password', (req, res) => {
  const { token, password, confirmPassword } = req.body;

  if (!token) {
    return res.status(400).json({ error: 'Password reset token is required.' });
  }
  if (!password || !confirmPassword) {
    return res.status(400).json({ error: 'New password and confirm password are required.' });
  }
  if (password !== confirmPassword) {
    return res.status(400).json({ error: 'Passwords do not match. Please ensure both passwords match.' });
  }

  const result = db.resetUserPassword(token, password);
  if (!result.success) {
    return res.status(400).json({
      error: result.error || 'Invalid or expired password reset link.',
      expired: Boolean(result.expired),
      email: result.email
    });
  }

  return res.json({
    success: true,
    message: 'Password updated successfully! You can now sign in with your new password.',
    email: result.user?.email
  });
});

app.get('/api/auth/users', (req, res) => {
  const users = db.getUsers().map(({ password, ...u }) => u);
  res.json(users);
});

app.delete('/api/auth/users/:idOrEmail', (req, res) => {
  const { idOrEmail } = req.params;
  const deleted = db.deleteUser(idOrEmail);
  if (!deleted) {
    return res.status(404).json({ error: 'User not found in file database.' });
  }
  res.json({ success: true, message: `User ${idOrEmail} deleted from file database. Email can now be reused for registration.` });
});

app.post('/api/auth/users/reset', (req, res) => {
  db.clearUsers();
  res.json({ success: true, message: 'All users deleted from file database. You can now register with any email ID.' });
});

// ==================== COMPANIES API ====================
app.get('/api/companies', (req, res) => {
  const companies = db.getCompanies();
  res.json(companies);
});

app.post('/api/companies', (req, res) => {
  const body = req.body;
  if (!body.name || !body.headquarters) {
    return res.status(400).json({ error: 'Company name and headquarters are required.' });
  }

  const id = `comp-${Date.now()}`;
  const newCompany: Company = {
    ...body,
    id,
    auditStatus: body.auditStatus || 'VERIFIED_ECO',
    auditScore: body.auditScore || 96
  };

  const saved = db.addCompany(newCompany);
  res.status(201).json(saved);
});

app.patch('/api/companies/:id/status', (req, res) => {
  const { id } = req.params;
  const { status, score, notes } = req.body;

  const updated = db.updateCompanyStatus(id, status, score);
  if (!updated) {
    return res.status(404).json({ error: 'Company not found' });
  }

  if (notes) {
    db.addAudit({
      id: `aud-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      companyName: updated.name,
      companyId: updated.id,
      inspector: 'Admin System Auditor',
      criteriaChecked: 'Status Update & Eco Registration Compliance',
      complianceRating: status === 'VERIFIED_ECO' || status === 'VERIFIED_USA_ECO' ? 100 : status === 'FLAGGED' ? 45 : 75,
      status: status === 'VERIFIED_ECO' || status === 'VERIFIED_USA_ECO' ? 'PASSED' : status === 'FLAGGED' ? 'FLAGGED' : 'IN_REVIEW',
      notes: notes,
      verificationEvidence: `Audited at ${new Date().toLocaleDateString()}`
    });
  }

  res.json(updated);
});

const VALID_PRODUCT_CATEGORIES = new Set([
  'Home & Kitchen',
  'Personal Care & Wellness',
  'Apparel & Footwear',
  'Zero Waste Essentials',
  'Eco Cleaning',
  'Outdoor & Everyday'
]);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_PRODUCT_IMAGE_URL =
  'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800&fit=crop&q=80';

function getConfiguredAdminSecret(): string {
  return (process.env.ADMIN_SECRET || '').trim();
}

function adminAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const configuredSecret = getConfiguredAdminSecret();
  if (!configuredSecret) {
    return res.status(401).json({
      error: 'Unauthorized: ADMIN_SECRET is not configured on the server.'
    });
  }

  const providedSecret = (req.header('x-admin-secret') || '').trim();
  if (!providedSecret) {
    return res.status(401).json({
      error: 'Unauthorized: missing x-admin-secret header.'
    });
  }

  const expectedBuf = Buffer.from(configuredSecret, 'utf8');
  const providedBuf = Buffer.from(providedSecret, 'utf8');
  const isValid =
    expectedBuf.length === providedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, providedBuf);

  if (!isValid) {
    return res.status(401).json({
      error: 'Unauthorized: invalid admin secret.'
    });
  }

  return next();
}

// ==================== ADMIN PRODUCT & BRAND ONBOARDING API ====================
app.post('/api/admin/verify', adminAuth, (_req, res) => {
  return res.json({ valid: true, authenticated: true });
});

app.get('/api/admin/products', adminAuth, async (_req, res) => {
  try {
    const products = await db.getAdminProductsAsync();
    return res.json(products);
  } catch (err: any) {
    console.error('[Admin API] Error fetching admin products:', err);
    return res.status(500).json({ error: err?.message || 'Failed to load admin products.' });
  }
});

app.post('/api/admin/products', adminAuth, async (req, res) => {
  try {
    const body = req.body || {};

    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const brandId = typeof body.brandId === 'string' ? body.brandId.trim() : '';
    const brandName = typeof body.brandName === 'string' ? body.brandName.trim() : '';
    const brandEmail = typeof body.brandEmail === 'string' ? body.brandEmail.trim() : '';
    const rawPrice = body.priceUsd;
    const priceUsd =
      typeof rawPrice === 'number'
        ? rawPrice
        : typeof rawPrice === 'string' && rawPrice.trim() !== ''
        ? Number(rawPrice)
        : NaN;

    if (!title) {
      return res.status(400).json({ error: 'Product title is required.' });
    }
    if (!Number.isFinite(priceUsd) || priceUsd <= 0) {
      return res.status(400).json({ error: 'Valid priceUsd greater than 0 is required.' });
    }
    if (!brandId) {
      return res.status(400).json({ error: 'brandId is required.' });
    }
    if (!brandName) {
      return res.status(400).json({ error: 'brandName is required.' });
    }
    if (!brandEmail || !EMAIL_REGEX.test(brandEmail)) {
      return res.status(400).json({ error: 'A valid brandEmail address is required.' });
    }

    let commissionPercent = 15;
    if (
      body.commissionPercent !== undefined &&
      body.commissionPercent !== null &&
      body.commissionPercent !== ''
    ) {
      const parsedCommission = Number(body.commissionPercent);
      if (!Number.isFinite(parsedCommission) || parsedCommission < 0 || parsedCommission > 100) {
        return res.status(400).json({
          error: 'commissionPercent must be a number between 0 and 100.'
        });
      }
      commissionPercent = Number(parsedCommission.toFixed(2));
    }

    const rawCategory = typeof body.category === 'string' ? body.category.trim() : '';
    const category = (rawCategory || 'Home & Kitchen') as Product['category'];
    const sku = typeof body.sku === 'string' && body.sku.trim() ? body.sku.trim() : undefined;
    const rawImageUrl = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
    const imageUrl = rawImageUrl || DEFAULT_PRODUCT_IMAGE_URL;
    const description =
      typeof body.description === 'string' && body.description.trim()
        ? body.description.trim()
        : `${title} crafted by ${brandName}. Zero single-use plastics and carbon-neutral fulfillment.`;
    const shortDescription =
      description.length > 140 ? `${description.slice(0, 137)}...` : description;

    const normalizedPrice = Number(priceUsd.toFixed(2));
    const uniqueId = `prod-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;

    const newProduct: Product = {
      id: uniqueId,
      name: title,
      title,
      companyId: brandId,
      brandId,
      companyName: brandName,
      brandName,
      brandEmail,
      commissionPercent,
      price: normalizedPrice,
      priceUsd: normalizedPrice,
      category,
      ...(sku ? { sku } : {}),
      imageUrl,
      images: [imageUrl],
      description,
      shortDescription,
      rating: 5.0,
      reviewCount: 0,
      stock: 50,
      isAvailableWorldwide: true,
      certifications: ['100% Plastic Free', 'Climate Neutral Certified'],
      ecoFeatures: ['Verified Eco Partner', 'Zero Single-Use Plastics'],
      materials: ['Sustainably Sourced Materials'],
      packagingType: '100% Recycled Kraft Paper',
      plasticSavedLbs: 1.5,
      co2OffsetKg: 3.0,
      countryOfOrigin: typeof body.countryOfOrigin === 'string' && body.countryOfOrigin.trim() ? body.countryOfOrigin.trim() : 'Global',
      createdAt: new Date().toISOString()
    };

    const created = await db.insertAdminProductAsync(newProduct);
    return res.status(201).json(created);
  } catch (err: any) {
    console.error('[Admin API] Error creating admin product:', err);
    return res.status(500).json({ error: err?.message || 'Failed to create product.' });
  }
});

app.delete('/api/admin/products/:id', adminAuth, async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!id) {
      return res.status(400).json({ error: 'Product _id is required.' });
    }
    const deleted = await db.deleteAdminProductAsync(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    return res.json({ success: true, deletedId: id, message: 'Product deleted from catalog.' });
  } catch (err: any) {
    console.error('[Admin API] Error deleting admin product:', err);
    return res.status(500).json({ error: err?.message || 'Failed to delete product.' });
  }
});

// ==================== PRODUCTS API ====================
app.get('/api/products', (req, res) => {
  const products = db.getPublicProducts();
  res.json(products);
});

app.post('/api/products', (req, res) => {
  const body = req.body;
  if (!body.name || !body.price || !body.companyId) {
    return res.status(400).json({ error: 'Missing required product fields.' });
  }

  const id = `prod-${Date.now()}`;
  const newProduct: Product = {
    ...body,
    id,
    countryOfOrigin: body.countryOfOrigin || 'Global',
    rating: body.rating || 5.0,
    reviewCount: body.reviewCount || 1
  };

  const saved = db.addProduct(newProduct);
  res.status(201).json(saved);
});

app.put('/api/products/:id', (req, res) => {
  const { id } = req.params;
  const updated = db.updateProduct(id, req.body);
  if (!updated) {
    return res.status(404).json({ error: 'Product not found' });
  }
  res.json(updated);
});

app.delete('/api/products/:id', (req, res) => {
  const { id } = req.params;
  const success = db.deleteProduct(id);
  if (!success) {
    return res.status(404).json({ error: 'Product not found' });
  }
  res.json({ success: true, message: 'Product deleted from catalog' });
});

// ==================== ORDERS API ====================
const issuedOrderIds = new Set<string>();
const issuedOrderNumbers = new Set<string>();

async function generateUniqueOrderIdentifiers(): Promise<{ id: string; orderNumber: string }> {
  const existingOrders = db.getOrders();
  const existingIds = new Set(existingOrders.map((o) => o.id));
  const existingNumbers = new Set(existingOrders.map((o) => o.orderNumber));

  const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');

  let id = '';
  do {
    id = `ord-${crypto.randomUUID()}`;
  } while (existingIds.has(id) || issuedOrderIds.has(id));
  issuedOrderIds.add(id);

  let orderNumber = '';
  do {
    const uniqueToken = crypto.randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase();
    orderNumber = `ECO-${dateStamp}-${uniqueToken}`;
  } while (
    existingNumbers.has(orderNumber) ||
    issuedOrderNumbers.has(orderNumber) ||
    (await db.hasOrderNumberAsync(orderNumber))
  );
  issuedOrderNumbers.add(orderNumber);

  return { id, orderNumber };
}

function splitOrderIntoVendorSubOrders(
  parentOrder: Omit<Order, 'subOrders'>,
  destinationCode: string
): VendorSubOrder[] {
  const existingSubOrderIds = new Set(db.getAllSubOrders().map((s) => s.id));
  const groupedByVendor = new Map<string, { vendorName: string; items: CartItem[] }>();

  for (const item of parentOrder.items) {
    const vendorId = item.product?.companyId || 'unknown-vendor';
    const vendorName = item.product?.companyName || 'Verified Eco Partner';
    const existing = groupedByVendor.get(vendorId);
    if (existing) {
      existing.items.push(item);
    } else {
      groupedByVendor.set(vendorId, { vendorName, items: [item] });
    }
  }

  const subOrders: VendorSubOrder[] = [];
  let vendorIndex = 1;

  for (const [vendorId, group] of groupedByVendor.entries()) {
    let subId = '';
    do {
      subId = `sub-${crypto.randomUUID()}`;
    } while (existingSubOrderIds.has(subId));
    existingSubOrderIds.add(subId);

    const vendorSubtotal = Number(
      group.items.reduce((sum, it) => sum + it.product.price * it.quantity, 0).toFixed(2)
    );
    const vendorPlastic = Number(
      group.items.reduce((sum, it) => sum + (it.product.plasticSavedLbs || 1.5) * it.quantity, 0).toFixed(1)
    );
    const vendorCo2 = Number(
      group.items.reduce((sum, it) => sum + (it.product.co2OffsetKg || 4.0) * it.quantity, 0).toFixed(1)
    );

    subOrders.push({
      id: subId,
      subOrderNumber: `${parentOrder.orderNumber}-V${vendorIndex}`,
      parentOrderId: parentOrder.id,
      parentOrderNumber: parentOrder.orderNumber,
      vendorId,
      vendorName: group.vendorName,
      items: group.items,
      subtotal: vendorSubtotal,
      status: parentOrder.status,
      paymentStatus: parentOrder.paymentStatus,
      trackingNumber: `${destinationCode}-CARB-ZERO-${Math.floor(100000 + Math.random() * 900000)}-V${vendorIndex}`,
      plasticEliminatedLbs: vendorPlastic,
      co2OffsetKg: vendorCo2,
      date: parentOrder.date,
      customerName: parentOrder.customerName,
      customerEmail: parentOrder.customerEmail,
      destinationCountry: parentOrder.destinationCountry,
      destinationCity: parentOrder.destinationCity,
      shippingAddress: parentOrder.shippingAddress,
      packagingOption: parentOrder.packagingOption,
      currency: parentOrder.currency
    });
    vendorIndex += 1;
  }

  return subOrders;
}

app.get('/api/orders', (req, res) => {
  const orders = db.getOrders();
  res.json(orders);
});

app.post('/api/orders', async (req, res) => {
  const body = req.body;
  if (!body.customerName || !body.items || body.items.length === 0) {
    return res.status(400).json({ error: 'Customer name and order items are required.' });
  }

  const { id, orderNumber } = await generateUniqueOrderIdentifiers();
  const matchedDest = WORLDWIDE_DESTINATIONS.find((d) => d.name === body.destinationCountry);
  const destCode = matchedDest?.code || 'US';

  const baseOrder: Omit<Order, 'subOrders'> = {
    id,
    orderNumber,
    date: new Date().toISOString().split('T')[0],
    customerName: body.customerName,
    customerEmail: body.customerEmail || 'eco.customer@worldwide.com',
    destinationCountry: body.destinationCountry || 'United States',
    destinationCity: body.destinationCity || 'Global City',
    shippingAddress: body.shippingAddress || '123 Earth Way',
    items: body.items,
    subtotal: body.subtotal,
    shippingFee: body.shippingFee,
    packagingOption: body.packagingOption || '100% Recycled Kraft Paper',
    total: body.total,
    currency: body.currency || 'USD',
    status: 'Processing',
    paymentStatus: 'paid',
    plasticEliminatedLbs: body.plasticEliminatedLbs || 4.5,
    co2OffsetKg: body.co2OffsetKg || 9.2,
    trackingNumber: `${destCode}-CARB-ZERO-${Math.floor(100000 + Math.random() * 900000)}`
  };

  const newOrder: Order = {
    ...baseOrder,
    subOrders: splitOrderIntoVendorSubOrders(baseOrder, destCode)
  };

  const saved = db.addOrder(newOrder);
  const emailDelivery = await dispatchOrderConfirmationEmailOnce({
    order: saved,
    paymentMethod: body.paymentMethod || 'Card Payment',
    paidAt: new Date().toLocaleString(),
    carrier: matchedDest?.carbonNeutralCarrier,
    estimatedDelivery: matchedDest?.estimatedDeliveryDays,
    isDemo: Boolean(body.isDemo)
  });

  res.status(201).json({ ...saved, emailDelivery });
});

app.patch('/api/orders/:id/status', (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const updated = db.updateOrderStatus(id, status);
  if (!updated) {
    return res.status(404).json({ error: 'Order not found' });
  }
  res.json(updated);
});

// Vendor-isolated sub-order fulfillment endpoints (each local shop only sees and fulfills its own items)
app.get('/api/vendors/:vendorId/sub-orders', (req, res) => {
  const { vendorId } = req.params;
  const vendorSubOrders = db.getVendorSubOrders(vendorId);
  res.json(vendorSubOrders);
});

app.patch('/api/vendors/:vendorId/sub-orders/:subOrderId/status', (req, res) => {
  const { vendorId, subOrderId } = req.params;
  const { status } = req.body || {};

  if (!status) {
    return res.status(400).json({ error: 'Fulfillment status is required.' });
  }

  const result = db.updateVendorSubOrderStatus(subOrderId, status, vendorId);
  if (!result) {
    return res.status(404).json({ error: 'Vendor sub-order not found.' });
  }
  if (result.forbidden) {
    return res.status(403).json({ error: 'Access denied: this sub-order belongs to another store.' });
  }

  return res.json({
    subOrder: result.subOrder,
    parentOrder: result.parentOrder
  });
});

app.patch('/api/sub-orders/:subOrderId/status', (req, res) => {
  const { subOrderId } = req.params;
  const { status } = req.body || {};

  if (!status) {
    return res.status(400).json({ error: 'Fulfillment status is required.' });
  }

  const result = db.updateVendorSubOrderStatus(subOrderId, status);
  if (!result) {
    return res.status(404).json({ error: 'Sub-order not found.' });
  }

  return res.json({
    subOrder: result.subOrder,
    parentOrder: result.parentOrder
  });
});

// ==================== STRIPE PAYMENTS API ====================
app.get('/api/payments/config', (_req, res) => {
  const publishableKey = getStripePublishableKey();
  return res.json({
    publishableKey,
    isTestMode: publishableKey.startsWith('pk_test_'),
    configured: Boolean(publishableKey)
  });
});

app.post('/api/payments/calculate-tax', async (req, res) => {
  try {
    const {
      items,
      destinationCountry,
      destinationCity,
      destinationState,
      shippingAddress,
      postalCode,
      shippingFeeUsd
    } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart items are required to calculate tax.' });
    }

    const catalogProducts = db.getProducts();
    const resolvedItems: CartItem[] = [];

    for (const rawItem of items) {
      const productId = rawItem?.productId || rawItem?.product?.id;
      const quantity = Number(rawItem?.quantity);

      if (!productId || !Number.isInteger(quantity) || quantity <= 0) {
        return res.status(400).json({ error: 'Invalid cart item or quantity.' });
      }

      const dbProduct = catalogProducts.find((p) => p.id === productId);
      if (dbProduct) {
        resolvedItems.push({ product: db.toPublicProduct(dbProduct), quantity });
      } else if (rawItem?.product && typeof rawItem.product.price === 'number') {
        resolvedItems.push({ product: rawItem.product, quantity });
      } else {
        return res.status(400).json({ error: `Product not found in catalog: ${productId}` });
      }
    }

    const taxResult = await calculateStripeTax({
      items: resolvedItems,
      shippingFeeUsd: typeof shippingFeeUsd === 'number' ? shippingFeeUsd : 0,
      destinationCountry,
      destinationCity,
      destinationState,
      shippingAddress,
      postalCode
    });

    return res.json(taxResult);
  } catch (err: any) {
    console.error('[Stripe Tax] Error in calculate-tax:', err);
    return res.status(500).json({ error: err?.message || 'Failed to calculate Stripe Tax.' });
  }
});

app.post('/api/payments/create-payment-intent', async (req, res) => {
  try {
    const {
      items,
      customerName,
      customerEmail,
      destinationCountry,
      destinationCity,
      destinationState,
      shippingAddress,
      postalCode,
      packagingOption,
      currency
    } = req.body || {};

    if (!customerName || typeof customerName !== 'string' || !customerName.trim()) {
      return res.status(400).json({ error: 'Customer name is required.' });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart items are required to initiate payment.' });
    }

    // Recalculate prices and totals strictly on the server from server/data/db.json
    const catalogProducts = db.getProducts();
    const resolvedItems: CartItem[] = [];
    let subtotalUsd = 0;
    let totalPlasticLbs = 0;
    let totalCo2Kg = 0;

    for (const rawItem of items) {
      const productId = rawItem?.productId || rawItem?.product?.id;
      const quantity = Number(rawItem?.quantity);

      if (!productId || !Number.isInteger(quantity) || quantity <= 0) {
        return res.status(400).json({ error: 'Invalid cart item or quantity.' });
      }

      const dbProduct = catalogProducts.find((p) => p.id === productId);
      if (!dbProduct) {
        return res.status(400).json({ error: `Product not found in catalog: ${productId}` });
      }

      resolvedItems.push({ product: db.toPublicProduct(dbProduct), quantity });
      subtotalUsd += dbProduct.price * quantity;
      totalPlasticLbs += (dbProduct.plasticSavedLbs || 1.5) * quantity;
      totalCo2Kg += (dbProduct.co2OffsetKg || 4.0) * quantity;
    }

    subtotalUsd = Number(subtotalUsd.toFixed(2));

    const matchedDestination =
      WORLDWIDE_DESTINATIONS.find((d) => d.name === destinationCountry) ||
      WORLDWIDE_DESTINATIONS.find((d) => d.code === 'US') ||
      WORLDWIDE_DESTINATIONS[0];

    const shippingFeeUsd = 0;

    const resolvedPackaging =
      typeof packagingOption === 'string' && packagingOption.trim()
        ? packagingOption.trim()
        : '100% Recycled Kraft Paper';

    const taxResult = await calculateStripeTax({
      items: resolvedItems,
      shippingFeeUsd,
      destinationCountry: matchedDestination.name,
      destinationCity,
      destinationState,
      shippingAddress,
      postalCode
    });

    const totalUsd = Number((subtotalUsd + shippingFeeUsd + taxResult.taxAmountUsd).toFixed(2));
    const amountInCents = Math.round(totalUsd * 100);

    if (amountInCents < 50) {
      return res.status(400).json({ error: 'Order total must be at least $0.50 USD.' });
    }

    let stripe: Stripe;
    try {
      stripe = getStripeClient();
    } catch (configErr: any) {
      return res.status(503).json({
        error: configErr.message || 'Stripe payment gateway is not configured on the server.'
      });
    }

    const publishableKey = getStripePublishableKey();
    const secretKey = (process.env.STRIPE_SECRET_KEY || '').trim();
    const secretIsTest = secretKey.startsWith('sk_test_');
    const secretIsLive = secretKey.startsWith('sk_live_');
    const pubIsTest = publishableKey.startsWith('pk_test_');
    const pubIsLive = publishableKey.startsWith('pk_live_');

    if ((secretIsTest && pubIsLive) || (secretIsLive && pubIsTest)) {
      return res.status(400).json({
        error: `Stripe key mode mismatch: STRIPE_SECRET_KEY is in ${
          secretIsTest ? 'test (sk_test_)' : 'live (sk_live_)'
        } mode, but the publishable key is in ${
          pubIsTest ? 'test (pk_test_)' : 'live (pk_live_)'
        } mode. Pair pk_test_ with sk_test_ or pk_live_ with sk_live_.`
      });
    }

    const cleanEmail =
      typeof customerEmail === 'string' && customerEmail.trim()
        ? customerEmail.trim()
        : 'eco.customer@worldwide.com';

    const { id: uniqueOrderId, orderNumber: uniqueOrderNumber } = await generateUniqueOrderIdentifiers();

    const basePendingOrder: Omit<Order, 'subOrders'> = {
      id: uniqueOrderId,
      orderNumber: uniqueOrderNumber,
      date: new Date().toISOString().split('T')[0],
      customerName: customerName.trim(),
      customerEmail: cleanEmail,
      destinationCountry: matchedDestination.name,
      destinationCity:
        typeof destinationCity === 'string' && destinationCity.trim()
          ? destinationCity.trim()
          : 'Global City',
      shippingAddress:
        typeof shippingAddress === 'string' && shippingAddress.trim()
          ? shippingAddress.trim()
          : '123 Earth Way',
      items: resolvedItems,
      subtotal: subtotalUsd,
      shippingFee: shippingFeeUsd,
      taxAmount: taxResult.taxAmountUsd,
      taxRatePercent: taxResult.taxRatePercent,
      taxCalculationId: taxResult.taxCalculationId,
      taxSource: taxResult.source,
      taxBreakdown: taxResult.taxBreakdown,
      packagingOption: resolvedPackaging,
      total: totalUsd,
      currency: currency || 'USD',
      status: 'Processing',
      paymentStatus: 'pending',
      plasticEliminatedLbs: Number(totalPlasticLbs.toFixed(1)),
      co2OffsetKg: Number(totalCo2Kg.toFixed(1)),
      trackingNumber: `${matchedDestination.code}-CARB-ZERO-${Math.floor(100000 + Math.random() * 900000)}`
    };

    const vendorSubOrders = splitOrderIntoVendorSubOrders(basePendingOrder, matchedDestination.code);

    const pendingOrder: Order = {
      ...basePendingOrder,
      subOrders: vendorSubOrders
    };

    const savedOrder = db.addOrder(pendingOrder);
    await db.flushMongoSync();

    try {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: amountInCents,
        currency: 'usd',
        automatic_payment_methods: { enabled: true },
        receipt_email: cleanEmail.includes('@') ? cleanEmail : undefined,
        shipping: {
          name: customerName.trim(),
          address: {
            line1:
              typeof shippingAddress === 'string' && shippingAddress.trim()
                ? shippingAddress.trim()
                : '123 Earth Way',
            city:
              typeof destinationCity === 'string' && destinationCity.trim()
                ? destinationCity.trim()
                : 'Global City',
            postal_code:
              typeof postalCode === 'string' && postalCode.trim()
                ? postalCode.trim()
                : undefined,
            country: matchedDestination.code
          }
        },
        metadata: {
          orderId: savedOrder.id,
          orderNumber: savedOrder.orderNumber,
          vendorCount: String(vendorSubOrders.length),
          subOrderIds: vendorSubOrders.map((s) => s.id).join(',').slice(0, 500),
          taxAmountUsd: String(taxResult.taxAmountUsd),
          taxSource: taxResult.source,
          ...(taxResult.taxCalculationId ? { taxCalculationId: taxResult.taxCalculationId } : {})
        }
      });

      db.updateOrderPayment(savedOrder.id, {
        paymentIntentId: paymentIntent.id
      });
      await db.flushMongoSync();

      return res.status(201).json({
        clientSecret: paymentIntent.client_secret,
        publishableKey,
        orderId: savedOrder.id,
        orderNumber: savedOrder.orderNumber,
        paymentIntentId: paymentIntent.id,
        subOrders: vendorSubOrders,
        amount: amountInCents,
        subtotalUsd,
        taxAmountUsd: taxResult.taxAmountUsd,
        taxRatePercent: taxResult.taxRatePercent,
        taxCalculationId: taxResult.taxCalculationId,
        taxSource: taxResult.source,
        taxBreakdown: taxResult.taxBreakdown,
        totalUsd
      });
    } catch (stripeErr: any) {
      db.updateOrderPayment(savedOrder.id, { paymentStatus: 'failed' });
      console.error('[Stripe] Failed to create PaymentIntent:', stripeErr);
      return res.status(502).json({
        error: stripeErr?.message || 'Unable to initialize Stripe payment. Please try again.'
      });
    }
  } catch (err: any) {
    console.error('[Stripe] Error in create-payment-intent:', err);
    return res.status(500).json({ error: err?.message || 'Failed to create payment intent.' });
  }
});

app.post('/api/payments/confirm-order', async (req, res) => {
  try {
    const { orderId, paymentIntentId } = req.body || {};

    if (!paymentIntentId || typeof paymentIntentId !== 'string') {
      return res.status(400).json({ error: 'paymentIntentId is required.' });
    }

    let stripe: Stripe;
    try {
      stripe = getStripeClient();
    } catch (configErr: any) {
      return res.status(503).json({
        error: configErr.message || 'Stripe payment gateway is not configured on the server.'
      });
    }

    const publishableKey = getStripePublishableKey();
    const secretKey = (process.env.STRIPE_SECRET_KEY || '').trim();
    const secretIsTest = secretKey.startsWith('sk_test_');
    const secretIsLive = secretKey.startsWith('sk_live_');
    const pubIsTest = publishableKey.startsWith('pk_test_');
    const pubIsLive = publishableKey.startsWith('pk_live_');

    if ((secretIsTest && pubIsLive) || (secretIsLive && pubIsTest)) {
      return res.status(400).json({
        error: `Stripe key mode mismatch: STRIPE_SECRET_KEY is in ${
          secretIsTest ? 'test (sk_test_)' : 'live (sk_live_)'
        } mode, but the publishable key is in ${
          pubIsTest ? 'test (pk_test_)' : 'live (pk_live_)'
        } mode. Pair pk_test_ with sk_test_ or pk_live_ with sk_live_.`
      });
    }

    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId, {
      expand: ['payment_method']
    });
    const resolvedOrderId =
      (typeof orderId === 'string' && orderId.trim()) ||
      paymentIntent.metadata?.orderId;

    const order =
      (resolvedOrderId ? await db.getOrderByIdAsync(resolvedOrderId) : undefined) ||
      (await db.getOrderByPaymentIntentIdAsync(paymentIntent.id));

    if (!order) {
      return res.status(404).json({ error: 'Matching order not found.' });
    }

    // Verify PaymentIntent belongs to this order
    if (
      (paymentIntent.metadata?.orderId && paymentIntent.metadata.orderId !== order.id) ||
      (order.paymentIntentId && order.paymentIntentId !== paymentIntent.id)
    ) {
      return res.status(403).json({ error: 'PaymentIntent does not match this order.' });
    }

    if (paymentIntent.status === 'succeeded') {
      let updatedOrder = db.updateOrderPayment(order.id, {
        paymentStatus: 'paid',
        paymentIntentId: paymentIntent.id
      }) || order;

      updatedOrder = await ensureStripeTaxTransactionCommitted(
        updatedOrder,
        paymentIntent.metadata?.taxCalculationId
      );

      const paymentMethodLabel = extractStripePaymentMethodLabel(paymentIntent);
      const paidAt = new Date((paymentIntent.created || Math.floor(Date.now() / 1000)) * 1000).toLocaleString();
      const emailDelivery = await dispatchOrderConfirmationEmailOnce({
        order: updatedOrder,
        paymentMethod: paymentMethodLabel,
        paidAt,
        isDemo: false
      });

      return res.json({
        success: true,
        order: updatedOrder,
        paymentMethod: paymentMethodLabel,
        paidAt,
        emailDelivery
      });
    }

    if (paymentIntent.status === 'processing') {
      const updatedOrder = db.updateOrderPayment(order.id, {
        paymentStatus: 'pending',
        paymentIntentId: paymentIntent.id
      });
      return res.json({ success: true, processing: true, order: updatedOrder });
    }

    if (paymentIntent.status === 'canceled' || paymentIntent.last_payment_error) {
      db.updateOrderPayment(order.id, {
        paymentStatus: 'failed',
        paymentIntentId: paymentIntent.id
      });
    }

    return res.status(400).json({
      error:
        paymentIntent.last_payment_error?.message ||
        `Payment has not succeeded yet (status: ${paymentIntent.status}).`
    });
  } catch (err: any) {
    console.error('[Stripe] Error in confirm-order:', err);
    return res.status(500).json({ error: err?.message || 'Failed to confirm order payment.' });
  }
});

// Send purchase & payment confirmation email (used by Demo Checkout and manual receipt triggers)
app.post('/api/payments/send-confirmation-email', async (req, res) => {
  try {
    const { order, paymentMethod, paidAt, carrier, estimatedDelivery, isDemo } = req.body || {};

    if (!order || !order.orderNumber || !order.customerEmail) {
      return res.status(400).json({
        success: false,
        error: 'Order details and a valid customerEmail are required.'
      });
    }

    const emailDelivery = await dispatchOrderConfirmationEmailOnce({
      order,
      paymentMethod,
      paidAt,
      carrier,
      estimatedDelivery,
      isDemo: Boolean(isDemo)
    });

    if (!emailDelivery.success) {
      return res.status(502).json({
        success: false,
        error: emailDelivery.error || 'Failed to deliver purchase confirmation email.',
        emailDelivery
      });
    }

    return res.json({
      success: true,
      emailDelivery
    });
  } catch (err: any) {
    console.error('[EcoSphere Mailer] Error in send-confirmation-email:', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Unexpected error sending purchase confirmation email.'
    });
  }
});

// ==================== AUDITS API ====================
app.get('/api/audits', (req, res) => {
  const audits = db.getAudits();
  res.json(audits);
});

app.post('/api/audits', (req, res) => {
  const { companyId, inspector, notes } = req.body;
  const companies = db.getCompanies();
  const comp = companies.find((c) => c.id === companyId);
  if (!comp) {
    return res.status(404).json({ error: 'Company not found' });
  }

  const hasRegisteredLocation = Boolean(comp.headquarters && comp.headquarters.trim());
  const score = hasRegisteredLocation ? 98 : 45;
  const status = score >= 90 ? 'PASSED' : 'FLAGGED';

  const newAudit: AuditRecord = {
    id: `aud-${Date.now()}`,
    timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
    companyName: comp.name,
    companyId: comp.id,
    inspector: inspector || 'Chief Eco Compliance Auditor',
    criteriaChecked: 'Strict eco registration & verified green supply chain',
    complianceRating: score,
    status,
    notes: notes || 'Verified compliance across packaging, non-toxic formulations, and living-wage labor.',
    verificationEvidence: `Audit Registry ID: #VER-ECO-${Date.now().toString().slice(-6)}`
  };

  const saved = db.addAudit(newAudit);
  db.updateCompanyStatus(companyId, status === 'PASSED' ? 'VERIFIED_ECO' : 'FLAGGED', score);

  res.status(201).json(saved);
});

// ==================== STATS API ====================
app.get('/api/stats', (req, res) => {
  const companies = db.getCompanies();
  const products = db.getProducts();
  const orders = db.getOrders();

  const totalRev = orders.reduce((sum, o) => sum + o.total, 0) + 142850;
  const plasticEliminated = orders.reduce((sum, o) => sum + o.plasticEliminatedLbs, 0) + 312450;
  const co2Offset = orders.reduce((sum, o) => sum + o.co2OffsetKg, 0) + 895400;

  const stats: AdminStats = {
    totalRevenueUsd: totalRev,
    activeUsBrands: companies.filter((c) => c.auditStatus === 'VERIFIED_ECO' || c.auditStatus === 'VERIFIED_USA_ECO').length,
    verifiedProducts: products.length,
    worldwideOrdersCount: orders.length + 1840,
    plasticSavedLbsCumulative: plasticEliminated,
    co2OffsetKgCumulative: co2Offset,
    countriesShippedTo: 47
  };

  res.json(stats);
});

if (!process.env.VERCEL) {
  // Serve built frontend in production (e.g., Render Web Service)
  const distDir = path.join(__dirname, '..', 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        return next();
      }
      return res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(Number(PORT), '0.0.0.0', async () => {
    console.log(`🌿 EcoSphere Backend REST Server listening on port ${PORT}`);
    console.log(`   API endpoints available at http://localhost:${PORT}/api/`);
    await ensureMongoReady();
    await validateSmtpOnStartup();
  });

  const shutdownGracefully = async () => {
    await db.disconnectMongo();
    process.exit(0);
  };
  process.on('SIGINT', shutdownGracefully);
  process.on('SIGTERM', shutdownGracefully);
}

export default app;
