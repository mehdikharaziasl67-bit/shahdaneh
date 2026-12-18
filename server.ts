import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import { getPaymentAdapter, getShippingAdapter, getSmsAdapter } from './server/adapters.ts';
import {
  createRateLimiter,
  extractBearerToken,
  hashPassword,
  optionalAuth,
  requireAdmin,
  requireAuth,
  revokeSessionToken,
  signSessionToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/security.ts';
import { logAdminActivity, store, type StoredUser } from './server/store.ts';
import type { Order, Product } from './src/shared/types.ts';

dotenv.config();

const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: '1mb' }));

const authRateLimiter = createRateLimiter(20, 60_000, 'auth');
const otpRateLimiter = createRateLimiter(6, 60_000, 'otp');

const mobileRegex = /^09\d{9}$/;

function formatFaDateNow(): string {
  return '۱۴۰۴/۰۹/۲۲';
}

function getCurrentUser(req: AuthenticatedRequest): StoredUser | undefined {
  if (!req.auth) return undefined;
  return store.users.find((u) => u.id === req.auth!.sub);
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'shahdaneh-store', timestamp: new Date().toISOString() });
});

// SEO endpoints
app.get('/robots.txt', (_req, res) => {
  res.type('text/plain').send('User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: /sitemap.xml\n');
});

app.get('/sitemap.xml', (req, res) => {
  const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
  const urls = [
    '/',
    '/products',
    '/about',
    '/contact',
    '/faq',
    '/terms',
    ...store.products.filter((p) => p.isPublished).map((p) => `/products/${p.slug}`),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${baseUrl}${u}</loc></url>`)
    .join('\n')}\n</urlset>`;
  res.type('application/xml').send(xml);
});

// Public store config
app.get('/api/storefront/bootstrap', (_req, res) => {
  const categories = store.categories
    .filter((c) => c.isActive)
    .map((c) => ({
      ...c,
      productCount: store.products.filter((p) => p.isPublished && p.categoryId === c.id).length,
    }));
  res.json({
    settings: store.settings,
    categories,
    banners: store.banners.filter((b) => b.isActive),
    faqs: store.faqs.filter((f) => f.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
    pages: store.pages.filter((p) => p.isActive),
    blogPosts: store.blogPosts.filter((b) => b.isPublished),
    adminSetupStatus: {
      hasEnvPasscode: Boolean(process.env.ADMIN_PASSCODE),
      isClaimed: Boolean(store.claimedAdminPasswordHash),
    },
  });
});

// Products & Categories
app.get('/api/categories', (_req, res) => {
  const categories = store.categories
    .filter((c) => c.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((c) => ({
      ...c,
      productCount: store.products.filter((p) => p.isPublished && p.categoryId === c.id).length,
    }));
  res.json({ categories });
});

app.get('/api/products', (req, res) => {
  const category = typeof req.query.category === 'string' ? req.query.category : '';
  const honeyType = typeof req.query.honeyType === 'string' ? req.query.honeyType : '';
  const weight = req.query.weight ? Number(req.query.weight) : 0;
  const minPrice = req.query.minPrice ? Number(req.query.minPrice) : 0;
  const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : Number.MAX_SAFE_INTEGER;
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'bestseller';
  const featured = req.query.featured === 'true';

  let list = store.products.filter((p) => p.isPublished);

  if (featured) {
    list = list.filter((p) => p.isFeatured);
  }
  if (category && category !== 'all') {
    list = list.filter((p) => p.categorySlug === category || p.categoryId === category);
  }
  if (honeyType) {
    const types = honeyType.split(',').filter(Boolean);
    if (types.length > 0) {
      list = list.filter((p) => types.includes(p.honeyType));
    }
  }
  if (weight > 0) {
    list = list.filter((p) => p.variants.some((v) => v.weightGrams === weight && v.isActive));
  }
  if (minPrice > 0 || maxPrice < Number.MAX_SAFE_INTEGER) {
    list = list.filter((p) =>
      p.variants.some((v) => {
        const eff = v.discountPrice || v.price;
        return eff >= minPrice && eff <= maxPrice;
      })
    );
  }
  if (q) {
    const lower = q.toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(lower) ||
        p.shortDescription.toLowerCase().includes(lower) ||
        p.categoryName.toLowerCase().includes(lower) ||
        p.honeyType.toLowerCase().includes(lower)
    );
  }

  const getMinEffectivePrice = (p: Product) =>
    Math.min(...p.variants.map((v) => v.discountPrice || v.price));

  if (sort === 'price_asc') {
    list = [...list].sort((a, b) => getMinEffectivePrice(a) - getMinEffectivePrice(b));
  } else if (sort === 'price_desc') {
    list = [...list].sort((a, b) => getMinEffectivePrice(b) - getMinEffectivePrice(a));
  } else if (sort === 'newest') {
    list = [...list].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } else {
    list = [...list].sort((a, b) => b.salesCount - a.salesCount);
  }

  res.json({ products: list, total: list.length });
});

app.get('/api/products/:slug', (req, res) => {
  const product = store.products.find((p) => (p.slug === req.params.slug || p.id === req.params.slug) && p.isPublished);
  if (!product) {
    res.status(404).json({ error: 'محصول مورد نظر یافت نشد.', code: 'PRODUCT_NOT_FOUND' });
    return;
  }
  const reviews = store.reviews.filter((r) => r.productId === product.id && r.isApproved);
  res.json({ product, reviews });
});

// Reviews
app.post('/api/reviews', requireAuth, (req: AuthenticatedRequest, res) => {
  const schema = z.object({
    productId: z.string().min(1),
    rating: z.number().int().min(1).max(5),
    comment: z.string().trim().min(5, 'متن نظر باید حداقل ۵ کاراکتر باشد').max(600),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'اطلاعات نامعتبر است', code: 'VALIDATION_ERROR' });
    return;
  }
  const product = store.products.find((p) => p.id === parsed.data.productId);
  const user = getCurrentUser(req);
  if (!product || !user) {
    res.status(404).json({ error: 'محصول یا کاربر یافت نشد.', code: 'NOT_FOUND' });
    return;
  }
  const review = {
    id: `rev-${Date.now()}`,
    productId: product.id,
    productName: product.name,
    userId: user.id,
    authorName: user.fullName,
    rating: parsed.data.rating,
    comment: parsed.data.comment,
    isApproved: false,
    createdAtFa: formatFaDateNow(),
  };
  store.reviews.unshift(review);
  res.status(201).json({
    review,
    message: 'نظر شما ثبت شد و پس از تایید مدیر منتشر خواهد شد.',
  });
});

// Auth & OTP
app.post('/api/auth/otp/request', otpRateLimiter, async (req, res) => {
  const schema = z.object({
    mobile: z.string().trim().regex(mobileRegex, 'شماره موبایل باید با ۰۹ شروع شده و ۱۱ رقم باشد.'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0].message, code: 'INVALID_MOBILE' });
    return;
  }
  const code = String(crypto.randomInt(10000, 99999));
  store.otps.set(parsed.data.mobile, {
    mobile: parsed.data.mobile,
    code,
    expiresAt: Date.now() + 180_000,
    attempts: 0,
  });

  const sms = getSmsAdapter();
  const smsResult = await sms.sendOtp(parsed.data.mobile, code);
  res.json({
    success: true,
    expiresInSec: 180,
    isSandbox: smsResult.isSandbox,
    sandboxCodePreview: smsResult.sandboxCodePreview,
  });
});

