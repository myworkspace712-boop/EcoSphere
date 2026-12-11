export type EcoCertification = 
  | 'B-Corp Certified'
  | 'USDA Organic'
  | '1% For The Planet'
  | 'Leaping Bunny Cruelty-Free'
  | 'Climate Neutral Certified'
  | 'Fair Trade Certified'
  | 'GOTS Organic Cotton'
  | 'Cradle to Cradle Gold'
  | 'Zero Waste Certified'
  | '100% Plastic Free';

export type ProductCategory = 
  | 'Home & Kitchen'
  | 'Personal Care & Wellness'
  | 'Apparel & Footwear'
  | 'Zero Waste Essentials'
  | 'Eco Cleaning'
  | 'Outdoor & Everyday';

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: 'user' | 'admin';
  country: string;
  plasticDivertedLbs: number;
  createdAt: string;
  isVerified?: boolean;
  verificationToken?: string;
  verificationTokenExpires?: number;
  resetPasswordToken?: string;
  resetPasswordExpires?: number;
}

export interface Company {
  id: string;
  name: string;
  slug: string;
  headquarters: string;
  state: string;
  city: string;
  foundedYear: number;
  founders: string;
  tagline: string;
  description: string;
  story: string;
  logo: string;
  coverImage: string;
  certifications: EcoCertification[];
  auditStatus: 'VERIFIED_ECO' | 'VERIFIED_USA_ECO' | 'PENDING_REVIEW' | 'FLAGGED';
  auditScore: number; // 0 - 100
  sustainabilityReportUrl?: string;
  usEinNumber?: string;
  registrationNumber?: string;
  carbonNeutralSince: number;
  featured?: boolean;
}

export interface Product {
  _id?: string;
  id: string;
  name: string;
  title?: string;
  companyId: string;
  brandId?: string;
  companyName: string;
  brandName?: string;
  brandEmail?: string;
  commissionPercent?: number;
  price: number; // USD
  priceUsd?: number;
  category: ProductCategory;
  sku?: string;
  imageUrl?: string;
  description: string;
  shortDescription: string;
  images: string[];
  rating: number;
  reviewCount: number;
  stock: number;
  isAvailableWorldwide: boolean;
  certifications: EcoCertification[];
  ecoFeatures: string[];
  materials: string[];
  packagingType: 'Mushroom Mycelium Packaging' | '100% Recycled Kraft Paper' | 'Seed-Embedded Plantable Cardboard' | 'Plastic-Free Aluminum Tin';
  plasticSavedLbs: number;
  co2OffsetKg: number;
  featured?: boolean;
  bestSeller?: boolean;
  countryOfOrigin?: string;
  createdAt?: string;
}

export interface AdminProductRecord extends Product {
  _id: string;
  title: string;
  priceUsd: number;
  brandId: string;
  brandName: string;
  brandEmail: string;
  commissionPercent: number;
  imageUrl: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type SupportedCurrency = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'JPY';

export interface CurrencyConfig {
  code: SupportedCurrency;
  symbol: string;
  rateAgainstUsd: number;
  name: string;
}

export interface WorldwideDestination {
  name: string;
  code: string;
  flag: string;
  region: 'North America' | 'Europe' | 'Asia-Pacific' | 'Latin America' | 'Middle East & Africa';
  shippingCostUsd: number;
  freeShippingThresholdUsd: number;
  estimatedDeliveryDays: string;
  carbonNeutralCarrier: string;
}

export type PaymentStatus = 'pending' | 'paid' | 'failed';
export type OrderFulfillmentStatus = 'Processing' | 'Eco-Packed' | 'Shipped Carbon-Neutral' | 'Delivered';

export interface VendorSubOrder {
  id: string;
  subOrderNumber: string;
  parentOrderId: string;
  parentOrderNumber: string;
  vendorId: string;
  vendorName: string;
  items: CartItem[];
  subtotal: number;
  status: OrderFulfillmentStatus;
  paymentStatus?: PaymentStatus;
  trackingNumber: string;
  plasticEliminatedLbs: number;
  co2OffsetKg: number;
  date: string;
  customerName: string;
  customerEmail: string;
  destinationCountry: string;
  destinationCity: string;
  shippingAddress: string;
  packagingOption: string;
  currency: SupportedCurrency;
}

export interface TaxBreakdownItem {
  amountUsd: number;
  ratePercent: number;
  taxType: string;
  jurisdiction: string;
  taxabilityReason?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  date: string;
  customerName: string;
  customerEmail: string;
  destinationCountry: string;
  destinationCity: string;
  shippingAddress: string;
  items: CartItem[];
  subtotal: number;
  shippingFee: number;
  taxAmount?: number;
  taxRatePercent?: number;
  taxCalculationId?: string;
  taxTransactionId?: string;
  taxSource?: 'stripe_tax' | 'estimated';
  taxBreakdown?: TaxBreakdownItem[];
  packagingOption: string;
  total: number;
  currency: SupportedCurrency;
  status: OrderFulfillmentStatus;
  paymentStatus?: PaymentStatus;
  paymentIntentId?: string;
  subOrders?: VendorSubOrder[];
  plasticEliminatedLbs: number;
  co2OffsetKg: number;
  trackingNumber: string;
}

export interface AuditRecord {
  id: string;
  timestamp: string;
  companyName: string;
  companyId: string;
  inspector: string;
  criteriaChecked: string;
  complianceRating: number;
  status: 'PASSED' | 'FLAGGED' | 'IN_REVIEW';
  notes: string;
  verificationEvidence: string;
}

export interface AdminStats {
  totalRevenueUsd: number;
  activeUsBrands: number;
  verifiedProducts: number;
  worldwideOrdersCount: number;
  plasticSavedLbsCumulative: number;
  co2OffsetKgCumulative: number;
  countriesShippedTo: number;
}
