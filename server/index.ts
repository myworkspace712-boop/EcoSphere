import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import type Stripe from 'stripe';
import { fileURLToPath } from 'url';
import { db } from './db.ts';
import { getStripeClient, getStripeWebhookSecret } from './stripe.ts';
import { 
  sendVerificationEmail, 
  sendPasswordResetEmail,
  getSmtpConfig, 
  testSmtpConnection, 
  validateSmtpOnStartup, 
  SmtpSettings 
} from './mailer.ts';
import { WORLDWIDE_DESTINATIONS } from '../src/data/mockData.ts';
import { Company, Product, CartItem, Order, AuditRecord, AdminStats, User } from '../src/types/index.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());

// Stripe Webhook MUST be registered with express.raw() BEFORE express.json()
app.post(
  '/api/payments/webhook',
  express.raw({ type: 'application/json' }),
  (req, res) => {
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
          db.updateOrderPayment(order.id, {
            paymentStatus: 'paid',
            paymentIntentId: paymentIntent.id
          });
          console.log(`[Stripe Webhook] Order ${order.orderNumber} (${order.id}) marked as paid.`);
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
    auditStatus: body.auditStatus || 'VERIFIED_USA_ECO',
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
      complianceRating: status === 'VERIFIED_USA_ECO' ? 100 : status === 'FLAGGED' ? 45 : 75,
      status: status === 'VERIFIED_USA_ECO' ? 'PASSED' : status === 'FLAGGED' ? 'FLAGGED' : 'IN_REVIEW',
      notes: notes,
      verificationEvidence: `Audited at ${new Date().toLocaleDateString()}`
    });
  }

  res.json(updated);
});

// ==================== PRODUCTS API ====================
app.get('/api/products', (req, res) => {
  const products = db.getProducts();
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
    countryOfOrigin: 'USA',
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
app.get('/api/orders', (req, res) => {
  const orders = db.getOrders();
  res.json(orders);
});

app.post('/api/orders', (req, res) => {
  const body = req.body;
  if (!body.customerName || !body.items || body.items.length === 0) {
    return res.status(400).json({ error: 'Customer name and order items are required.' });
  }

  const newOrder: Order = {
    id: `ord-${Date.now()}`,
    orderNumber: `ECO-US-${Math.floor(10000 + Math.random() * 90000)}`,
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
    plasticEliminatedLbs: body.plasticEliminatedLbs || 4.5,
    co2OffsetKg: body.co2OffsetKg || 9.2,
    trackingNumber: `CARB-ZERO-${Math.floor(100000 + Math.random() * 900000)}`
  };

  const saved = db.addOrder(newOrder);
  res.status(201).json(saved);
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

// ==================== STRIPE PAYMENTS API ====================
app.post('/api/payments/create-payment-intent', async (req, res) => {
  try {
    const {
      items,
      customerName,
      customerEmail,
      destinationCountry,
      destinationCity,
      shippingAddress,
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

      resolvedItems.push({ product: dbProduct, quantity });
      subtotalUsd += dbProduct.price * quantity;
      totalPlasticLbs += (dbProduct.plasticSavedLbs || 1.5) * quantity;
      totalCo2Kg += (dbProduct.co2OffsetKg || 4.0) * quantity;
    }

    subtotalUsd = Number(subtotalUsd.toFixed(2));

    const matchedDestination =
      WORLDWIDE_DESTINATIONS.find((d) => d.name === destinationCountry) ||
      WORLDWIDE_DESTINATIONS.find((d) => d.code === 'US') ||
      WORLDWIDE_DESTINATIONS[0];

    const shippingFeeUsd =
      subtotalUsd >= matchedDestination.freeShippingThresholdUsd
        ? 0
        : matchedDestination.shippingCostUsd;

    const resolvedPackaging =
      typeof packagingOption === 'string' && packagingOption.trim()
        ? packagingOption.trim()
        : '100% Recycled Kraft Paper';
    const packagingFeeUsd = resolvedPackaging.includes('Mushroom') ? 3.0 : 0.0;

    const totalUsd = Number((subtotalUsd + shippingFeeUsd + packagingFeeUsd).toFixed(2));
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

    const cleanEmail =
      typeof customerEmail === 'string' && customerEmail.trim()
        ? customerEmail.trim()
        : 'eco.customer@worldwide.com';

    const pendingOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNumber: `ECO-US-${Math.floor(10000 + Math.random() * 90000)}`,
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
      packagingOption: resolvedPackaging,
      total: totalUsd,
      currency: currency || 'USD',
      status: 'Processing',
      paymentStatus: 'pending',
      plasticEliminatedLbs: Number(totalPlasticLbs.toFixed(1)),
      co2OffsetKg: Number(totalCo2Kg.toFixed(1)),
      trackingNumber: `${matchedDestination.code}-CARB-ZERO-${Math.floor(100000 + Math.random() * 900000)}`
    };

    const savedOrder = db.addOrder(pendingOrder);

    try {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: amountInCents,
        currency: 'usd',
        automatic_payment_methods: { enabled: true },
        receipt_email: cleanEmail.includes('@') ? cleanEmail : undefined,
        metadata: {
          orderId: savedOrder.id,
          orderNumber: savedOrder.orderNumber
        }
      });

      db.updateOrderPayment(savedOrder.id, {
        paymentIntentId: paymentIntent.id
      });

      return res.status(201).json({
        clientSecret: paymentIntent.client_secret,
        orderId: savedOrder.id,
        paymentIntentId: paymentIntent.id,
        amount: amountInCents,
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

    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    const resolvedOrderId =
      (typeof orderId === 'string' && orderId.trim()) ||
      paymentIntent.metadata?.orderId;

    const order =
      (resolvedOrderId ? db.getOrderById(resolvedOrderId) : undefined) ||
      db.getOrderByPaymentIntentId(paymentIntent.id);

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
      const updatedOrder = db.updateOrderPayment(order.id, {
        paymentStatus: 'paid',
        paymentIntentId: paymentIntent.id
      });
      return res.json({ success: true, order: updatedOrder });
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

  const isUsRegistered = comp.headquarters.toLowerCase().includes('usa') || Boolean(comp.state);
  const score = isUsRegistered ? 98 : 45;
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
    verificationEvidence: `Audit Registry ID: #VER-USA-${Date.now().toString().slice(-6)}`
  };

  const saved = db.addAudit(newAudit);
  db.updateCompanyStatus(companyId, status === 'PASSED' ? 'VERIFIED_USA_ECO' : 'FLAGGED', score);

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
    activeUsBrands: companies.filter((c) => c.auditStatus === 'VERIFIED_USA_ECO').length,
    verifiedProducts: products.length,
    worldwideOrdersCount: orders.length + 1840,
    plasticSavedLbsCumulative: plasticEliminated,
    co2OffsetKgCumulative: co2Offset,
    countriesShippedTo: 47
  };

  res.json(stats);
});

app.listen(PORT, async () => {
  console.log(`🌿 EcoSphere Backend REST Server listening on port ${PORT}`);
  console.log(`   API endpoints available at http://localhost:${PORT}/api/`);
  await validateSmtpOnStartup();
});