app.post('/api/auth/otp/verify', authRateLimiter, (req, res) => {
  const schema = z.object({
    mobile: z.string().trim().regex(mobileRegex),
    code: z.string().trim().length(5, 'کد تایید باید ۵ رقم باشد.'),
    fullName: z.string().trim().min(2).max(80).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'کد نامعتبر است.', code: 'VALIDATION_ERROR' });
    return;
  }
  const rec = store.otps.get(parsed.data.mobile);
  if (!rec || rec.expiresAt < Date.now()) {
    res.status(400).json({ error: 'کد تایید منقضی شده یا وجود ندارد.', code: 'OTP_EXPIRED' });
    return;
  }
  rec.attempts += 1;
  if (rec.attempts > 5) {
    store.otps.delete(parsed.data.mobile);
    res.status(429).json({ error: 'تعداد تلاش‌های اشتباه بیش از حد بود. مجدداً درخواست دهید.', code: 'OTP_LOCKED' });
    return;
  }
  if (rec.code !== parsed.data.code) {
    res.status(400).json({ error: 'کد وارد شده صحیح نیست.', code: 'OTP_MISMATCH' });
    return;
  }
  store.otps.delete(parsed.data.mobile);

  let user = store.users.find((u) => u.mobile === parsed.data.mobile);
  if (!user) {
    user = {
      id: `user-${Date.now()}`,
      fullName: parsed.data.fullName || 'مشتری شهدانه',
      mobile: parsed.data.mobile,
      email: null,
      role: 'customer',
      isActive: true,
      joinDateFa: formatFaDateNow(),
      createdAt: new Date().toISOString(),
      passwordHash: null,
      isDemoSeed: false,
    };
    store.users.push(user);
  }
  if (!user.isActive) {
    res.status(403).json({ error: 'حساب کاربری شما غیرفعال شده است.', code: 'ACCOUNT_DISABLED' });
    return;
  }
  const token = signSessionToken(user.id, user.role);
  const { passwordHash: _ph, ...safeUser } = user;
  res.json({ token, user: safeUser });
});

app.post('/api/auth/register', authRateLimiter, (req, res) => {
  const schema = z.object({
    fullName: z.string().trim().min(2, 'نام و نام خانوادگی را وارد کنید.').max(80),
    mobile: z.string().trim().regex(mobileRegex, 'شماره موبایل معتبر نیست (مثال: 09121234567).'),
    email: z.string().trim().email('ایمیل معتبر نیست.').optional().or(z.literal('')),
    password: z.string().min(6, 'رمز عبور باید حداقل ۶ کاراکتر باشد.').max(72),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0].message, code: 'VALIDATION_ERROR' });
    return;
  }
  const exists = store.users.find(
    (u) => u.mobile === parsed.data.mobile || (parsed.data.email && u.email === parsed.data.email)
  );
  if (exists) {
    res.status(409).json({ error: 'این شماره موبایل یا ایمیل قبلاً ثبت شده است.', code: 'USER_EXISTS' });
    return;
  }
  const user: StoredUser = {
    id: `user-${Date.now()}`,
    fullName: parsed.data.fullName,
    mobile: parsed.data.mobile,
    email: parsed.data.email || null,
    role: 'customer',
    isActive: true,
    joinDateFa: formatFaDateNow(),
    createdAt: new Date().toISOString(),
    passwordHash: hashPassword(parsed.data.password),
    isDemoSeed: false,
  };
  store.users.push(user);
  const token = signSessionToken(user.id, user.role);
  const { passwordHash: _ph, ...safeUser } = user;
  res.status(201).json({ token, user: safeUser });
});

app.post('/api/auth/login', authRateLimiter, (req, res) => {
  const schema = z.object({
    identifier: z.string().trim().min(3),
    password: z.string().min(1),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'نام کاربری و رمز عبور الزامی است.', code: 'VALIDATION_ERROR' });
    return;
  }
  const user = store.users.find(
    (u) => u.mobile === parsed.data.identifier || (u.email && u.email.toLowerCase() === parsed.data.identifier.toLowerCase())
  );
  if (!user || !user.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({ error: 'شماره موبایل/ایمیل یا رمز عبور اشتباه است.', code: 'INVALID_CREDENTIALS' });
    return;
  }
  if (!user.isActive) {
    res.status(403).json({ error: 'حساب کاربری غیرفعال است.', code: 'ACCOUNT_DISABLED' });
    return;
  }
  const token = signSessionToken(user.id, user.role);
  const { passwordHash: _ph, ...safeUser } = user;
  res.json({ token, user: safeUser });
});

