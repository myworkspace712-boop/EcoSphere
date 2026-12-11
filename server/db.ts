import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { MongoClient, Db as MongoDb, ObjectId, ServerApiVersion } from 'mongodb';
import { 
  INITIAL_COMPANIES, 
  INITIAL_PRODUCTS, 
  INITIAL_ORDERS, 
  INITIAL_AUDIT_LOGS 
} from '../src/data/mockData.js';
import type { Company, Product, AdminProductRecord, Order, VendorSubOrder, AuditRecord, User } from '../src/types/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ENV_FILE = path.join(__dirname, '..', '.env');
const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'ecosphere-data')
  : path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

if (fs.existsSync(ENV_FILE)) {
  dotenv.config({ path: ENV_FILE });
}

type CollectionKey = keyof DatabaseSchema;
const COLLECTION_KEYS: CollectionKey[] = ['companies', 'products', 'orders', 'auditLogs', 'users'];

function resolveMongoEnv(key: string): string {
  const fromProcess = (process.env[key] || '').trim();
  if (fromProcess) return fromProcess;
  try {
    if (fs.existsSync(ENV_FILE)) {
      const parsed = dotenv.parse(fs.readFileSync(ENV_FILE, 'utf-8'));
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

export const INITIAL_USERS: User[] = [
  {
    id: 'user-admin',
    name: 'Eleanor Vance',
    email: 'admin@ecosphere.com',
    password: 'admin123',
    role: 'admin',
    country: 'United States',
    plasticDivertedLbs: 32.5,
    createdAt: '2026-11-01',
    isVerified: true
  },
  {
    id: 'user-customer',
    name: 'Sophie Green',
    email: 'sophie@eco.com',
    password: 'password123',
    role: 'user',
    country: 'United Kingdom',
    plasticDivertedLbs: 18.2,
    createdAt: '2026-11-15',
    isVerified: true
  }
];

interface DatabaseSchema {
  companies: Company[];
  products: Product[];
  orders: Order[];
  auditLogs: AuditRecord[];
  users: User[];
}

export class JsonDatabase {
  private data: DatabaseSchema;
  private lastLoadedMtimeMs = 0;
  private mongoClient: MongoClient | null = null;
  private mongoDb: MongoDb | null = null;
  private mongoConnected = false;
  private mongoDbName = 'ecosphere';
  private mongoLastError: string | null = null;
  private mongoSyncQueue: Promise<void> = Promise.resolve();

  constructor() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
    } catch (err) {
      console.warn('Could not initialize local data directory:', err);
    }

    if (fs.existsSync(DB_FILE)) {
      try {
        const stat = fs.statSync(DB_FILE);
        this.lastLoadedMtimeMs = stat.mtimeMs;
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        this.data = {
          ...this.getDefaults(),
          ...parsed,
          users: parsed.users && parsed.users.length > 0 ? parsed.users : INITIAL_USERS
        };
      } catch (err) {
        console.error('Error reading db.json, re-initializing...', err);
        this.data = this.getDefaults();
        this.persistLocalOnly();
      }
    } else {
      this.data = this.getDefaults();
      this.persistLocalOnly();
    }
  }

  /**
   * Connects to MongoDB Atlas using MONGODB_URI (and optional MONGODB_DB_NAME) from .env.
   * Hydrates in-memory state from Atlas (or seeds empty Atlas collections on first boot).
   */
  async connectMongo(): Promise<boolean> {
    const uri = resolveMongoEnv('MONGODB_URI');
    const dbName = resolveMongoEnv('MONGODB_DB_NAME') || 'ecosphere';
    this.mongoDbName = dbName;

    if (!uri || uri.includes('<username>') || uri.includes('<password>')) {
      console.warn(
        '[EcoSphere MongoDB] ⚠️  MONGODB_URI is not configured in .env. Using local server/data/db.json until a MongoDB Atlas URI is set.'
      );
      return false;
    }

    try {
      const client = new MongoClient(uri, {
        serverApi: {
          version: ServerApiVersion.v1,
          strict: true,
          deprecationErrors: true
        }
      });

      await client.connect();
      const database = client.db(dbName);
      await database.command({ ping: 1 });

      this.mongoClient = client;
      this.mongoDb = database;

      // Hydrate from MongoDB Atlas or seed empty collections on first connection
      for (const key of COLLECTION_KEYS) {
        const collection = database.collection(key);
        const docs = await collection.find({}).toArray();

        if (docs.length > 0) {
          if (key === 'products') {
            const hydratedProducts = docs.map((doc) => {
              const { _id, ...rest } = doc;
              return {
                ...rest,
                _id: _id ? String(_id) : undefined
              };
            });
            (this.data as any)[key] = hydratedProducts;
          } else {
            const cleaned = docs.map(({ _id, ...rest }) => rest);
            (this.data as any)[key] = cleaned;
          }
        } else {
          const initialDocs = this.data[key];
          if (Array.isArray(initialDocs) && initialDocs.length > 0) {
            const toInsert = initialDocs.map((doc) => {
              const { _id, ...rest } = doc as any;
              return { ...rest };
            });
            const insertRes = await collection.insertMany(toInsert);
            if (key === 'products') {
              (this.data as any)[key] = initialDocs.map((doc, idx) => ({
                ...doc,
                _id: insertRes.insertedIds[idx] ? String(insertRes.insertedIds[idx]) : (doc as any)._id
              }));
            }
          }
        }
      }

      // Ensure helpful lookup indexes exist
      await Promise.allSettled([
        database.collection('companies').createIndex({ id: 1 }, { unique: true }),
        database.collection('products').createIndex({ id: 1 }, { unique: true }),
        database.collection('orders').createIndex({ id: 1 }, { unique: true }),
        database.collection('orders').createIndex({ orderNumber: 1 }, { unique: true }),
        database.collection('auditLogs').createIndex({ id: 1 }, { unique: true }),
        database.collection('users').createIndex({ id: 1 }, { unique: true }),
        database.collection('users').createIndex({ email: 1 })
      ]);

      this.mongoConnected = true;
      this.mongoLastError = null;
      this.persistLocalOnly();

      console.log(`[EcoSphere MongoDB] ✅ Connected to MongoDB Atlas (database: ${dbName})`);
      return true;
    } catch (err: any) {
      this.mongoConnected = false;
      this.mongoLastError = err?.message || 'Failed to connect to MongoDB Atlas';
      console.error(`[EcoSphere MongoDB] ❌ Failed to connect to MongoDB Atlas: ${this.mongoLastError}`);
      console.warn('[EcoSphere MongoDB] Continuing with local server/data/db.json fallback.');
      return false;
    }
  }

  async disconnectMongo(): Promise<void> {
    try {
      await this.mongoSyncQueue;
      if (this.mongoClient) {
        await this.mongoClient.close();
      }
    } catch {
      // ignore shutdown errors
    } finally {
      this.mongoClient = null;
      this.mongoDb = null;
      this.mongoConnected = false;
    }
  }

  getConnectionStatus(): {
    connected: boolean;
    provider: 'mongodb-atlas' | 'local-json';
    database: string;
    error: string | null;
  } {
    return {
      connected: this.mongoConnected,
      provider: this.mongoConnected ? 'mongodb-atlas' : 'local-json',
      database: this.mongoDbName,
      error: this.mongoLastError
    };
  }

  private reloadIfChanged() {
    // When connected to MongoDB Atlas, Atlas + in-memory state is authoritative
    if (this.mongoConnected) return;
    try {
      if (!fs.existsSync(DB_FILE)) return;
      const stat = fs.statSync(DB_FILE);
      if (stat.mtimeMs !== this.lastLoadedMtimeMs) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        this.data = {
          ...this.getDefaults(),
          ...parsed,
          users: parsed.users && parsed.users.length > 0 ? parsed.users : INITIAL_USERS
        };
        this.lastLoadedMtimeMs = stat.mtimeMs;
      }
    } catch (err) {
      console.error('Failed to reload db.json:', err);
    }
  }

  private getDefaults(): DatabaseSchema {
    return {
      companies: INITIAL_COMPANIES,
      products: INITIAL_PRODUCTS,
      orders: INITIAL_ORDERS,
      auditLogs: INITIAL_AUDIT_LOGS,
      users: INITIAL_USERS
    };
  }

  private persistLocalOnly() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
      this.lastLoadedMtimeMs = fs.statSync(DB_FILE).mtimeMs;
    } catch (err) {
      console.error('Failed to write db.json:', err);
    }
  }

  private queueMongoSync() {
    if (!this.mongoConnected || !this.mongoDb) return;

    const snapshot: DatabaseSchema = JSON.parse(JSON.stringify(this.data));
    const database = this.mongoDb;

    this.mongoSyncQueue = this.mongoSyncQueue
      .then(async () => {
        for (const key of COLLECTION_KEYS) {
          const collection = database.collection(key);
          const records = snapshot[key] as Array<{ id: string }>;
          const activeIds = records.map((r) => r.id).filter(Boolean);

          if (records.length > 0) {
            await collection.bulkWrite(
              records.map((doc) => {
                const { _id, ...replacement } = doc as any;
                return {
                  replaceOne: {
                    filter: { id: doc.id },
                    replacement,
                    upsert: true
                  }
                };
              }),
              { ordered: false }
            );
            await collection.deleteMany({ id: { $nin: activeIds } });
          } else {
            await collection.deleteMany({});
          }
        }
      })
      .catch((err: any) => {
        this.mongoLastError = err?.message || 'MongoDB Atlas sync failed';
        console.error('[EcoSphere MongoDB] ❌ Error syncing changes to MongoDB Atlas:', this.mongoLastError);
      });
  }

  async flushMongoSync(): Promise<void> {
    await this.mongoSyncQueue;
  }

  private persist() {
    this.persistLocalOnly();
    this.queueMongoSync();
  }

  // Users
  getUsers(): User[] {
    this.reloadIfChanged();
    return this.data.users;
  }

  findUserByEmail(email: string): User | undefined {
    return this.data.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  }

  findUserByVerificationToken(token: string): User | undefined {
    return this.data.users.find((u) => u.verificationToken === token);
  }

  findUserByResetToken(token: string): User | undefined {
    return this.data.users.find((u) => u.resetPasswordToken === token);
  }

  verifyResetToken(token: string): { valid: boolean; user?: User; expired?: boolean; email?: string; error?: string } {
    const user = this.data.users.find((u) => u.resetPasswordToken === token);
    if (!user) {
      return { valid: false, error: 'Invalid password reset link. Please request a new reset email.' };
    }
    if (user.resetPasswordExpires && Date.now() > user.resetPasswordExpires) {
      return {
        valid: false,
        expired: true,
        email: user.email,
        error: 'This password reset link has expired (links are valid for 5 minutes). Please request a new reset email.'
      };
    }
    return { valid: true, user, email: user.email };
  }

  resetUserPassword(token: string, newPassword: string): { success: boolean; user?: User; expired?: boolean; email?: string; error?: string } {
    const check = this.verifyResetToken(token);
    if (!check.valid || !check.user) {
      return { success: false, expired: check.expired, email: check.email, error: check.error };
    }
    check.user.password = newPassword;
    check.user.resetPasswordToken = undefined;
    check.user.resetPasswordExpires = undefined;
    this.persist();
    return { success: true, user: check.user };
  }

  verifyUser(token: string): { success: boolean; user?: User; expired?: boolean; email?: string; error?: string } {
    const user = this.data.users.find((u) => u.verificationToken === token);
    if (!user) {
      return { success: false, error: 'Invalid verification link. Please request a new verification email.' };
    }
    if (user.verificationTokenExpires && Date.now() > user.verificationTokenExpires) {
      return { 
        success: false, 
        expired: true, 
        email: user.email, 
        error: 'This verification link has expired (links are valid for 5 minutes). Click below to resend verification.' 
      };
    }
    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpires = undefined;
    this.persist();
    return { success: true, user };
  }

  addUser(user: User): User {
    this.data.users.unshift(user);
    this.persist();
    return user;
  }

  updateUser(updated: User): User | null {
    const idx = this.data.users.findIndex(
      (u) => u.id === updated.id || u.email.toLowerCase() === updated.email.toLowerCase()
    );
    if (idx === -1) return null;
    this.data.users[idx] = { ...this.data.users[idx], ...updated };
    this.persist();
    return this.data.users[idx];
  }

  deleteUser(idOrEmail: string): boolean {
    const initialLen = this.data.users.length;
    this.data.users = this.data.users.filter(
      (u) => u.id !== idOrEmail && u.email.toLowerCase() !== idOrEmail.toLowerCase()
    );
    if (this.data.users.length !== initialLen) {
      this.persist();
      return true;
    }
    return false;
  }

  clearUsers(): boolean {
    this.data.users = [];
    this.persist();
    return true;
  }

  // Companies
  getCompanies(): Company[] {
    this.reloadIfChanged();
    return this.data.companies;
  }

  addCompany(company: Company): Company {
    this.data.companies.unshift(company);
    this.persist();
    return company;
  }

  updateCompanyStatus(id: string, status: Company['auditStatus'], score?: number): Company | null {
    const comp = this.data.companies.find((c) => c.id === id);
    if (!comp) return null;
    comp.auditStatus = status;
    if (score !== undefined) {
      comp.auditScore = score;
    }
    this.persist();
    return comp;
  }

  // Products
  normalizeAdminProduct(product: Product): AdminProductRecord {
    const resolvedTitle = (product.title || product.name || '').trim();
    const resolvedPrice = Number(product.priceUsd ?? product.price ?? 0);
    const resolvedBrandId = (product.brandId || product.companyId || '').trim();
    const resolvedBrandName = (product.brandName || product.companyName || '').trim();
    const resolvedImageUrl =
      (product.imageUrl || (Array.isArray(product.images) ? product.images[0] : '') || '').trim();
    const resolvedCommission =
      typeof product.commissionPercent === 'number' && Number.isFinite(product.commissionPercent)
        ? product.commissionPercent
        : 15;

    return {
      ...product,
      _id: product._id || product.id,
      id: product.id || product._id || `prod-${Date.now()}`,
      name: resolvedTitle,
      title: resolvedTitle,
      price: resolvedPrice,
      priceUsd: resolvedPrice,
      companyId: resolvedBrandId,
      brandId: resolvedBrandId,
      companyName: resolvedBrandName,
      brandName: resolvedBrandName,
      brandEmail: (product.brandEmail || '').trim(),
      commissionPercent: resolvedCommission,
      sku: product.sku ? product.sku.trim() : undefined,
      imageUrl: resolvedImageUrl,
      images:
        Array.isArray(product.images) && product.images.length > 0
          ? product.images
          : resolvedImageUrl
          ? [resolvedImageUrl]
          : []
    };
  }

  toPublicProduct(product: Product): Product {
    const { brandEmail: _brandEmail, commissionPercent: _commissionPercent, ...safeProduct } = product;
    const resolvedName = (safeProduct.name || safeProduct.title || 'Eco Product').trim();
    const resolvedPrice = Number(safeProduct.price ?? safeProduct.priceUsd ?? 0);
    const resolvedBrandId = (safeProduct.brandId || safeProduct.companyId || '').trim();
    const resolvedBrandName = (safeProduct.brandName || safeProduct.companyName || '').trim();
    const resolvedImage =
      (safeProduct.imageUrl || (Array.isArray(safeProduct.images) ? safeProduct.images[0] : '') || '').trim();

    return {
      ...safeProduct,
      id: safeProduct.id || safeProduct._id || `prod-${Date.now()}`,
      name: resolvedName,
      title: safeProduct.title || resolvedName,
      price: Number.isFinite(resolvedPrice) ? resolvedPrice : 0,
      priceUsd: Number.isFinite(resolvedPrice) ? resolvedPrice : 0,
      companyId: safeProduct.companyId || resolvedBrandId,
      brandId: resolvedBrandId,
      companyName: safeProduct.companyName || resolvedBrandName,
      brandName: resolvedBrandName,
      category: safeProduct.category || 'Home & Kitchen',
      description: safeProduct.description || '',
      shortDescription: safeProduct.shortDescription || safeProduct.description || '',
      images:
        Array.isArray(safeProduct.images) && safeProduct.images.length > 0
          ? safeProduct.images
          : resolvedImage
          ? [resolvedImage]
          : ['https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800&fit=crop&q=80'],
      materials: Array.isArray(safeProduct.materials) ? safeProduct.materials : [],
      certifications: Array.isArray(safeProduct.certifications) ? safeProduct.certifications : [],
      ecoFeatures: Array.isArray(safeProduct.ecoFeatures) ? safeProduct.ecoFeatures : [],
      rating: typeof safeProduct.rating === 'number' ? safeProduct.rating : 5.0,
      reviewCount: typeof safeProduct.reviewCount === 'number' ? safeProduct.reviewCount : 0
    };
  }

  getProducts(): Product[] {
    this.reloadIfChanged();
    return this.data.products;
  }

  getPublicProducts(): Product[] {
    return this.getProducts().map((product) => this.toPublicProduct(product));
  }

  async getAdminProductsAsync(): Promise<AdminProductRecord[]> {
    if (this.mongoConnected && this.mongoDb) {
      await this.mongoSyncQueue;
      const docs = await this.mongoDb
        .collection('products')
        .find({})
        .sort({ createdAt: -1, _id: -1 })
        .toArray();
      const hydrated = docs.map((doc) => {
        const { _id, ...rest } = doc;
        return this.normalizeAdminProduct({
          ...(rest as unknown as Product),
          _id: _id ? String(_id) : undefined
        });
      });
      this.data.products = hydrated;
      this.persistLocalOnly();
      return hydrated;
    }

    this.reloadIfChanged();
    let changed = false;
    const normalized = this.data.products.map((product) => {
      if (!product._id) {
        product._id = new ObjectId().toHexString();
        changed = true;
      }
      return this.normalizeAdminProduct(product);
    });
    if (changed) {
      this.persistLocalOnly();
    }
    return normalized;
  }

  async insertAdminProductAsync(product: Product): Promise<AdminProductRecord> {
    const { _id: _unusedId, ...docToInsert } = product as any;

    if (this.mongoConnected && this.mongoDb) {
      await this.mongoSyncQueue;
      const result = await this.mongoDb.collection('products').insertOne({ ...docToInsert });
      const created = this.normalizeAdminProduct({
        ...(docToInsert as Product),
        _id: result.insertedId.toString()
      });
      this.data.products.unshift(created);
      this.persistLocalOnly();
      return created;
    }

    this.reloadIfChanged();
    const created = this.normalizeAdminProduct({
      ...(docToInsert as Product),
      _id: new ObjectId().toHexString()
    });
    this.data.products.unshift(created);
    this.persistLocalOnly();
    return created;
  }

  async deleteAdminProductAsync(idOrObjectId: string): Promise<boolean> {
    const target = (idOrObjectId || '').trim();
    if (!target) return false;

    if (this.mongoConnected && this.mongoDb) {
      await this.mongoSyncQueue;
      const orFilters: Array<Record<string, any>> = [{ id: target }, { _id: target as any }];
      if (ObjectId.isValid(target)) {
        orFilters.unshift({ _id: new ObjectId(target) });
      }
      const result = await this.mongoDb.collection('products').deleteOne({ $or: orFilters });
      if (result.deletedCount > 0) {
        this.data.products = this.data.products.filter(
          (p) => p._id !== target && p.id !== target
        );
        this.persistLocalOnly();
        return true;
      }
      return false;
    }

    this.reloadIfChanged();
    const initialLen = this.data.products.length;
    this.data.products = this.data.products.filter(
      (p) => p._id !== target && p.id !== target
    );
    if (this.data.products.length !== initialLen) {
      this.persistLocalOnly();
      return true;
    }
    return false;
  }

  addProduct(product: Product): Product {
    this.data.products.unshift(product);
    this.persist();
    return product;
  }

  updateProduct(id: string, updated: Partial<Product>): Product | null {
    const idx = this.data.products.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    this.data.products[idx] = { ...this.data.products[idx], ...updated };
    this.persist();
    return this.data.products[idx];
  }

  deleteProduct(id: string): boolean {
    const initialLen = this.data.products.length;
    this.data.products = this.data.products.filter((p) => p.id !== id);
    if (this.data.products.length !== initialLen) {
      this.persist();
      return true;
    }
    return false;
  }

  // Derive parent order status from its vendor sub-orders
  private deriveParentStatusFromSubOrders(subOrders: VendorSubOrder[]): Order['status'] {
    if (subOrders.length === 0) return 'Processing';
    if (subOrders.every((s) => s.status === 'Delivered')) return 'Delivered';
    if (subOrders.every((s) => s.status === 'Shipped Carbon-Neutral' || s.status === 'Delivered')) {
      return 'Shipped Carbon-Neutral';
    }
    if (
      subOrders.every(
        (s) => s.status === 'Eco-Packed' || s.status === 'Shipped Carbon-Neutral' || s.status === 'Delivered'
      )
    ) {
      return 'Eco-Packed';
    }
    return 'Processing';
  }

  // Ensure legacy orders without subOrders always expose vendor-isolated sub-orders
  private ensureOrderSubOrders(order: Order): Order {
    if (order.subOrders && order.subOrders.length > 0) {
      return order;
    }

    const groupedByVendor = new Map<string, { vendorName: string; items: Order['items'] }>();
    for (const item of order.items || []) {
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
      const subtotal = Number(
        group.items.reduce((sum, it) => sum + it.product.price * it.quantity, 0).toFixed(2)
      );
      const plastic = Number(
        group.items.reduce((sum, it) => sum + (it.product.plasticSavedLbs || 1.5) * it.quantity, 0).toFixed(1)
      );
      const co2 = Number(
        group.items.reduce((sum, it) => sum + (it.product.co2OffsetKg || 4.0) * it.quantity, 0).toFixed(1)
      );

      subOrders.push({
        id: `sub-${order.id}-${vendorIndex}`,
        subOrderNumber: `${order.orderNumber}-V${vendorIndex}`,
        parentOrderId: order.id,
        parentOrderNumber: order.orderNumber,
        vendorId,
        vendorName: group.vendorName,
        items: group.items,
        subtotal,
        status: order.status,
        paymentStatus: order.paymentStatus,
        trackingNumber: `${order.trackingNumber}-V${vendorIndex}`,
        plasticEliminatedLbs: plastic,
        co2OffsetKg: co2,
        date: order.date,
        customerName: order.customerName,
        customerEmail: order.customerEmail,
        destinationCountry: order.destinationCountry,
        destinationCity: order.destinationCity,
        shippingAddress: order.shippingAddress,
        packagingOption: order.packagingOption,
        currency: order.currency
      });
      vendorIndex += 1;
    }

    order.subOrders = subOrders;
    return order;
  }

  // Orders
  getOrders(): Order[] {
    this.reloadIfChanged();
    return this.data.orders.map((o) => this.ensureOrderSubOrders(o));
  }

  getOrderById(id: string): Order | undefined {
    this.reloadIfChanged();
    const order = this.data.orders.find((o) => o.id === id);
    return order ? this.ensureOrderSubOrders(order) : undefined;
  }

  async getOrderByIdAsync(id: string): Promise<Order | undefined> {
    const localMatch = this.getOrderById(id);
    if (localMatch) return localMatch;

    if (this.mongoConnected && this.mongoDb && id) {
      try {
        await this.mongoSyncQueue;
        const doc = await this.mongoDb.collection('orders').findOne({ id });
        if (doc) {
          const { _id, ...rest } = doc;
          const hydrated = this.ensureOrderSubOrders(rest as unknown as Order);
          if (!this.data.orders.some((o) => o.id === hydrated.id)) {
            this.data.orders.unshift(hydrated);
          }
          return hydrated;
        }
      } catch (err) {
        console.error('[EcoSphere MongoDB] Failed getOrderByIdAsync lookup:', err);
      }
    }
    return undefined;
  }

  getOrderByPaymentIntentId(paymentIntentId: string): Order | undefined {
    this.reloadIfChanged();
    const order = this.data.orders.find((o) => o.paymentIntentId === paymentIntentId);
    return order ? this.ensureOrderSubOrders(order) : undefined;
  }

  async getOrderByPaymentIntentIdAsync(paymentIntentId: string): Promise<Order | undefined> {
    const localMatch = this.getOrderByPaymentIntentId(paymentIntentId);
    if (localMatch) return localMatch;

    if (this.mongoConnected && this.mongoDb && paymentIntentId) {
      try {
        await this.mongoSyncQueue;
        const doc = await this.mongoDb.collection('orders').findOne({ paymentIntentId });
        if (doc) {
          const { _id, ...rest } = doc;
          const hydrated = this.ensureOrderSubOrders(rest as unknown as Order);
          if (!this.data.orders.some((o) => o.id === hydrated.id)) {
            this.data.orders.unshift(hydrated);
          }
          return hydrated;
        }
      } catch (err) {
        console.error('[EcoSphere MongoDB] Failed getOrderByPaymentIntentIdAsync lookup:', err);
      }
    }
    return undefined;
  }

  getAllSubOrders(): VendorSubOrder[] {
    this.reloadIfChanged();
    return this.data.orders.flatMap((o) => this.ensureOrderSubOrders(o).subOrders || []);
  }

  getVendorSubOrders(vendorId: string): VendorSubOrder[] {
    this.reloadIfChanged();
    return this.data.orders
      .flatMap((o) => this.ensureOrderSubOrders(o).subOrders || [])
      .filter((sub) => sub.vendorId === vendorId);
  }

  getSubOrderById(subOrderId: string): { parentOrder: Order; subOrder: VendorSubOrder } | undefined {
    this.reloadIfChanged();
    for (const order of this.data.orders) {
      const normalized = this.ensureOrderSubOrders(order);
      const match = (normalized.subOrders || []).find((sub) => sub.id === subOrderId);
      if (match) {
        return { parentOrder: normalized, subOrder: match };
      }
    }
    return undefined;
  }

  async hasOrderNumberAsync(orderNumber: string): Promise<boolean> {
    this.reloadIfChanged();
    if (this.data.orders.some((o) => o.orderNumber === orderNumber)) {
      return true;
    }
    if (this.mongoConnected && this.mongoDb) {
      try {
        const existing = await this.mongoDb
          .collection('orders')
          .findOne({ orderNumber }, { projection: { _id: 1 } });
        return Boolean(existing);
      } catch {
        return false;
      }
    }
    return false;
  }

  addOrder(order: Order): Order {
    this.reloadIfChanged();
    const existingNumbers = new Set(this.data.orders.map((o) => o.orderNumber));
    if (!order.orderNumber || existingNumbers.has(order.orderNumber)) {
      const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      let uniqueNumber = '';
      do {
        uniqueNumber = `ECO-${dateStamp}-${crypto.randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`;
      } while (existingNumbers.has(uniqueNumber));
      order = {
        ...order,
        orderNumber: uniqueNumber,
        subOrders: order.subOrders?.map((sub, idx) => ({
          ...sub,
          parentOrderNumber: uniqueNumber,
          subOrderNumber: `${uniqueNumber}-V${idx + 1}`
        }))
      };
    }
    const normalized = this.ensureOrderSubOrders(order);
    this.data.orders.unshift(normalized);
    this.persist();
    return normalized;
  }

  updateOrderStatus(id: string, status: Order['status']): Order | null {
    this.reloadIfChanged();
    const order = this.data.orders.find((o) => o.id === id);
    if (!order) return null;
    this.ensureOrderSubOrders(order);
    order.status = status;
    if (order.subOrders) {
      order.subOrders.forEach((sub) => {
        sub.status = status;
      });
    }
    this.persist();
    return order;
  }

  updateVendorSubOrderStatus(
    subOrderId: string,
    status: Order['status'],
    vendorId?: string
  ): { parentOrder: Order; subOrder: VendorSubOrder; forbidden?: boolean } | null {
    this.reloadIfChanged();
    for (const order of this.data.orders) {
      this.ensureOrderSubOrders(order);
      const subOrder = (order.subOrders || []).find((sub) => sub.id === subOrderId);
      if (subOrder) {
        if (vendorId && subOrder.vendorId !== vendorId) {
          return { parentOrder: order, subOrder, forbidden: true };
        }
        subOrder.status = status;
        order.status = this.deriveParentStatusFromSubOrders(order.subOrders || []);
        this.persist();
        return { parentOrder: order, subOrder };
      }
    }
    return null;
  }

  updateOrderPayment(
    id: string,
    updates: {
      paymentStatus?: Order['paymentStatus'];
      paymentIntentId?: string;
      status?: Order['status'];
      taxTransactionId?: string;
    }
  ): Order | null {
    this.reloadIfChanged();
    const order = this.data.orders.find((o) => o.id === id);
    if (!order) return null;
    this.ensureOrderSubOrders(order);
    if (updates.paymentStatus !== undefined) {
      order.paymentStatus = updates.paymentStatus;
      if (order.subOrders) {
        order.subOrders.forEach((sub) => {
          sub.paymentStatus = updates.paymentStatus;
        });
      }
    }
    if (updates.paymentIntentId !== undefined) {
      order.paymentIntentId = updates.paymentIntentId;
    }
    if (updates.status !== undefined) {
      order.status = updates.status;
    }
    if (updates.taxTransactionId !== undefined) {
      order.taxTransactionId = updates.taxTransactionId;
    }
    this.persist();
    return order;
  }

  // Audits
  getAudits(): AuditRecord[] {
    return this.data.auditLogs;
  }

  addAudit(audit: AuditRecord): AuditRecord {
    this.data.auditLogs.unshift(audit);
    this.persist();
    return audit;
  }
}

export const db = new JsonDatabase();
