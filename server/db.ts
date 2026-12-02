import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { 
  INITIAL_COMPANIES, 
  INITIAL_PRODUCTS, 
  INITIAL_ORDERS, 
  INITIAL_AUDIT_LOGS 
} from '../src/data/mockData.ts';
import { Company, Product, Order, AuditRecord, User } from '../src/types/index.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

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

  constructor() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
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
        this.persist();
      }
    } else {
      this.data = this.getDefaults();
      this.persist();
    }
  }

  private reloadIfChanged() {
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

  private persist() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
      this.lastLoadedMtimeMs = fs.statSync(DB_FILE).mtimeMs;
    } catch (err) {
      console.error('Failed to write db.json:', err);
    }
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
  getProducts(): Product[] {
    this.reloadIfChanged();
    return this.data.products;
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

  // Orders
  getOrders(): Order[] {
    this.reloadIfChanged();
    return this.data.orders;
  }

  getOrderById(id: string): Order | undefined {
    this.reloadIfChanged();
    return this.data.orders.find((o) => o.id === id);
  }

  getOrderByPaymentIntentId(paymentIntentId: string): Order | undefined {
    this.reloadIfChanged();
    return this.data.orders.find((o) => o.paymentIntentId === paymentIntentId);
  }

  addOrder(order: Order): Order {
    this.reloadIfChanged();
    this.data.orders.unshift(order);
    this.persist();
    return order;
  }

  updateOrderStatus(id: string, status: Order['status']): Order | null {
    this.reloadIfChanged();
    const order = this.data.orders.find((o) => o.id === id);
    if (!order) return null;
    order.status = status;
    this.persist();
    return order;
  }

  updateOrderPayment(
    id: string,
    updates: {
      paymentStatus?: Order['paymentStatus'];
      paymentIntentId?: string;
      status?: Order['status'];
    }
  ): Order | null {
    this.reloadIfChanged();
    const order = this.data.orders.find((o) => o.id === id);
    if (!order) return null;
    if (updates.paymentStatus !== undefined) {
      order.paymentStatus = updates.paymentStatus;
    }
    if (updates.paymentIntentId !== undefined) {
      order.paymentIntentId = updates.paymentIntentId;
    }
    if (updates.status !== undefined) {
      order.status = updates.status;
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