// Admin passcode login or first-run claim when ADMIN_PASSCODE env var is unset
app.post('/api/auth/admin-login', authRateLimiter, (req, res) => {
  const schema = z.object({
    password: z.string().min(6, 'رمز عبور مدیریت باید حداقل ۶ کاراکتر باشد.').max(72),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0].message, code: 'VALIDATION_ERROR' });
    return;
  }
  const envPasscode = process.env.ADMIN_PASSCODE;
  const adminUser = store.users.find((u) => u.role === 'super_admin')!;
  if (envPasscode) {
    const a = Buffer.from(parsed.data.password);
    const b = Buffer.from(envPasscode);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(401).json({ error: 'رمز مدیریت صحیح نیست.', code: 'INVALID_CREDENTIALS' });
      return;
    }
  } else {
    if (!store.claimedAdminPasswordHash) {
      res.status(403).json({ error: 'ابتدا رمز عبور مدیر کل را تنظیم (Claim) کنید.', code: 'ADMIN_NOT_CLAIMED' });
      return;
    }
    if (!verifyPassword(parsed.data.password, store.claimedAdminPasswordHash)) {
      res.status(401).json({ error: 'رمز مدیریت صحیح نیست.', code: 'INVALID_CREDENTIALS' });
      return;
    }
  }
  const token = signSessionToken(adminUser.id, adminUser.role);
  const { passwordHash: _ph, ...safeAdmin } = adminUser;
  res.json({ token, user: safeAdmin });
});

app.post('/api/auth/admin-claim', authRateLimiter, (req, res) => {
  if (process.env.ADMIN_PASSCODE || store.claimedAdminPasswordHash) {
    res.status(409).json({ error: 'رمز مدیر قبلاً تنظیم شده است.', code: 'ALREADY_CLAIMED' });
    return;
  }
  const schema = z.object({
    password: z.string().min(6, 'رمز انتخابی باید حداقل ۶ کاراکتر باشد.').max(72),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0].message, code: 'VALIDATION_ERROR' });
    return;
  }
  store.claimedAdminPasswordHash = hashPassword(parsed.data.password);
  const adminUser = store.users.find((u) => u.role === 'super_admin')!;
  const token = signSessionToken(adminUser.id, adminUser.role);
  const { passwordHash: _ph, ...safeAdmin } = adminUser;
  logAdminActivity(adminUser.fullName, 'تنظیم اولیه رمز مدیریت', 'Auth', adminUser.id, 'فعال‌سازی حساب مدیر کل');
  res.status(201).json({ token, user: safeAdmin });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = getCurrentUser(req);
  if (!user) {
    res.status(404).json({ error: 'کاربر یافت نشد.', code: 'NOT_FOUND' });
    return;
  }
  const { passwordHash: _ph, ...safeUser } = user;
  res.json({ user: safeUser });
});

app.post('/api/auth/logout', (req, res) => {
  const token = extractBearerToken(req);
  if (token) revokeSessionToken(token);
  res.json({ success: true });
});

// Customer profile & addresses
app.put('/api/customer/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  const schema = z.object({
    fullName: z.string().trim().min(2).max(80),
    email: z.string().trim().email().optional().or(z.literal('')),
    mobile: z.string().trim().regex(mobileRegex).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'ورودی نامعتبر', code: 'VALIDATION_ERROR' });
    return;
  }
  const user = getCurrentUser(req);
  if (!user) {
    res.status(404).json({ error: 'کاربر یافت نشد.', code: 'NOT_FOUND' });
    return;
  }
  user.fullName = parsed.data.fullName;
  user.email = parsed.data.email || null;
  if (parsed.data.mobile) user.mobile = parsed.data.mobile;
  const { passwordHash: _ph, ...safeUser } = user;
  res.json({ user: safeUser });
});

app.get('/api/addresses', requireAuth, (req: AuthenticatedRequest, res) => {
  const list = store.addresses.filter((a) => a.userId === req.auth!.sub);
  res.json({ addresses: list });
});

app.post('/api/addresses', requireAuth, (req: AuthenticatedRequest, res) => {
  const schema = z.object({
    title: z.string().trim().min(1).max(40),
    recipientName: z.string().trim().min(2).max(80),
    recipientMobile: z.string().trim().regex(mobileRegex, 'موبایل گیرنده معتبر نیست.'),
    province: z.string().trim().min(2).max(40),
    city: z.string().trim().min(2).max(40),
    postalCode: z.string().trim().regex(/^\d{10}$/, 'کد پستی باید ۱۰ رقم باشد.'),
    addressLine: z.string().trim().min(5).max(300),
    isDefault: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0].message, code: 'VALIDATION_ERROR' });
    return;
  }
  if (parsed.data.isDefault) {
    store.addresses.forEach((a) => {
      if (a.userId === req.auth!.sub) a.isDefault = false;
    });
  }
  const addr = {
    id: `addr-${Date.now()}`,
    userId: req.auth!.sub,
    title: parsed.data.title,
    recipientName: parsed.data.recipientName,
    recipientMobile: parsed.data.recipientMobile,
    province: parsed.data.province,
    city: parsed.data.city,
    postalCode: parsed.data.postalCode,
    addressLine: parsed.data.addressLine,
    isDefault: Boolean(parsed.data.isDefault),
  };
  store.addresses.push(addr);
  res.status(201).json({ address: addr });
});

app.delete('/api/addresses/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const idx = store.addresses.findIndex((a) => a.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'آدرس یافت نشد.', code: 'NOT_FOUND' });
    return;
  }
  if (store.addresses[idx].userId !== req.auth!.sub) {
    res.status(403).json({ error: 'مجوز حذف این آدرس را ندارید.', code: 'FORBIDDEN' });
    return;
  }
  store.addresses.splice(idx, 1);
  res.json({ success: true });
});

