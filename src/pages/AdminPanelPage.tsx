import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Bell,
  Box,
  Download,
  Edit3,
  Eye,
  FileText,
  Home,
  Lock,
  LogOut,
  MessageSquare,
  Percent,
  Plus,
  Printer,
  Search,
  Settings as SettingsIcon,
  ShoppingCart,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  AdminActivityLog,
  AdminOverviewData,
  BlogPost,
  Category,
  CmsPage,
  ContactMessage,
  Coupon,
  FaqItem,
  Order,
  OrderStatus,
  Product,
  Review,
  SiteSettings,
  User,
} from '../shared/types';
import {
  apiFetch,
  formatNumberFa,
  formatToman,
  getOrderStatusInfo,
  setAuthToken,
  toFaDigits,
} from '../utils/format';
import { HoneyJarIllustration, ShahdanehLogo } from '../components/HoneyArtwork';

type AdminTab =
  | 'dashboard'
  | 'products'
  | 'orders'
  | 'customers'
  | 'discounts'
  | 'reviews'
  | 'reports'
  | 'content'
  | 'settings';

interface AdminPanelPageProps {
  user: User | null;
  categories: Category[];
  adminSetupStatus: { hasEnvPasscode: boolean; isClaimed: boolean };
  onAuthSuccess: (user: User) => void;
  onSettingsUpdated: (settings: SiteSettings) => void;
  onProductsChanged: () => void;
  onBackToStore: () => void;
}

