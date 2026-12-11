import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import Stripe from 'stripe';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
}

let cachedStripe: Stripe | null = null;
let cachedSecretKey: string | null = null;

function resolveEnvValue(key: string): string {
  const fromProcess = (process.env[key] || '').trim();
  if (fromProcess) return fromProcess;

  try {
    if (fs.existsSync(envPath)) {
      const parsed = dotenv.parse(fs.readFileSync(envPath, 'utf-8'));
      const val = (parsed[key] || '').trim();
      if (val) {
        process.env[key] = val;
        return val;
      }
    }
  } catch {
    // ignore .env read errors
  }

  return '';
}

export function getStripeClient(): Stripe {
  const secretKey = resolveEnvValue('STRIPE_SECRET_KEY');
  if (!secretKey) {
    const runtimeLabel = process.env.VERCEL
      ? 'Vercel Serverless'
      : process.env.RENDER_SERVICE_NAME || 'Render/Node server';
    throw new Error(
      `Stripe is not configured: STRIPE_SECRET_KEY is missing in ${runtimeLabel} environment variables.`
    );
  }

  if (!cachedStripe || cachedSecretKey !== secretKey) {
    cachedStripe = new Stripe(secretKey);
    cachedSecretKey = secretKey;
  }

  return cachedStripe;
}

export function getStripeWebhookSecret(): string {
  return resolveEnvValue('STRIPE_WEBHOOK_SECRET');
}

export function getStripePublishableKey(): string {
  return resolveEnvValue('VITE_STRIPE_PUBLISHABLE_KEY') || resolveEnvValue('STRIPE_PUBLISHABLE_KEY');
}