// Coupons & Shipping quotes
app.post('/api/coupons/validate', (req, res) => {
  const schema = z.object({
    code: z.string().trim().min(1),
    subtotal: z.number().nonnegative(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'کد تخفیف نامعتبر است.', code: 'VALIDATION_ERROR' });
    return;
  }
  const coupon = store.coupons.find((c) => c.code.toUpperCase() === parsed.data.code.toUpperCase());
  if (!coupon || !coupon.isActive) {
    res.status(404).json({ error: 'کد تخفیف معتبر نیست یا منقضی شده است.', code: 'COUPON_INVALID' });
    return;
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    res.status(400).json({ error: 'ظرفیت استفاده از این کد تخفیف به پایان رسیده است.', code: 'COUPON_LIMIT_REACHED' });
    return;
  }
  if (parsed.data.subtotal < coupon.minOrderAmount) {
    res.status(400).json({
      error: `حداقل مبلغ سبد خرید برای این کد ${coupon.minOrderAmount.toLocaleString('fa-IR')} تومان است.`,
      code: 'COUPON_MIN_NOT_MET',
    });
    return;
  }
  let discountAmount =
    coupon.type === 'PERCENT'
      ? Math.round((parsed.data.subtotal * coupon.value) / 100)
      : coupon.value;
  if (coupon.maxDiscountAmount && discountAmount > coupon.maxDiscountAmount) {
    discountAmount = coupon.maxDiscountAmount;
  }
  discountAmount = Math.min(discountAmount, parsed.data.subtotal);
  res.json({ coupon, discountAmount });
});

app.post('/api/shipping/rates', (req, res) => {
  const schema = z.object({
    subtotal: z.number().nonnegative(),
    city: z.string().default('تهران'),
  });
  const parsed = schema.safeParse(req.body);
  const subtotal = parsed.success ? parsed.data.subtotal : 0;
  const city = parsed.success ? parsed.data.city : 'تهران';
  const adapter = getShippingAdapter(store.settings.freeShippingThreshold, store.settings.baseShippingCost);
  res.json({ rates: adapter.calculateRates(subtotal, city) });
});

// Orders & Payments (Server-authoritative pricing & ownership enforcement)
app.get('/api/orders/track', (req, res) => {
  const orderNumber = typeof req.query.orderNumber === 'string' ? req.query.orderNumber.trim() : '';
  const mobile = typeof req.query.mobile === 'string' ? req.query.mobile.trim() : '';
  if (!orderNumber || !mobile) {
    res.status(400).json({ error: 'شماره سفارش و شماره موبایل الزامی است.', code: 'VALIDATION_ERROR' });
    return;
  }
  const normalizedNum = orderNumber.startsWith('#') ? orderNumber : `#${orderNumber}`;
  const order = store.orders.find((o) => o.orderNumber === normalizedNum && o.customerMobile === mobile);
  if (!order) {
    res.status(404).json({ error: 'سفارشی با این مشخصات یافت نشد.', code: 'ORDER_NOT_FOUND' });
    return;
  }
  res.json({ order });
});

app.get('/api/orders', requireAuth, (req: AuthenticatedRequest, res) => {
  const orders = store.orders.filter((o) => o.userId === req.auth!.sub);
  res.json({ orders });
});

app.get('/api/orders/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const order = store.orders.find((o) => o.id === req.params.id || o.orderNumber === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'سفارش یافت نشد.', code: 'NOT_FOUND' });
    return;
  }
  const isAdmin = ['super_admin', 'store_manager', 'support'].includes(req.auth!.role);
  if (!isAdmin && order.userId !== req.auth!.sub) {
    res.status(403).json({ error: 'شما مجوز مشاهده این سفارش را ندارید.', code: 'FORBIDDEN' });
    return;
  }
  res.json({ order });
});

