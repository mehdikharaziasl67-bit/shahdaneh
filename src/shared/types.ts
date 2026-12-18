export type UserRole = 'customer' | 'support' | 'content_editor' | 'store_manager' | 'super_admin';

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED';

export type PaymentStatus = 'UNPAID' | 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export type HoneyArtworkKey =
  | 'forest'
  | 'mountain'
  | 'konar'
  | 'thyme'
  | 'citrus'
  | 'organic'
  | 'forty_herbs'
  | 'special_elixir';

export interface ProductVariant {
  id: string;
  sku: string;
  weightGrams: number;
  label: string;
  price: number;
  discountPrice?: number | null;
  stockQty: number;
  isActive: boolean;
}

export interface Product {
  id: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  honeyType: string;
  harvestRegion: string;
  harvestYear: string;
  sucrosePercent: string;
  moisturePercent: string;
  benefits: string[];
  artwork: HoneyArtworkKey;
  galleryArtworks: HoneyArtworkKey[];
  isPublished: boolean;
  isFeatured: boolean;
  ratingAvg: number;
  reviewCount: number;
  salesCount: number;
  variants: ProductVariant[];
  createdAt: string;
  isDemoSeed?: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  artwork: HoneyArtworkKey;
  sortOrder: number;
  isActive: boolean;
  productCount?: number;
}

export interface Address {
  id: string;
  userId: string;
  title: string;
  recipientName: string;
  recipientMobile: string;
  province: string;
  city: string;
  postalCode: string;
  addressLine: string;
  isDefault: boolean;
}

export interface User {
  id: string;
  fullName: string;
  mobile: string;
  email?: string | null;
  role: UserRole;
  isActive: boolean;
  joinDateFa: string;
  createdAt: string;
  isDemoSeed?: boolean;
}

export interface OrderItemSnapshot {
  id: string;
  productId: string;
  variantId: string;
  productName: string;
  variantLabel: string;
  artwork: HoneyArtworkKey;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerMobile: string;
  subtotalAmount: number;
  discountAmount: number;
  shippingAmount: number;
  totalAmount: number;
  couponCode?: string | null;
  shippingMethod: 'pishtaz' | 'tehran_express' | 'tipax';
  shippingMethodLabel: string;
  paymentMethod: 'online_gateway' | 'cod';
  shippingAddress: {
    title: string;
    recipientName: string;
    recipientMobile: string;
    province: string;
    city: string;
    postalCode: string;
    addressLine: string;
  };
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  trackingCode?: string | null;
  paymentRefId?: string | null;
  createdAtFa: string;
  createdAt: string;
  items: OrderItemSnapshot[];
  isDemoSeed?: boolean;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'PERCENT' | 'FIXED';
  value: number;
  minOrderAmount: number;
  maxDiscountAmount?: number | null;
  usageLimit: number;
  usedCount: number;
  expiresAtFa: string;
  isActive: boolean;
}

export interface Review {
  id: string;
  productId: string;
  productName: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  isApproved: boolean;
  createdAtFa: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  sortOrder: number;
  isActive: boolean;
}

export interface CmsPage {
  id: string;
  title: string;
  slug: string;
  content: string;
  isActive: boolean;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  publishedAtFa: string;
  isPublished: boolean;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaTarget: string;
  position: 'HERO' | 'PROMO';
  isActive: boolean;
}

export interface ContactMessage {
  id: string;
  fullName: string;
  emailOrMobile: string;
  message: string;
  createdAtFa: string;
  status: 'NEW' | 'REVIEWED';
}

export interface AdminActivityLog {
  id: string;
  adminName: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAtFa: string;
}

export interface SiteSettings {
  storeName: string;
  shortDescription: string;
  phone: string;
  email: string;
  address: string;
  primaryColor: string;
  freeShippingThreshold: number;
  baseShippingCost: number;
  paymentProvider: string;
  paymentSandboxMode: boolean;
  smsProvider: string;
  shippingProvider: string;
  newsletterEnabled: boolean;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface AdminOverviewData {
  kpis: {
    totalOrders: number;
    totalRevenue: number;
    totalCustomers: number;
    totalProducts: number;
  };
  monthlySales: { month: string; revenue: number }[];
  orderStatusBreakdown: {
    delivered: number;
    processing: number;
    cancelled: number;
  };
  recentOrders: Order[];
}