export const AdminPanelPage: React.FC<AdminPanelPageProps> = ({
  user,
  categories,
  adminSetupStatus,
  onAuthSuccess,
  onSettingsUpdated,
  onProductsChanged,
  onBackToStore,
}) => {
  const isAdmin = user && ['super_admin', 'store_manager', 'content_editor', 'support'].includes(user.role);

  // Admin Login / First-run Claim State
  const [adminPass, setAdminPass] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [isClaimedLocal, setIsClaimedLocal] = useState(adminSetupStatus.isClaimed);

  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<
    { id: string; fullName: string; mobile: string; email?: string | null; isActive: boolean; joinDateFa: string; orderCount: number; totalSpent: number }[]
  >([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reports, setReports] = useState<{
    summary: { avgOrderValue: number; totalOrders: number; totalSales: number };
    dailyBars: { day: string; amount: number }[];
    categoryShares: { label: string; percent: number; color: string }[];
  } | null>(null);
  const [cms, setCms] = useState<{
    pages: CmsPage[];
    blogPosts: BlogPost[];
    faqs: FaqItem[];
    contactMessages: ContactMessage[];
  } | null>(null);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [auditLogs, setAuditLogs] = useState<AdminActivityLog[]>([]);

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Modals
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [newProd, setNewProd] = useState({
    name: '',
    categoryId: categories[0]?.id || 'cat-natural',
    honeyType: 'جنگلی',
    shortDescription: '',
    description: '',
    price: 890000,
    discountPrice: '',
    weightGrams: 500,
    stockQty: 50,
    artwork: 'forest',
  });
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [orderStatusDraft, setOrderStatusDraft] = useState<OrderStatus>('PROCESSING');
  const [trackingDraft, setTrackingDraft] = useState('');

  const [couponModalOpen, setCouponModalOpen] = useState(false);
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    type: 'PERCENT' as 'PERCENT' | 'FIXED',
    value: 15,
    minOrderAmount: 400000,
    usageLimit: 100,
    expiresAtFa: '۱۴۰۵/۱۲/۲۹',
  });

  // CMS & Settings sub-tabs
  const [cmsTab, setCmsTab] = useState<'pages' | 'blog' | 'faqs' | 'messages'>('pages');
  const [settingsTab, setSettingsTab] = useState<'general' | 'theme' | 'payment' | 'shipping' | 'logs'>('general');
  const [settingsSavedMsg, setSettingsSavedMsg] = useState<string | null>(null);

  const [newFaq, setNewFaq] = useState({ question: '', answer: '' });
  const [newBlog, setNewBlog] = useState({ title: '', excerpt: '', content: '' });

  const loadAllAdminData = async () => {
    try {
      const [ov, pr, or, cu, cp, rv, rp, cm, st] = await Promise.all([
        apiFetch<AdminOverviewData>('/api/admin/overview'),
        apiFetch<{ products: Product[] }>('/api/admin/products'),
        apiFetch<{ orders: Order[] }>('/api/admin/orders'),
        apiFetch<{ customers: typeof customers }>('/api/admin/customers'),
        apiFetch<{ coupons: Coupon[] }>('/api/admin/coupons'),
        apiFetch<{ reviews: Review[] }>('/api/admin/reviews'),
        apiFetch<NonNullable<typeof reports>>('/api/admin/reports'),
        apiFetch<NonNullable<typeof cms>>('/api/admin/content'),
        apiFetch<{ settings: SiteSettings; auditLogs: AdminActivityLog[] }>('/api/admin/settings'),
      ]);
      setOverview(ov);
      setProducts(pr.products);
      setOrders(or.orders);
      setCustomers(cu.customers);
      setCoupons(cp.coupons);
      setReviews(rv.reviews);
      setReports(rp);
      setCms(cm);
      setSettings(st.settings);
      setAuditLogs(st.auditLogs);
    } catch {
      // handled gracefully
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadAllAdminData();
    }
  }, [isAdmin]);

  const needsFirstRunClaim = !adminSetupStatus.hasEnvPasscode && !isClaimedLocal;

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const endpoint = needsFirstRunClaim ? '/api/auth/admin-claim' : '/api/auth/admin-login';
      const res = await apiFetch<{ token: string; user: User }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ password: adminPass }),
      });
      setAuthToken(res.token);
      setIsClaimedLocal(true);
      onAuthSuccess(res.user);
    } catch (err) {
      setAuthError((err as Error).message);
    } finally {
      setAuthLoading(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl border border-[#EADFCE] max-w-md w-full p-8 space-y-6 shadow-sm">
          <div className="flex items-center justify-between">
            <ShahdanehLogo />
            <button
              type="button"
              onClick={onBackToStore}
              className="text-xs font-bold text-[#8C5A2B] hover:text-[#2D1B0E] inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>بازگشت به فروشگاه</span>
            </button>
          </div>

          <div className="space-y-1">
            <h1 className="text-xl font-extrabold text-[#2D1B0E] flex items-center gap-2">
              <Lock className="w-5 h-5 text-[#F4B41A]" />
              <span>{needsFirstRunClaim ? 'راه‌اندازی اولیه پنل مدیریت' : 'ورود به پنل مدیریت شهدانه'}</span>
            </h1>
            <p className="text-xs text-[#786452] leading-6">
              {needsFirstRunClaim
                ? 'برای اولین ورود، یک رمز عبور مدیریتی (حداقل ۶ کاراکتر) انتخاب کنید تا دسترسی ادمین فعال شود.'
                : 'رمز عبور مدیریت را وارد نمایید.'}
            </p>
          </div>

          <form onSubmit={handleAdminAuth} className="space-y-4">
            <input
              type="password"
              required
              minLength={6}
              value={adminPass}
              onChange={(e) => setAdminPass(e.target.value)}
              placeholder={needsFirstRunClaim ? 'انتخاب رمز عبور مدیر کل...' : 'رمز عبور مدیریت...'}
              className="w-full h-11 px-4 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
            />
            {authError && <p className="text-xs font-semibold text-rose-600">{authError}</p>}
            <button
              type="submit"
              disabled={authLoading}
              className="w-full h-11 rounded-xl bg-[#F4B41A] hover:bg-[#E09F0A] text-[#2D1B0E] font-extrabold text-sm cursor-pointer"
            >
              {authLoading ? 'در حال بررسی...' : needsFirstRunClaim ? 'ثبت رمز و ورود به پنل' : 'ورود به پنل مدیریت'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify({
        ...newProd,
        discountPrice: newProd.discountPrice ? Number(newProd.discountPrice) : null,
      }),
    });
    setProductModalOpen(false);
    setNewProd({ ...newProd, name: '', shortDescription: '', description: '' });
    onProductsChanged();
    loadAllAdminData();
  };

  const handleDeleteProduct = async (id: string) => {
    await apiFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    onProductsChanged();
    loadAllAdminData();
  };

  const handleToggleProductStatus = async (p: Product) => {
    await apiFetch(`/api/admin/products/${p.id}`, {
      method: 'PUT',
      body: JSON.stringify({ isPublished: !p.isPublished }),
    });
    onProductsChanged();
    loadAllAdminData();
  };

  const handleUpdateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    await apiFetch(`/api/admin/orders/${editingOrder.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: orderStatusDraft, trackingCode: trackingDraft || null }),
    });
    setEditingOrder(null);
    loadAllAdminData();
  };

  const handleToggleCustomer = async (id: string, current: boolean) => {
    await apiFetch(`/api/admin/customers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !current }),
    });
    loadAllAdminData();
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/coupons', {
      method: 'POST',
      body: JSON.stringify(newCoupon),
    });
    setCouponModalOpen(false);
    setNewCoupon({ ...newCoupon, code: '' });
    loadAllAdminData();
  };

  const handleDeleteCoupon = async (id: string) => {
    await apiFetch(`/api/admin/coupons/${id}`, { method: 'DELETE' });
    loadAllAdminData();
  };

  const handleToggleReview = async (id: string, approve: boolean) => {
    await apiFetch(`/api/admin/reviews/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isApproved: approve }),
    });
    loadAllAdminData();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const res = await apiFetch<{ settings: SiteSettings }>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
    onSettingsUpdated(res.settings);
    setSettingsSavedMsg('تنظیمات با موفقیت ذخیره شد.');
    loadAllAdminData();
  };

  const handleExportExcelCsv = () => {
    const header = ['شماره سفارش', 'نام مشتری', 'موبایل', 'تاریخ', 'وضعیت', 'مبلغ کل (تومان)'];
    const rows = orders.map((o) => [
      o.orderNumber,
      o.customerName,
      o.customerMobile,
      o.createdAtFa,
      getOrderStatusInfo(o.status).label,
      String(o.totalAmount),
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'shahdaneh-sales-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const pendingReviewsCount = reviews.filter((r) => !r.isApproved).length;

  const sidebarLinks: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'داشبورد', icon: Home },
    { id: 'products', label: 'محصولات', icon: Box },
    { id: 'orders', label: 'سفارش‌ها', icon: ShoppingCart },
    { id: 'customers', label: 'مشتریان', icon: Users },
    { id: 'discounts', label: 'تخفیف‌ها', icon: Percent },
    { id: 'reviews', label: 'نظرات', icon: MessageSquare },
    { id: 'reports', label: 'گزارش‌ها', icon: BarChart3 },
    { id: 'content', label: 'مدیریت محتوا', icon: FileText },
    { id: 'settings', label: 'تنظیمات', icon: SettingsIcon },
  ];

  // Filtered collections
  const filteredProducts = products.filter((p) => {
    const matchCat = categoryFilter === 'all' || p.categoryId === categoryFilter;
    const matchQ = !searchTerm || p.name.includes(searchTerm) || p.categoryName.includes(searchTerm);
    return matchCat && matchQ;
  });

  const filteredOrders = orders.filter(
    (o) => !searchTerm || o.orderNumber.includes(searchTerm) || o.customerName.includes(searchTerm)
  );

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col lg:flex-row">
      {/* Dark Espresso Sidebar matching 01_dashboard */}
      <aside className="lg:w-64 bg-[#2D1B0E] text-[#F5EFE6] p-4 flex flex-col justify-between shrink-0 no-print">
        <div className="space-y-6">
          <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#3D2412]">
            <div className="w-10 h-10 rounded-full bg-[#F4B41A] text-[#2D1B0E] font-extrabold flex items-center justify-center shrink-0">
              م
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">مدیر سیستم</p>
              <p className="text-[11px] text-[#D8C7B2]">مدیر کل شهدانه</p>
            </div>
          </div>

          <nav className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-1 gap-1.5">
            {sidebarLinks.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setSearchTerm('');
                  }}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#F4B41A] text-[#2D1B0E] font-extrabold'
                      : 'text-[#E6D5BE] hover:bg-[#3D2412] hover:text-white'
                  }`}
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                  {item.id === 'reviews' && pendingReviewsCount > 0 && (
                    <span className="mr-auto px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] tabular-nums">
                      {toFaDigits(pendingReviewsCount)}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-6 space-y-2 border-t border-[#472C17] mt-6">
          <button
            type="button"
            onClick={onBackToStore}
            className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[#FCD34D] hover:bg-[#3D2412] cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>مشاهده فروشگاه</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthToken(null);
              onBackToStore();
            }}
            className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-rose-300 hover:bg-[#3D2412] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>خروج از سیستم</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 overflow-x-hidden">
        {/* Top Admin Header */}
        <div className="bg-white rounded-2xl border border-[#EADFCE] px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <ShahdanehLogo compact />
            <span className="text-sm font-bold text-[#786452]">/ پنل مدیریت</span>
          </div>

          <div className="flex items-center gap-3 flex-1 max-w-md justify-end">
            <div className="relative flex-1 max-w-xs">
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="جستجو در پنل مدیریت..."
                className="w-full h-10 pr-3.5 pl-9 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
              />
              <Search className="w-4 h-4 text-[#786452] absolute left-3 top-3" />
            </div>
            <button
              type="button"
              onClick={() => setTab('reviews')}
              aria-label="اعلان نظرات در انتظار تایید"
              className="relative w-10 h-10 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] flex items-center justify-center text-[#3D2412] cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {pendingReviewsCount > 0 && (
                <span className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {toFaDigits(pendingReviewsCount)}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* 1. DASHBOARD */}
        {tab === 'dashboard' && overview && (
          <div className="space-y-6">
            {/* 4 KPI Cards matching 01_dashboard */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {[
                {
                  title: 'کل سفارشات',
                  val: formatNumberFa(overview.kpis.totalOrders),
                  growth: '۱۲٪',
                  bg: 'bg-[#FFF8E6]',
                  iconBg: 'text-[#F59E0B]',
                  icon: ShoppingCart,
                },
                {
                  title: 'درآمد کل (تومان)',
                  val: formatNumberFa(overview.kpis.totalRevenue),
                  growth: '۱۸٪',
                  bg: 'bg-[#ECFDF5]',
                  iconBg: 'text-emerald-600',
                  icon: BarChart3,
                },
                {
                  title: 'مشتریان',
                  val: formatNumberFa(overview.kpis.totalCustomers),
                  growth: '۱۶٪',
                  bg: 'bg-[#F5F3FF]',
                  iconBg: 'text-violet-600',
                  icon: Users,
                },
                {
                  title: 'محصولات فعال',
                  val: formatNumberFa(overview.kpis.totalProducts),
                  growth: '۲٪',
                  bg: 'bg-[#EFF6FF]',
                  iconBg: 'text-blue-600',
                  icon: Box,
                },
              ].map((kpi) => (
                <div
                  key={kpi.title}
                  className={`${kpi.bg} rounded-2xl border border-[#EADFCE] p-5 flex items-center justify-between`}
                >
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-[#5A4431]">{kpi.title}</p>
                    <p className="text-xl sm:text-2xl font-extrabold text-[#2D1B0E] tabular-nums">{kpi.val}</p>
                    <p className="text-xs font-bold text-emerald-700 tabular-nums">▲ {kpi.growth}</p>
                  </div>
                  <div className={`w-12 h-12 rounded-2xl bg-white/80 flex items-center justify-center ${kpi.iconBg}`}>
                    <kpi.icon className="w-6 h-6" />
                  </div>
                </div>
              ))}
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* 12-Month Sales Chart */}
              <div className="lg:col-span-8 bg-white rounded-2xl border border-[#EADFCE] p-5 space-y-4">
                <h2 className="font-extrabold text-base text-[#2D1B0E]">نمودار فروش ۱۲ ماه گذشته</h2>
                <div className="w-full overflow-x-auto">
                  <svg viewBox="0 0 680 220" className="w-full min-w-[520px] h-52">
                    <defs>
                      <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#F4B41A" stopOpacity="0.4" />
                        <stop offset="100%" stopColor="#F4B41A" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>
                    {[40, 85, 130, 175].map((y) => (
                      <line key={y} x1="40" y1={y} x2="660" y2={y} stroke="#EFE6D7" strokeWidth="1" />
                    ))}
                    {(() => {
                      const maxRev = 1400000000;
                      const pts = overview.monthlySales.map((m, idx) => {
                        const x = 60 + idx * 53;
                        const y = 175 - (m.revenue / maxRev) * 135;
                        return { x, y, month: m.month };
                      });
                      const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                      const areaD = `${pathD} L ${pts[pts.length - 1].x} 175 L ${pts[0].x} 175 Z`;
                      return (
                        <>
                          <path d={areaD} fill="url(#salesFill)" />
                          <path d={pathD} fill="none" stroke="#F4B41A" strokeWidth="3" />
                          {pts.map((p) => (
                            <g key={p.month}>
                              <circle cx={p.x} cy={p.y} r="4.5" fill="#F4B41A" stroke="#FFFFFF" strokeWidth="1.5" />
                              <text
                                x={p.x}
                                y="198"
                                textAnchor="middle"
                                fontSize="10"
                                fill="#786452"
                                fontFamily="Vazirmatn, sans-serif"
                              >
                                {p.month}
                              </text>
                            </g>
                          ))}
                        </>
                      );
                    })()}
                  </svg>
                </div>
              </div>

              {/* Donut Chart: Orders by Status */}
              <div className="lg:col-span-4 bg-white rounded-2xl border border-[#EADFCE] p-5 space-y-4">
                <h2 className="font-extrabold text-base text-[#2D1B0E]">سفارش‌ها بر اساس وضعیت</h2>
                <div className="flex items-center justify-around gap-4 py-2">
                  <svg viewBox="0 0 140 140" className="w-36 h-36">
                    <circle cx="70" cy="70" r="52" fill="none" stroke="#E5E7EB" strokeWidth="18" />
                    <circle
                      cx="70"
                      cy="70"
                      r="52"
                      fill="none"
                      stroke="#16A34A"
                      strokeWidth="18"
                      strokeDasharray="212 327"
                      transform="rotate(-90 70 70)"
                    />
                    <circle
                      cx="70"
                      cy="70"
                      r="52"
                      fill="none"
                      stroke="#2563EB"
                      strokeWidth="18"
                      strokeDasharray="65 327"
                      strokeDashoffset="-212"
                      transform="rotate(-90 70 70)"
                    />
                    <circle
                      cx="70"
                      cy="70"
                      r="52"
                      fill="none"
                      stroke="#EF4444"
                      strokeWidth="18"
                      strokeDasharray="50 327"
                      strokeDashoffset="-277"
                      transform="rotate(-90 70 70)"
                    />
                    <text x="70" y="68" textAnchor="middle" fontSize="14" fontWeight="800" fill="#2D1B0E">
                      {formatNumberFa(overview.kpis.totalOrders)}
                    </text>
                    <text x="70" y="85" textAnchor="middle" fontSize="10" fill="#786452">
                      سفارش
                    </text>
                  </svg>

                  <div className="space-y-2.5 text-xs font-semibold">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-emerald-600" />
                      <span>۶۵٪ تحویل شده</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-blue-600" />
                      <span>۲۰٪ در حال پردازش</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-rose-500" />
                      <span>۱۵٪ لغو شده</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Orders */}
            <div className="bg-white rounded-2xl border border-[#EADFCE] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-extrabold text-base text-[#2D1B0E]">آخرین سفارش‌ها</h2>
                <button
                  type="button"
                  onClick={() => setTab('orders')}
                  className="text-xs font-bold text-[#8C5A2B] cursor-pointer"
                >
                  مشاهده همه
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-right">
                  <thead>
                    <tr className="bg-[#FAF7F2] text-xs text-[#786452]">
                      <th className="py-3 px-4">شماره سفارش</th>
                      <th className="py-3 px-4">مشتری</th>
                      <th className="py-3 px-4">مبلغ</th>
                      <th className="py-3 px-4">وضعیت</th>
                      <th className="py-3 px-4">تاریخ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDE5D6]">
                    {overview.recentOrders.slice(0, 5).map((ord) => {
                      const st = getOrderStatusInfo(ord.status);
                      return (
                        <tr key={ord.id}>
                          <td className="py-3 px-4 font-bold tabular-nums">{ord.orderNumber}</td>
                          <td className="py-3 px-4">{ord.customerName}</td>
                          <td className="py-3 px-4 font-bold tabular-nums">{formatToman(ord.totalAmount)}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${st.className}`}>
                              {st.label}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-[#786452] tabular-nums">{ord.createdAtFa}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 2. PRODUCTS MANAGEMENT */}
        {tab === 'products' && (
          <div className="bg-white rounded-2xl border border-[#EADFCE] p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-lg font-extrabold text-[#2D1B0E]">مدیریت محصولات</h1>
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
                >
                  <option value="all">همه دسته‌ها</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setProductModalOpen(true)}
                  className="h-10 px-4 rounded-xl bg-[#F4B41A] hover:bg-[#E09F0A] text-[#2D1B0E] font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>افزودن محصول جدید</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-right">
                <thead>
                  <tr className="bg-[#FAF7F2] text-xs text-[#786452]">
                    <th className="py-3 px-4">تصویر</th>
                    <th className="py-3 px-4">نام محصول</th>
                    <th className="py-3 px-4">قیمت (تومان)</th>
                    <th className="py-3 px-4">موجودی</th>
                    <th className="py-3 px-4">وضعیت</th>
                    <th className="py-3 px-4">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE5D6]">
                  {filteredProducts.map((p) => {
                    const v = p.variants[0];
                    return (
                      <tr key={p.id}>
                        <td className="py-2.5 px-4">
                          <div className="w-12 h-12 rounded-lg bg-[#FAF6EE] p-1">
                            <HoneyJarIllustration artwork={p.artwork} size="sm" />
                          </div>
                        </td>
                        <td className="py-2.5 px-4 font-bold text-[#2D1B0E]">
                          {p.name}
                          <span className="block text-[11px] font-normal text-[#786452]">{p.categoryName}</span>
                        </td>
                        <td className="py-2.5 px-4 font-bold tabular-nums">{formatNumberFa(v?.price || 0)}</td>
                        <td className="py-2.5 px-4 tabular-nums">{formatNumberFa(v?.stockQty || 0)}</td>
                        <td className="py-2.5 px-4">
                          <button
                            type="button"
                            onClick={() => handleToggleProductStatus(p)}
                            className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                              p.isPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-600'
                            }`}
                          >
                            {p.isPublished ? 'فعال' : 'پیش‌نویس'}
                          </button>
                        </td>
                        <td className="py-2.5 px-4">
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p.id)}
                            className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                            aria-label="حذف محصول"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. ORDERS MANAGEMENT */}
        {tab === 'orders' && (
          <div className="bg-white rounded-2xl border border-[#EADFCE] p-5 space-y-5">
            <h1 className="text-lg font-extrabold text-[#2D1B0E]">مدیریت سفارش‌ها</h1>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-right">
                <thead>
                  <tr className="bg-[#FAF7F2] text-xs text-[#786452]">
                    <th className="py-3 px-4">شماره سفارش</th>
                    <th className="py-3 px-4">مشتری</th>
                    <th className="py-3 px-4">مبلغ کل</th>
                    <th className="py-3 px-4">وضعیت</th>
                    <th className="py-3 px-4">تاریخ</th>
                    <th className="py-3 px-4">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE5D6]">
                  {filteredOrders.map((ord) => {
                    const st = getOrderStatusInfo(ord.status);
                    return (
                      <tr key={ord.id}>
                        <td className="py-3 px-4 font-bold tabular-nums">{ord.orderNumber}</td>
                        <td className="py-3 px-4">{ord.customerName}</td>
                        <td className="py-3 px-4 font-bold tabular-nums">{formatToman(ord.totalAmount)}</td>
                        <td className="py-3 px-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-bold ${st.className}`}>{st.label}</span>
                        </td>
                        <td className="py-3 px-4 text-[#786452] tabular-nums">{ord.createdAtFa}</td>
                        <td className="py-3 px-4 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingOrder(ord);
                              setOrderStatusDraft(ord.status);
                              setTrackingDraft(ord.trackingCode || '');
                            }}
                            className="p-1.5 rounded-lg text-blue-700 hover:bg-blue-50 cursor-pointer"
                            aria-label="ویرایش وضعیت"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingOrder(ord);
                              setOrderStatusDraft(ord.status);
                              setTrackingDraft(ord.trackingCode || '');
                            }}
                            className="p-1.5 rounded-lg text-[#8C5A2B] hover:bg-[#FAF7F2] cursor-pointer"
                            aria-label="مشاهده جزئیات"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. CUSTOMERS MANAGEMENT */}
        {tab === 'customers' && (
          <div className="bg-white rounded-2xl border border-[#EADFCE] p-5 space-y-5">
            <h1 className="text-lg font-extrabold text-[#2D1B0E]">مدیریت مشتریان</h1>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-right">
                <thead>
                  <tr className="bg-[#FAF7F2] text-xs text-[#786452]">
                    <th className="py-3 px-4">نام و نام خانوادگی</th>
                    <th className="py-3 px-4">شماره موبایل</th>
                    <th className="py-3 px-4">تعداد سفارش</th>
                    <th className="py-3 px-4">تاریخ عضویت</th>
                    <th className="py-3 px-4">وضعیت حساب</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE5D6]">
                  {customers.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3 px-4 font-bold">{c.fullName}</td>
                      <td className="py-3 px-4 tabular-nums">{c.mobile}</td>
                      <td className="py-3 px-4 tabular-nums">{formatNumberFa(c.orderCount)}</td>
                      <td className="py-3 px-4 text-[#786452] tabular-nums">{c.joinDateFa}</td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleCustomer(c.id, c.isActive)}
                          className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                            c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {c.isActive ? 'فعال' : 'مسدود'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 5. DISCOUNTS */}
        {tab === 'discounts' && (
          <div className="bg-white rounded-2xl border border-[#EADFCE] p-5 space-y-5">
            <div className="flex items-center justify-between">
              <h1 className="text-lg font-extrabold text-[#2D1B0E]">مدیریت تخفیف‌ها</h1>
              <button
                type="button"
                onClick={() => setCouponModalOpen(true)}
                className="h-10 px-4 rounded-xl bg-[#F4B41A] text-[#2D1B0E] font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>افزودن تخفیف</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-right">
                <thead>
                  <tr className="bg-[#FAF7F2] text-xs text-[#786452]">
                    <th className="py-3 px-4">کد تخفیف</th>
                    <th className="py-3 px-4">نوع تخفیف</th>
                    <th className="py-3 px-4">مقدار</th>
                    <th className="py-3 px-4">تاریخ انقضا</th>
                    <th className="py-3 px-4">وضعیت</th>
                    <th className="py-3 px-4">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE5D6]">
                  {coupons.map((cp) => (
                    <tr key={cp.id}>
                      <td className="py-3 px-4 font-mono font-bold">{cp.code}</td>
                      <td className="py-3 px-4">{cp.type === 'PERCENT' ? 'درصدی' : 'مبلغی'}</td>
                      <td className="py-3 px-4 font-bold tabular-nums">
                        {cp.type === 'PERCENT' ? `${toFaDigits(cp.value)}٪` : formatToman(cp.value)}
                      </td>
                      <td className="py-3 px-4 tabular-nums">{cp.expiresAtFa}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold ${
                            cp.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {cp.isActive ? 'فعال' : 'منقضی'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => handleDeleteCoupon(cp.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 6. REVIEWS */}
        {tab === 'reviews' && (
          <div className="bg-white rounded-2xl border border-[#EADFCE] p-5 space-y-4">
            <h1 className="text-lg font-extrabold text-[#2D1B0E]">مدیریت نظرات مشتریان</h1>
            <div className="space-y-3">
              {reviews.map((r) => (
                <div key={r.id} className="p-4 rounded-xl bg-[#FAF7F2] border border-[#EDE5D6] flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1 max-w-xl">
                    <p className="text-xs font-bold text-[#8C5A2B]">
                      {r.productName} · توسط {r.authorName} ({r.createdAtFa})
                    </p>
                    <p className="text-sm text-[#2D1B0E]">{r.comment}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleReview(r.id, !r.isApproved)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                      r.isApproved ? 'bg-emerald-600 text-white' : 'bg-[#F4B41A] text-[#2D1B0E]'
                    }`}
                  >
                    {r.isApproved ? 'تایید شده (لغو انتشار)' : 'تایید و انتشار نظر'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 7. SALES REPORTS */}
        {tab === 'reports' && reports && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="text-lg font-extrabold text-[#2D1B0E]">گزارش‌های فروش</h1>
              <button
                type="button"
                onClick={handleExportExcelCsv}
                className="h-10 px-4 rounded-xl bg-[#3D2412] text-white font-bold text-xs inline-flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>خروجی اکسل (CSV)</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl border border-[#EADFCE] p-5">
                <p className="text-xs text-[#786452] font-bold">میانگین سبد خرید</p>
                <p className="text-xl font-extrabold text-[#2D1B0E] mt-1 tabular-nums">
                  {formatToman(reports.summary.avgOrderValue)}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-[#EADFCE] p-5">
                <p className="text-xs text-[#786452] font-bold">تعداد سفارشات</p>
                <p className="text-xl font-extrabold text-[#2D1B0E] mt-1 tabular-nums">
                  {formatNumberFa(reports.summary.totalOrders)}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-[#EADFCE] p-5">
                <p className="text-xs text-[#786452] font-bold">کل فروش</p>
                <p className="text-xl font-extrabold text-[#2D1B0E] mt-1 tabular-nums">
                  {formatToman(reports.summary.totalSales)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Daily Bar Chart */}
              <div className="lg:col-span-8 bg-white rounded-2xl border border-[#EADFCE] p-5 space-y-4">
                <h2 className="font-extrabold text-base text-[#2D1B0E]">نمودار فروش روزانه</h2>
                <div className="h-56 flex items-end gap-2 pt-4 border-b border-[#EDE5D6] pb-2">
                  {reports.dailyBars.map((b) => {
                    const heightPct = Math.round((b.amount / 125000000) * 100);
                    return (
                      <div key={b.day} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                        <div
                          className="w-full max-w-[26px] rounded-t-lg bg-[#F4B41A] transition-all"
                          style={{ height: `${heightPct}%` }}
                          title={formatToman(b.amount)}
                        />
                        <span className="text-[10px] text-[#786452] tabular-nums">{b.day}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Category Breakdown */}
              <div className="lg:col-span-4 bg-white rounded-2xl border border-[#EADFCE] p-5 space-y-4">
                <h2 className="font-extrabold text-base text-[#2D1B0E]">فروش بر اساس دسته‌بندی</h2>
                <div className="space-y-3 pt-2">
                  {reports.categoryShares.map((cs) => (
                    <div key={cs.label} className="space-y-1">
                      <div className="flex justify-between text-xs font-bold">
                        <span>{cs.label}</span>
                        <span className="tabular-nums">{toFaDigits(cs.percent)}٪</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#FAF7F2] overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${cs.percent}%`, backgroundColor: cs.color }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 8. CONTENT MANAGEMENT */}
        {tab === 'content' && cms && (
          <div className="bg-white rounded-2xl border border-[#EADFCE] p-5 space-y-5">
            <h1 className="text-lg font-extrabold text-[#2D1B0E]">مدیریت محتوای سایت</h1>
            <div className="flex border-b border-[#EDE5D6] gap-6 overflow-x-auto">
              {[
                { id: 'pages', label: 'صفحات' },
                { id: 'blog', label: 'بلاگ' },
                { id: 'faqs', label: 'سوالات متداول' },
                { id: 'messages', label: `پیام‌های تماس (${toFaDigits(cms.contactMessages.length)})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCmsTab(t.id as typeof cmsTab)}
                  className={`pb-3 text-sm font-bold border-b-2 whitespace-nowrap cursor-pointer ${
                    cmsTab === t.id ? 'border-[#F4B41A] text-[#2D1B0E]' : 'border-transparent text-[#786452]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {cmsTab === 'pages' && (
              <table className="w-full text-sm text-right">
                <thead>
                  <tr className="bg-[#FAF7F2] text-xs text-[#786452]">
                    <th className="py-3 px-4">عنوان صفحه</th>
                    <th className="py-3 px-4">آدرس (URL)</th>
                    <th className="py-3 px-4">وضعیت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE5D6]">
                  {cms.pages.map((pg) => (
                    <tr key={pg.id}>
                      <td className="py-3 px-4 font-bold">{pg.title}</td>
                      <td className="py-3 px-4 font-mono text-xs">{pg.slug}</td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">فعال</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {cmsTab === 'faqs' && (
              <div className="space-y-4">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await apiFetch('/api/admin/content/faq', { method: 'POST', body: JSON.stringify(newFaq) });
                    setNewFaq({ question: '', answer: '' });
                    loadAllAdminData();
                  }}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#FAF7F2] p-4 rounded-xl"
                >
                  <input
                    type="text"
                    required
                    placeholder="سوال جدید..."
                    value={newFaq.question}
                    onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })}
                    className="h-10 px-3 rounded-xl bg-white border border-[#EADFCE] text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="پاسخ..."
                    value={newFaq.answer}
                    onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })}
                    className="h-10 px-3 rounded-xl bg-white border border-[#EADFCE] text-sm"
                  />
                  <button type="submit" className="h-10 rounded-xl bg-[#F4B41A] text-[#2D1B0E] font-bold text-xs cursor-pointer">
                    افزودن سوال
                  </button>
                </form>

                {cms.faqs.map((f) => (
                  <div key={f.id} className="p-3.5 rounded-xl border border-[#EDE5D6] flex items-center justify-between gap-4">
                    <div>
                      <p className="font-bold text-sm">{f.question}</p>
                      <p className="text-xs text-[#786452] mt-0.5">{f.answer}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/admin/content/faq/${f.id}`, { method: 'DELETE' });
                        loadAllAdminData();
                      }}
                      className="text-rose-600 p-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {cmsTab === 'blog' && (
              <div className="space-y-4">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await apiFetch('/api/admin/content/blog', { method: 'POST', body: JSON.stringify(newBlog) });
                    setNewBlog({ title: '', excerpt: '', content: '' });
                    loadAllAdminData();
                  }}
                  className="space-y-3 bg-[#FAF7F2] p-4 rounded-xl"
                >
                  <input
                    type="text"
                    required
                    placeholder="عنوان مقاله"
                    value={newBlog.title}
                    onChange={(e) => setNewBlog({ ...newBlog, title: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#EADFCE] text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="خلاصه کوتاه"
                    value={newBlog.excerpt}
                    onChange={(e) => setNewBlog({ ...newBlog, excerpt: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#EADFCE] text-sm"
                  />
                  <textarea
                    rows={2}
                    required
                    placeholder="متن مقاله"
                    value={newBlog.content}
                    onChange={(e) => setNewBlog({ ...newBlog, content: e.target.value })}
                    className="w-full p-3 rounded-xl bg-white border border-[#EADFCE] text-sm"
                  />
                  <button type="submit" className="h-10 px-5 rounded-xl bg-[#F4B41A] text-[#2D1B0E] font-bold text-xs cursor-pointer">
                    انتشار مقاله
                  </button>
                </form>

                {cms.blogPosts.map((b) => (
                  <div key={b.id} className="p-4 rounded-xl border border-[#EDE5D6] flex justify-between items-center">
                    <div>
                      <p className="font-bold text-sm">{b.title}</p>
                      <p className="text-xs text-[#786452]">{b.publishedAtFa} · {b.excerpt}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {cmsTab === 'messages' && (
              <div className="space-y-3">
                {cms.contactMessages.map((m) => (
                  <div key={m.id} className="p-4 rounded-xl bg-[#FAF7F2] border border-[#EDE5D6] space-y-1">
                    <div className="flex justify-between text-xs font-bold">
                      <span>{m.fullName} ({m.emailOrMobile})</span>
                      <span className="text-[#786452] tabular-nums">{m.createdAtFa}</span>
                    </div>
                    <p className="text-sm text-[#2D1B0E]">{m.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 9. SETTINGS & AUDIT LOGS */}
        {tab === 'settings' && settings && (
          <div className="bg-white rounded-2xl border border-[#EADFCE] p-5 space-y-5">
            <h1 className="text-lg font-extrabold text-[#2D1B0E]">تنظیمات سایت</h1>
            <div className="flex border-b border-[#EDE5D6] gap-6 overflow-x-auto">
              {[
                { id: 'general', label: 'عمومی' },
                { id: 'theme', label: 'ظاهر و قالب' },
                { id: 'payment', label: 'پرداخت' },
                { id: 'shipping', label: 'ارسال' },
                { id: 'logs', label: 'لاگ فعالیت مدیران' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSettingsTab(t.id as typeof settingsTab)}
                  className={`pb-3 text-sm font-bold border-b-2 whitespace-nowrap cursor-pointer ${
                    settingsTab === t.id ? 'border-[#F4B41A] text-[#2D1B0E]' : 'border-transparent text-[#786452]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {settingsTab !== 'logs' ? (
              <form onSubmit={handleSaveSettings} className="space-y-4 max-w-xl">
                {settingsTab === 'general' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-[#5A4431] mb-1">نام فروشگاه</label>
                      <input
                        type="text"
                        value={settings.storeName}
                        onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
                        className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#5A4431] mb-1">توضیحات کوتاه</label>
                      <input
                        type="text"
                        value={settings.shortDescription}
                        onChange={(e) => setSettings({ ...settings, shortDescription: e.target.value })}
                        className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#5A4431] mb-1">تلفن پشتیبانی</label>
                      <input
                        type="text"
                        value={settings.phone}
                        onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                        className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm tabular-nums"
                      />
                    </div>
                  </>
                )}

                {settingsTab === 'theme' && (
                  <div>
                    <label className="block text-xs font-semibold text-[#5A4431] mb-1">رنگ اصلی سایت</label>
                    <input
                      type="color"
                      value={settings.primaryColor}
                      onChange={(e) => setSettings({ ...settings, primaryColor: e.target.value })}
                      className="h-10 w-20 rounded-lg border border-[#EADFCE]"
                    />
                  </div>
                )}

                {settingsTab === 'payment' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#5A4431] mb-1">آداپتور درگاه پرداخت</label>
                      <select
                        value={settings.paymentProvider}
                        onChange={(e) => setSettings({ ...settings, paymentProvider: e.target.value })}
                        className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
                      >
                        <option value="sandbox">شبیه‌ساز آزمایشی (Sandbox)</option>
                        <option value="zarinpal">زرین‌پال (نیازمند Merchant ID در env)</option>
                        <option value="idpay">آیدی‌پی (نیازمند API Key در env)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#5A4431] mb-1">سرویس پیامک</label>
                      <select
                        value={settings.smsProvider}
                        onChange={(e) => setSettings({ ...settings, smsProvider: e.target.value })}
                        className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
                      >
                        <option value="sandbox">حالت آزمایشی (Sandbox)</option>
                        <option value="kavenegar">کاوه‌نگار (تنظیم از env)</option>
                        <option value="sms_ir">SMS.ir (تنظیم از env)</option>
                      </select>
                    </div>
                  </div>
                )}

                {settingsTab === 'shipping' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#5A4431] mb-1">سقف ارسال رایگان (تومان)</label>
                      <input
                        type="number"
                        value={settings.freeShippingThreshold}
                        onChange={(e) => setSettings({ ...settings, freeShippingThreshold: Number(e.target.value) })}
                        className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#5A4431] mb-1">تعرفه پایه ارسال (تومان)</label>
                      <input
                        type="number"
                        value={settings.baseShippingCost}
                        onChange={(e) => setSettings({ ...settings, baseShippingCost: Number(e.target.value) })}
                        className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm tabular-nums"
                      />
                    </div>
                  </div>
                )}

                {settingsSavedMsg && <p className="text-xs font-bold text-emerald-700">{settingsSavedMsg}</p>}
                <button
                  type="submit"
                  className="h-11 px-7 rounded-xl bg-[#F4B41A] hover:bg-[#E09F0A] text-[#2D1B0E] font-extrabold text-sm cursor-pointer"
                >
                  ذخیره تنظیمات
                </button>
              </form>
            ) : (
              <div className="space-y-2.5">
                {auditLogs.map((log) => (
                  <div key={log.id} className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EDE5D6] flex flex-wrap justify-between text-xs gap-2">
                    <div>
                      <strong className="text-[#2D1B0E]">{log.adminName}</strong> — {log.action} ({log.entityType}: {log.entityId})
                      <span className="text-[#786452] mr-2">{log.details}</span>
                    </div>
                    <span className="text-[#786452] tabular-nums">{log.createdAtFa}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* ADD PRODUCT MODAL */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#EADFCE] max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#EDE5D6] pb-3">
              <h3 className="font-extrabold text-lg text-[#2D1B0E]">افزودن محصول جدید</h3>
              <button type="button" onClick={() => setProductModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateProduct} className="space-y-3">
              <input
                type="text"
                required
                placeholder="نام محصول (مثلاً عسل گون)"
                value={newProd.name}
                onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newProd.categoryId}
                  onChange={(e) => setNewProd({ ...newProd, categoryId: e.target.value })}
                  className="h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  placeholder="نوع عسل"
                  value={newProd.honeyType}
                  onChange={(e) => setNewProd({ ...newProd, honeyType: e.target.value })}
                  className="h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <input
                  type="number"
                  required
                  placeholder="قیمت (تومان)"
                  value={newProd.price}
                  onChange={(e) => setNewProd({ ...newProd, price: Number(e.target.value) })}
                  className="h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm tabular-nums"
                />
                <input
                  type="number"
                  placeholder="قیمت تخفیف"
                  value={newProd.discountPrice}
                  onChange={(e) => setNewProd({ ...newProd, discountPrice: e.target.value })}
                  className="h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm tabular-nums"
                />
                <input
                  type="number"
                  required
                  placeholder="موجودی"
                  value={newProd.stockQty}
                  onChange={(e) => setNewProd({ ...newProd, stockQty: Number(e.target.value) })}
                  className="h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm tabular-nums"
                />
              </div>
              <input
                type="text"
                required
                placeholder="توضیح کوتاه"
                value={newProd.shortDescription}
                onChange={(e) => setNewProd({ ...newProd, shortDescription: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
              />
              <textarea
                rows={3}
                required
                placeholder="توضیحات کامل محصول"
                value={newProd.description}
                onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
                className="w-full p-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
              />
              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#F4B41A] text-[#2D1B0E] font-extrabold text-sm cursor-pointer"
              >
                ثبت محصول
              </button>
            </form>
          </div>
        </div>
      )}

      {/* EDIT ORDER / PRINT INVOICE MODAL */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#EADFCE] max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EDE5D6] pb-3">
              <h3 className="font-extrabold text-lg text-[#2D1B0E] tabular-nums">مدیریت سفارش {editingOrder.orderNumber}</h3>
              <button type="button" onClick={() => setEditingOrder(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-xs bg-[#FAF7F2] p-3.5 rounded-xl space-y-1">
              <p><strong>مشتری:</strong> {editingOrder.customerName} ({editingOrder.customerMobile})</p>
              <p><strong>آدرس:</strong> {editingOrder.shippingAddress.province}، {editingOrder.shippingAddress.city}، {editingOrder.shippingAddress.addressLine}</p>
              <p><strong>مبلغ کل:</strong> {formatToman(editingOrder.totalAmount)}</p>
            </div>
            <form onSubmit={handleUpdateOrder} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">وضعیت سفارش</label>
                <select
                  value={orderStatusDraft}
                  onChange={(e) => setOrderStatusDraft(e.target.value as OrderStatus)}
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
                >
                  <option value="PENDING_PAYMENT">در انتظار پرداخت</option>
                  <option value="PROCESSING">در حال پردازش</option>
                  <option value="SHIPPED">ارسال شده</option>
                  <option value="DELIVERED">تحویل شده</option>
                  <option value="CANCELLED">لغو شده</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">کد رهگیری پستی</label>
                <input
                  type="text"
                  value={trackingDraft}
                  onChange={(e) => setTrackingDraft(e.target.value)}
                  placeholder="مثلاً 209481004512"
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm tabular-nums"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="h-10 px-4 rounded-xl border border-[#EADFCE] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>چاپ فاکتور</span>
                </button>
                <button
                  type="submit"
                  className="flex-1 h-10 rounded-xl bg-[#F4B41A] text-[#2D1B0E] font-extrabold text-sm cursor-pointer"
                >
                  به‌روزرسانی سفارش
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD COUPON MODAL */}
      {couponModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#EADFCE] max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EDE5D6] pb-3">
              <h3 className="font-extrabold text-lg text-[#2D1B0E]">ایجاد کد تخفیف جدید</h3>
              <button type="button" onClick={() => setCouponModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateCoupon} className="space-y-3">
              <input
                type="text"
                required
                placeholder="کد تخفیف (مثلاً SPRING20)"
                value={newCoupon.code}
                onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm uppercase"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newCoupon.type}
                  onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value as 'PERCENT' | 'FIXED' })}
                  className="h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
                >
                  <option value="PERCENT">درصدی</option>
                  <option value="FIXED">مبلغ ثابت (تومان)</option>
                </select>
                <input
                  type="number"
                  required
                  value={newCoupon.value}
                  onChange={(e) => setNewCoupon({ ...newCoupon, value: Number(e.target.value) })}
                  className="h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm tabular-nums"
                />
              </div>
              <input
                type="number"
                placeholder="حداقل مبلغ خرید (تومان)"
                value={newCoupon.minOrderAmount}
                onChange={(e) => setNewCoupon({ ...newCoupon, minOrderAmount: Number(e.target.value) })}
                className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm tabular-nums"
              />
              <button type="submit" className="w-full h-10 rounded-xl bg-[#F4B41A] text-[#2D1B0E] font-extrabold text-sm cursor-pointer">
                ثبت کد تخفیف
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