app.post('/api/orders', optionalAuth, (req: AuthenticatedRequest, res) => {
  const schema = z.object({
    items: z
      .array(
        z.object({
          productId: z.string().min(1),
          variantId: z.string().min(1),
          quantity: z.number().int().min(1).max(50),
        })
      )
      .min(1, 'سبد خرید خالی است.'),
    shippingMethod: z.enum(['pishtaz', 'tehran_express', 'tipax']),
    paymentMethod: z.enum(['online_gateway', 'cod']),
    couponCode: z.string().trim().optional().nullable(),
    shippingAddress: z.object({
      title: z.string().trim().min(1),
      recipientName: z.string().trim().min(2),
      recipientMobile: z.string().trim().regex(mobileRegex, 'شماره موبایل معتبر نیست.'),
      province: z.string().trim().min(2),
      city: z.string().trim().min(2),
      postalCode: z.string().trim().regex(/^\d{10}$/, 'کد پستی ۱۰ رقمی الزامی است.'),
      addressLine: z.string().trim().min(5),
    }),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'اطلاعات سفارش نامعتبر است.', code: 'VALIDATION_ERROR' });
    return;
  }

  // Compute prices exclusively from authoritative server catalog
  let subtotalAmount = 0;
  const snapshots: Order['items'] = [];

  for (const reqItem of parsed.data.items) {
    const product = store.products.find((p) => p.id === reqItem.productId && p.isPublished);
    const variant = product?.variants.find((v) => v.id === reqItem.variantId && v.isActive);
    if (!product || !variant) {
      res.status(400).json({ error: 'یکی از محصولات انتخاب‌شده در دسترس نیست.', code: 'ITEM_UNAVAILABLE' });
      return;
    }
    if (variant.stockQty < reqItem.quantity) {
      res.status(400).json({
        error: `موجودی محصول «${product.name} (${variant.label})» کافی نیست.`,
        code: 'OUT_OF_STOCK',
      });
      return;
    }
    const unitPrice = variant.discountPrice || variant.price;
    const lineTotal = unitPrice * reqItem.quantity;
    subtotalAmount += lineTotal;
    snapshots.push({
      id: `oi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productId: product.id,
      variantId: variant.id,
      productName: product.name,
      variantLabel: variant.label,
      artwork: product.artwork,
      unitPrice,
      quantity: reqItem.quantity,
      lineTotal,
    });
  }

  let discountAmount = 0;
  let appliedCoupon: string | null = null;
  if (parsed.data.couponCode) {
    const cp = store.coupons.find(
      (c) => c.code.toUpperCase() === parsed.data.couponCode!.toUpperCase() && c.isActive && c.usedCount < c.usageLimit
    );
    if (cp && subtotalAmount >= cp.minOrderAmount) {
      discountAmount = cp.type === 'PERCENT' ? Math.round((subtotalAmount * cp.value) / 100) : cp.value;
      if (cp.maxDiscountAmount) discountAmount = Math.min(discountAmount, cp.maxDiscountAmount);
      discountAmount = Math.min(discountAmount, subtotalAmount);
      appliedCoupon = cp.code;
      cp.usedCount += 1;
    }
  }

  const shippingRates = getShippingAdapter(
    store.settings.freeShippingThreshold,
    store.settings.baseShippingCost
  ).calculateRates(subtotalAmount - discountAmount, parsed.data.shippingAddress.city);
  const selectedRate = shippingRates.find((r) => r.id === parsed.data.shippingMethod) || shippingRates[0];

  const totalAmount = Math.max(0, subtotalAmount - discountAmount + selectedRate.cost);
  const nextSeq = 1026 + store.orders.length;
  const currentUser = getCurrentUser(req);

  const isCod = parsed.data.paymentMethod === 'cod';
  const order: Order = {
    id: `ord-${nextSeq}`,
    orderNumber: `#${nextSeq}`,
    userId: currentUser?.id || 'guest',
    customerName: parsed.data.shippingAddress.recipientName,
    customerMobile: parsed.data.shippingAddress.recipientMobile,
    subtotalAmount,
    discountAmount,
    shippingAmount: selectedRate.cost,
    totalAmount,
    couponCode: appliedCoupon,
    shippingMethod: selectedRate.id,
    shippingMethodLabel: selectedRate.label,
    paymentMethod: parsed.data.paymentMethod,
    shippingAddress: parsed.data.shippingAddress,
    status: isCod ? 'PROCESSING' : 'PENDING_PAYMENT',
    paymentStatus: isCod ? 'UNPAID' : 'PENDING',
    trackingCode: null,
    paymentRefId: null,
    createdAtFa: formatFaDateNow(),
    createdAt: new Date().toISOString(),
    items: snapshots,
    isDemoSeed: false,
  };

  // If COD, deduct stock immediately
  if (isCod) {
    for (const snap of snapshots) {
      const prod = store.products.find((p) => p.id === snap.productId);
      const vari = prod?.variants.find((v) => v.id === snap.variantId);
      if (vari) vari.stockQty = Math.max(0, vari.stockQty - snap.quantity);
      if (prod) prod.salesCount += snap.quantity;
    }
  }

  store.orders.unshift(order);
  res.status(201).json({ order });
});

app.post('/api/payments/initiate', optionalAuth, async (req: AuthenticatedRequest, res) => {
  const schema = z.object({ orderId: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'شناسه سفارش الزامی است.', code: 'VALIDATION_ERROR' });
    return;
  }
  const order = store.orders.find((o) => o.id === parsed.data.orderId);
  if (!order) {
    res.status(404).json({ error: 'سفارش یافت نشد.', code: 'NOT_FOUND' });
    return;
  }
  if (order.userId !== 'guest' && req.auth && order.userId !== req.auth.sub) {
    res.status(403).json({ error: 'دسترسی غیرمجاز به سفارش.', code: 'FORBIDDEN' });
    return;
  }
  if (order.paymentStatus === 'PAID') {
    res.status(409).json({ error: 'این سفارش قبلاً پرداخت شده است.', code: 'ALREADY_PAID' });
    return;
  }
  const adapter = getPaymentAdapter();
  const init = await adapter.initiatePayment(order);
  store.payments.push({
    id: `pay-${Date.now()}`,
    orderId: order.id,
    orderNumber: order.orderNumber,
    provider: init.provider,
    authority: init.authority,
    amount: order.totalAmount,
    status: 'INITIATED',
    createdAt: new Date().toISOString(),
  });
  res.json({ payment: init, order });
});

app.post('/api/payments/verify', async (req, res) => {
  const schema = z.object({
    orderId: z.string().min(1),
    authority: z.string().min(4),
    outcome: z.enum(['success', 'failed']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'اطلاعات تایید پرداخت ناقص است.', code: 'VALIDATION_ERROR' });
    return;
  }
  const order = store.orders.find((o) => o.id === parsed.data.orderId);
  const payment = store.payments.find((p) => p.authority === parsed.data.authority && p.orderId === parsed.data.orderId);
  if (!order || !payment) {
    res.status(404).json({ error: 'تراکنش یافت نشد.', code: 'PAYMENT_NOT_FOUND' });
    return;
  }
  if (store.usedPaymentAuthorities.has(parsed.data.authority) || payment.status === 'VERIFIED') {
    res.status(409).json({ error: 'این تراکنش قبلاً پردازش شده است (جلوگیری از پرداخت تکراری).', code: 'DUPLICATE_VERIFICATION' });
    return;
  }

  const adapter = getPaymentAdapter();
  const verification = await adapter.verifyPayment(parsed.data.authority, parsed.data.outcome);
  store.usedPaymentAuthorities.add(parsed.data.authority);

  if (!verification.verified) {
    payment.status = 'FAILED';
    order.paymentStatus = 'FAILED';
    res.json({ verified: false, order, message: verification.message });
    return;
  }

  payment.status = 'VERIFIED';
  payment.refId = verification.refId;
  order.paymentStatus = 'PAID';
  order.status = 'PROCESSING';
  order.paymentRefId = verification.refId || null;

  for (const snap of order.items) {
    const prod = store.products.find((p) => p.id === snap.productId);
    const vari = prod?.variants.find((v) => v.id === snap.variantId);
    if (vari) vari.stockQty = Math.max(0, vari.stockQty - snap.quantity);
    if (prod) prod.salesCount += snap.quantity;
  }

  await getSmsAdapter().sendOrderNotification(order.customerMobile, order.orderNumber, 'پرداخت موفق');
  res.json({ verified: true, order, refId: verification.refId });
});

// Contact & Newsletter
app.post('/api/contact', (req, res) => {
  const schema = z.object({
    fullName: z.string().trim().min(2, 'نام و نام خانوادگی را وارد کنید.').max(80),
    emailOrMobile: z.string().trim().min(5, 'ایمیل یا شماره تماس معتبر وارد کنید.').max(120),
    message: z.string().trim().min(10, 'پیام باید حداقل ۱۰ کاراکتر باشد.').max(1500),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0].message, code: 'VALIDATION_ERROR' });
    return;
  }
  const msg = {
    id: `msg-${Date.now()}`,
    fullName: parsed.data.fullName,
    emailOrMobile: parsed.data.emailOrMobile,
    message: parsed.data.message,
    createdAtFa: formatFaDateNow(),
    status: 'NEW' as const,
  };
  store.contactMessages.unshift(msg);
  res.status(201).json({ success: true, message: 'پیام شما با موفقیت دریافت شد. کارشناسان شهدانه به‌زودی پاسخ خواهند داد.' });
});

app.post('/api/newsletter', (req, res) => {
  const schema = z.object({
    email: z.string().trim().email('لطفاً یک ایمیل معتبر وارد کنید.'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0].message, code: 'VALIDATION_ERROR' });
    return;
  }
  if (!store.newsletterSubscribers.includes(parsed.data.email)) {
    store.newsletterSubscribers.push(parsed.data.email);
  }
  res.json({ success: true, message: 'عضویت شما در خبرنامه شهدانه با موفقیت انجام شد.' });
});

// ===================== ADMIN ROUTES (/api/admin/*) =====================

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const totalOrders = store.orders.length + 2840;
  const liveRevenue = store.orders
    .filter((o) => o.paymentStatus === 'PAID')
    .reduce((acc, o) => acc + o.totalAmount, 0);
  const totalRevenue = 1245000000 + liveRevenue;
  const totalCustomers = store.users.filter((u) => u.role === 'customer').length + 12556;
  const totalProducts = store.products.length;

  const monthlySales = [
    { month: 'فروردین', revenue: 480000000 },
    { month: 'اردیبهشت', revenue: 640000000 },
    { month: 'خرداد', revenue: 850000000 },
    { month: 'تیر', revenue: 720000000 },
    { month: 'مرداد', revenue: 880000000 },
    { month: 'شهریور', revenue: 1050000000 },
    { month: 'مهر', revenue: 990000000 },
    { month: 'آبان', revenue: 890000000 },
    { month: 'آذر', revenue: 1120000000 },
    { month: 'دی', revenue: 980000000 },
    { month: 'بهمن', revenue: 1190000000 },
    { month: 'اسفند', revenue: 1320000000 },
  ];

  res.json({
    kpis: { totalOrders, totalRevenue, totalCustomers, totalProducts },
    monthlySales,
    orderStatusBreakdown: { delivered: 65, processing: 20, cancelled: 15 },
    recentOrders: store.orders.slice(0, 8),
  });
});

app.get('/api/admin/products', requireAdmin, (_req, res) => {
  res.json({ products: store.products });
});

app.post('/api/admin/products', requireAdmin, (req: AuthenticatedRequest, res) => {
  const schema = z.object({
    name: z.string().trim().min(2),
    categoryId: z.string().min(1),
    honeyType: z.string().trim().min(1),
    shortDescription: z.string().trim().min(5),
    description: z.string().trim().min(5),
    harvestRegion: z.string().trim().default('مراتع ایران'),
    harvestYear: z.string().trim().default('۱۴۰۴'),
    sucrosePercent: z.string().trim().default('۱.۵٪'),
    moisturePercent: z.string().trim().default('۱۶.۰٪'),
    artwork: z.enum(['forest', 'mountain', 'konar', 'thyme', 'citrus', 'organic', 'forty_herbs', 'special_elixir']).default('forest'),
    price: z.number().int().positive(),
    discountPrice: z.number().int().positive().nullable().optional(),
    weightGrams: z.number().int().positive().default(500),
    stockQty: z.number().int().nonnegative(),
    isPublished: z.boolean().default(true),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'اطلاعات محصول ناقص است.', code: 'VALIDATION_ERROR' });
    return;
  }
  const cat = store.categories.find((c) => c.id === parsed.data.categoryId) || store.categories[0];
  const id = `prod-${Date.now()}`;
  const slug = `honey-${Date.now()}`;
  const product: Product = {
    id,
    categoryId: cat.id,
    categoryName: cat.name,
    categorySlug: cat.slug,
    name: parsed.data.name,
    slug,
    shortDescription: parsed.data.shortDescription,
    description: parsed.data.description,
    honeyType: parsed.data.honeyType,
    harvestRegion: parsed.data.harvestRegion,
    harvestYear: parsed.data.harvestYear,
    sucrosePercent: parsed.data.sucrosePercent,
    moisturePercent: parsed.data.moisturePercent,
    benefits: ['۱۰۰٪ طبیعی و خالص', 'آزمایش‌شده و دارای ضمانت اصالت'],
    artwork: parsed.data.artwork,
    galleryArtworks: [parsed.data.artwork, 'organic', 'mountain'],
    isPublished: parsed.data.isPublished,
    isFeatured: true,
    ratingAvg: 5.0,
    reviewCount: 0,
    salesCount: 0,
    createdAt: new Date().toISOString(),
    variants: [
      {
        id: `var-${Date.now()}`,
        sku: `SHD-${Date.now().toString().slice(-5)}`,
        weightGrams: parsed.data.weightGrams,
        label: parsed.data.weightGrams >= 1000 ? `${parsed.data.weightGrams / 1000} کیلوگرم` : `${parsed.data.weightGrams} گرم`,
        price: parsed.data.price,
        discountPrice: parsed.data.discountPrice ?? null,
        stockQty: parsed.data.stockQty,
        isActive: true,
      },
    ],
  };
  store.products.unshift(product);
  const admin = getCurrentUser(req);
  logAdminActivity(admin?.fullName || 'مدیر', 'افزودن محصول جدید', 'Product', product.id, product.name);
  res.status(201).json({ product });
});

app.put('/api/admin/products/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
  const prod = store.products.find((p) => p.id === req.params.id);
  if (!prod) {
    res.status(404).json({ error: 'محصول یافت نشد.', code: 'NOT_FOUND' });
    return;
  }
  const schema = z.object({
    name: z.string().trim().min(2).optional(),
    price: z.number().int().positive().optional(),
    discountPrice: z.number().int().positive().nullable().optional(),
    stockQty: z.number().int().nonnegative().optional(),
    isPublished: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ورودی نامعتبر است.', code: 'VALIDATION_ERROR' });
    return;
  }
  if (parsed.data.name !== undefined) prod.name = parsed.data.name;
  if (parsed.data.isPublished !== undefined) prod.isPublished = parsed.data.isPublished;
  if (prod.variants[0]) {
    if (parsed.data.price !== undefined) prod.variants[0].price = parsed.data.price;
    if (parsed.data.discountPrice !== undefined) prod.variants[0].discountPrice = parsed.data.discountPrice;
    if (parsed.data.stockQty !== undefined) prod.variants[0].stockQty = parsed.data.stockQty;
  }
  const admin = getCurrentUser(req);
  logAdminActivity(admin?.fullName || 'مدیر', 'ویرایش محصول', 'Product', prod.id, prod.name);
  res.json({ product: prod });
});

app.delete('/api/admin/products/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
  const idx = store.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'محصول یافت نشد.', code: 'NOT_FOUND' });
    return;
  }
  const removed = store.products.splice(idx, 1)[0];
  const admin = getCurrentUser(req);
  logAdminActivity(admin?.fullName || 'مدیر', 'حذف محصول', 'Product', removed.id, removed.name);
  res.json({ success: true });
});

app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  res.json({ orders: store.orders });
});

app.patch('/api/admin/orders/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
  const order = store.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'سفارش یافت نشد.', code: 'NOT_FOUND' });
    return;
  }
  const schema = z.object({
    status: z.enum(['PENDING_PAYMENT', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']).optional(),
    paymentStatus: z.enum(['UNPAID', 'PENDING', 'PAID', 'FAILED', 'REFUNDED']).optional(),
    trackingCode: z.string().trim().max(60).nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'وضعیت نامعتبر است.', code: 'VALIDATION_ERROR' });
    return;
  }
  if (parsed.data.status) order.status = parsed.data.status;
  if (parsed.data.paymentStatus) order.paymentStatus = parsed.data.paymentStatus;
  if (parsed.data.trackingCode !== undefined) order.trackingCode = parsed.data.trackingCode;
  const admin = getCurrentUser(req);
  logAdminActivity(admin?.fullName || 'مدیر', 'تغییر وضعیت سفارش', 'Order', order.orderNumber, `وضعیت: ${order.status}`);
  res.json({ order });
});

app.get('/api/admin/customers', requireAdmin, (_req, res) => {
  const customers = store.users
    .filter((u) => u.role === 'customer')
    .map((u) => {
      const userOrders = store.orders.filter((o) => o.userId === u.id);
      return {
        id: u.id,
        fullName: u.fullName,
        mobile: u.mobile,
        email: u.email,
        isActive: u.isActive,
        joinDateFa: u.joinDateFa,
        orderCount: userOrders.length,
        totalSpent: userOrders.filter((o) => o.paymentStatus === 'PAID').reduce((s, o) => s + o.totalAmount, 0),
      };
    });
  res.json({ customers });
});

app.patch('/api/admin/customers/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
  const user = store.users.find((u) => u.id === req.params.id && u.role === 'customer');
  if (!user) {
    res.status(404).json({ error: 'مشتری یافت نشد.', code: 'NOT_FOUND' });
    return;
  }
  const schema = z.object({ isActive: z.boolean() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'درخواست نامعتبر است.', code: 'VALIDATION_ERROR' });
    return;
  }
  user.isActive = parsed.data.isActive;
  const admin = getCurrentUser(req);
  logAdminActivity(admin?.fullName || 'مدیر', 'تغییر وضعیت مشتری', 'Customer', user.id, user.isActive ? 'فعال شد' : 'مسدود شد');
  res.json({ success: true, isActive: user.isActive });
});

app.get('/api/admin/coupons', requireAdmin, (_req, res) => {
  res.json({ coupons: store.coupons });
});

app.post('/api/admin/coupons', requireAdmin, (req: AuthenticatedRequest, res) => {
  const schema = z.object({
    code: z.string().trim().min(3).max(24),
    type: z.enum(['PERCENT', 'FIXED']),
    value: z.number().int().positive(),
    minOrderAmount: z.number().int().nonnegative().default(0),
    usageLimit: z.number().int().positive().default(100),
    expiresAtFa: z.string().trim().default('۱۴۰۵/۱۲/۲۹'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'اطلاعات کد تخفیف نامعتبر است.', code: 'VALIDATION_ERROR' });
    return;
  }
  const coupon = {
    id: `cp-${Date.now()}`,
    code: parsed.data.code.toUpperCase(),
    type: parsed.data.type,
    value: parsed.data.value,
    minOrderAmount: parsed.data.minOrderAmount,
    maxDiscountAmount: parsed.data.type === 'PERCENT' ? 500000 : null,
    usageLimit: parsed.data.usageLimit,
    usedCount: 0,
    expiresAtFa: parsed.data.expiresAtFa,
    isActive: true,
  };
  store.coupons.unshift(coupon);
  const admin = getCurrentUser(req);
  logAdminActivity(admin?.fullName || 'مدیر', 'ایجاد کد تخفیف', 'Coupon', coupon.code, `${coupon.value}`);
  res.status(201).json({ coupon });
});

app.delete('/api/admin/coupons/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
  const idx = store.coupons.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'کد تخفیف یافت نشد.', code: 'NOT_FOUND' });
    return;
  }
  const removed = store.coupons.splice(idx, 1)[0];
  const admin = getCurrentUser(req);
  logAdminActivity(admin?.fullName || 'مدیر', 'حذف کد تخفیف', 'Coupon', removed.code, 'حذف شد');
  res.json({ success: true });
});

app.get('/api/admin/reviews', requireAdmin, (_req, res) => {
  res.json({ reviews: store.reviews });
});

app.patch('/api/admin/reviews/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
  const review = store.reviews.find((r) => r.id === req.params.id);
  if (!review) {
    res.status(404).json({ error: 'نظر یافت نشد.', code: 'NOT_FOUND' });
    return;
  }
  const schema = z.object({ isApproved: z.boolean() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'درخواست نامعتبر است.', code: 'VALIDATION_ERROR' });
    return;
  }
  review.isApproved = parsed.data.isApproved;
  const admin = getCurrentUser(req);
  logAdminActivity(admin?.fullName || 'مدیر', 'بررسی نظر کاربر', 'Review', review.id, review.isApproved ? 'تایید شد' : 'رد شد');
  res.json({ review });
});

app.get('/api/admin/reports', requireAdmin, (_req, res) => {
  const dailyBars = [
    { day: '۱', amount: 34000000 },
    { day: '۳', amount: 65000000 },
    { day: '۵', amount: 49000000 },
    { day: '۷', amount: 62000000 },
    { day: '۱۰', amount: 91000000 },
    { day: '۱۲', amount: 74000000 },
    { day: '۱۴', amount: 59000000 },
    { day: '۱۶', amount: 118000000 },
    { day: '۱۸', amount: 92000000 },
    { day: '۲۰', amount: 74000000 },
    { day: '۲۳', amount: 81000000 },
    { day: '۲۵', amount: 71000000 },
    { day: '۲۷', amount: 82000000 },
    { day: '۲۹', amount: 66000000 },
    { day: '۳۰', amount: 48000000 },
  ];
  res.json({
    summary: {
      avgOrderValue: 4400000,
      totalOrders: 2845 + store.orders.length,
      totalSales: 1250000000 + store.orders.reduce((s, o) => s + o.totalAmount, 0),
    },
    dailyBars,
    categoryShares: [
      { label: 'عسل طبیعی', percent: 45, color: '#16A34A' },
      { label: 'عسل ارگانیک', percent: 35, color: '#2563EB' },
      { label: 'عسل ویژه و کنار', percent: 20, color: '#F4B41A' },
    ],
  });
});

app.get('/api/admin/settings', requireAdmin, (_req, res) => {
  res.json({ settings: store.settings, auditLogs: store.auditLogs.slice(0, 20) });
});

app.put('/api/admin/settings', requireAdmin, (req: AuthenticatedRequest, res) => {
  const schema = z.object({
    storeName: z.string().trim().min(2).optional(),
    shortDescription: z.string().trim().min(2).optional(),
    phone: z.string().trim().min(4).optional(),
    email: z.string().trim().email().optional(),
    address: z.string().trim().min(4).optional(),
    primaryColor: z.string().trim().optional(),
    freeShippingThreshold: z.number().int().nonnegative().optional(),
    baseShippingCost: z.number().int().nonnegative().optional(),
    paymentProvider: z.string().trim().optional(),
    paymentSandboxMode: z.boolean().optional(),
    smsProvider: z.string().trim().optional(),
    shippingProvider: z.string().trim().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'تنظیمات نامعتبر است.', code: 'VALIDATION_ERROR' });
    return;
  }
  Object.assign(store.settings, parsed.data);
  const admin = getCurrentUser(req);
  logAdminActivity(admin?.fullName || 'مدیر', 'ذخیره تنظیمات سایت', 'Settings', 'global', 'به‌روزرسانی تنظیمات فروشگاه');
  res.json({ settings: store.settings });
});

app.get('/api/admin/content', requireAdmin, (_req, res) => {
  res.json({
    pages: store.pages,
    blogPosts: store.blogPosts,
    faqs: store.faqs,
    banners: store.banners,
    contactMessages: store.contactMessages,
  });
});

app.post('/api/admin/content/faq', requireAdmin, (req: AuthenticatedRequest, res) => {
  const schema = z.object({
    question: z.string().trim().min(5),
    answer: z.string().trim().min(5),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'متن سوال و پاسخ الزامی است.', code: 'VALIDATION_ERROR' });
    return;
  }
  const faq = {
    id: `faq-${Date.now()}`,
    question: parsed.data.question,
    answer: parsed.data.answer,
    sortOrder: store.faqs.length + 1,
    isActive: true,
  };
  store.faqs.push(faq);
  const admin = getCurrentUser(req);
  logAdminActivity(admin?.fullName || 'مدیر', 'افزودن سوال متداول', 'FAQ', faq.id, faq.question);
  res.status(201).json({ faq });
});

app.post('/api/admin/content/blog', requireAdmin, (req: AuthenticatedRequest, res) => {
  const schema = z.object({
    title: z.string().trim().min(3),
    excerpt: z.string().trim().min(5),
    content: z.string().trim().min(10),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'اطلاعات مقاله ناقص است.', code: 'VALIDATION_ERROR' });
    return;
  }
  const post = {
    id: `blog-${Date.now()}`,
    title: parsed.data.title,
    slug: `post-${Date.now()}`,
    excerpt: parsed.data.excerpt,
    content: parsed.data.content,
    publishedAtFa: formatFaDateNow(),
    isPublished: true,
  };
  store.blogPosts.unshift(post);
  const admin = getCurrentUser(req);
  logAdminActivity(admin?.fullName || 'مدیر', 'انتشار مقاله جدید', 'BlogPost', post.id, post.title);
  res.status(201).json({ post });
});

app.delete('/api/admin/content/:kind/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
  const { kind, id } = req.params;
  if (kind === 'faq') {
    store.faqs = store.faqs.filter((f) => f.id !== id);
  } else if (kind === 'blog') {
    store.blogPosts = store.blogPosts.filter((b) => b.id !== id);
  } else if (kind === 'page') {
    store.pages = store.pages.filter((p) => p.id !== id);
  }
  const admin = getCurrentUser(req);
  logAdminActivity(admin?.fullName || 'مدیر', 'حذف محتوا', kind, id, 'حذف از CMS');
  res.json({ success: true });
});

// Start Vite middleware in dev or serve dist in production
async function startServer() {
  const PORT = 3000;
  const distPath = path.resolve(process.cwd(), 'dist');

  if (process.env.NODE_ENV !== 'production' || !fs.existsSync(distPath)) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Shahdaneh server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
