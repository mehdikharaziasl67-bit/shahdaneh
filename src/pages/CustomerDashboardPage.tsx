import React, { useEffect, useState } from 'react';
import {
  Eye,
  Heart,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  Plus,
  Printer,
  ShoppingBag,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { Address, Order, Product, User } from '../shared/types';
import {
  apiFetch,
  formatNumberFa,
  formatToman,
  getOrderStatusInfo,
  getPaymentStatusInfo,
  toFaDigits,
} from '../utils/format';
import { HoneyJarIllustration } from '../components/HoneyArtwork';

interface CustomerDashboardPageProps {
  user: User;
  products: Product[];
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onQuickAdd: (product: Product, variantId: string) => void;
  onOpenProduct: (slug: string) => void;
  onUserUpdated: (user: User) => void;
  onLogout: () => void;
}

export const CustomerDashboardPage: React.FC<CustomerDashboardPageProps> = ({
  user,
  products,
  wishlistIds,
  onToggleWishlist,
  onQuickAdd,
  onOpenProduct,
  onUserUpdated,
  onLogout,
}) => {
  const [tab, setTab] = useState<'overview' | 'orders' | 'profile' | 'addresses' | 'wishlist'>('overview');
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Profile form
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email || '');
  const [mobile, setMobile] = useState(user.mobile);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  // Address form
  const [showAddAddr, setShowAddAddr] = useState(false);
  const [addrForm, setAddrForm] = useState({
    title: 'منزل',
    recipientName: user.fullName,
    recipientMobile: user.mobile,
    province: 'تهران',
    city: 'تهران',
    postalCode: '',
    addressLine: '',
  });
  const [addrError, setAddrError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ orders: Order[] }>('/api/orders')
      .then((res) => setOrders(res.orders))
      .catch(() => {});
    apiFetch<{ addresses: Address[] }>('/api/addresses')
      .then((res) => setAddresses(res.addresses))
      .catch(() => {});
  }, []);

  const totalSpent = orders
    .filter((o) => o.paymentStatus === 'PAID')
    .reduce((sum, o) => sum + o.totalAmount, 0);

  const wishlistedProducts = products.filter((p) => wishlistIds.includes(p.id));

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    try {
      const res = await apiFetch<{ user: User }>('/api/customer/profile', {
        method: 'PUT',
        body: JSON.stringify({ fullName, email, mobile }),
      });
      onUserUpdated(res.user);
      setProfileMsg('اطلاعات حساب با موفقیت ذخیره شد.');
    } catch (err) {
      setProfileMsg((err as Error).message);
    }
  };

  const handleCreateAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddrError(null);
    try {
      const res = await apiFetch<{ address: Address }>('/api/addresses', {
        method: 'POST',
        body: JSON.stringify({ ...addrForm, isDefault: addresses.length === 0 }),
      });
      setAddresses((prev) => [...prev, res.address]);
      setShowAddAddr(false);
      setAddrForm({ ...addrForm, postalCode: '', addressLine: '' });
    } catch (err) {
      setAddrError((err as Error).message);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    await apiFetch(`/api/addresses/${id}`, { method: 'DELETE' }).catch(() => {});
    setAddresses((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Customer Sidebar */}
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-[#EADFCE] p-4 space-y-4">
          <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EDE5D6] flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-[#F4B41A] text-[#2D1B0E] font-extrabold flex items-center justify-center shrink-0">
              {user.fullName.slice(0, 1)}
            </div>
            <div className="min-w-0">
              <p className="font-bold text-sm text-[#2D1B0E] truncate">{user.fullName}</p>
              <p className="text-xs text-[#786452] tabular-nums">{user.mobile}</p>
            </div>
          </div>

          <nav className="space-y-1">
            {[
              { id: 'overview', label: 'داشبورد', icon: LayoutDashboard },
              { id: 'orders', label: 'سفارش‌های من', icon: Package },
              { id: 'profile', label: 'اطلاعات حساب', icon: UserIcon },
              { id: 'addresses', label: 'آدرس‌ها', icon: MapPin },
              { id: 'wishlist', label: 'علاقه‌مندی‌ها', icon: Heart },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#F4B41A] text-[#2D1B0E] font-bold'
                    : 'text-[#5A4431] hover:bg-[#FAF7F2]'
                }`}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            ))}

            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer mt-2"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>خروج از حساب</span>
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <div className="lg:col-span-9 space-y-6">
          {tab === 'overview' && (
            <div className="space-y-6">
              <h1 className="text-xl font-extrabold text-[#2D1B0E]">داشبورد مشتری</h1>

              {/* 3 Summary Cards matching 06_customer_dashboard */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl border border-[#EADFCE] p-5 text-center space-y-2">
                  <p className="text-xs font-semibold text-[#786452]">سفارش‌های من</p>
                  <div className="w-12 h-12 rounded-full bg-[#FAF7F2] border border-[#EDE5D6] mx-auto flex items-center justify-center text-lg font-extrabold text-[#2D1B0E] tabular-nums">
                    {formatNumberFa(orders.length)}
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-[#EADFCE] p-5 text-center space-y-2">
                  <p className="text-xs font-semibold text-[#786452]">علاقه‌مندی‌ها</p>
                  <div className="w-12 h-12 rounded-full bg-[#FAF7F2] border border-[#EDE5D6] mx-auto flex items-center justify-center text-lg font-extrabold text-[#2D1B0E] tabular-nums">
                    {formatNumberFa(wishlistIds.length)}
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-[#EADFCE] p-5 text-center space-y-2">
                  <p className="text-xs font-semibold text-[#786452]">مجموع خریدها</p>
                  <p className="text-xl font-extrabold text-[#2D1B0E] tabular-nums pt-1">
                    {formatToman(totalSpent)}
                  </p>
                </div>
              </div>

              {/* Recent Orders */}
              <div className="bg-white rounded-2xl border border-[#EADFCE] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-extrabold text-[#2D1B0E]">آخرین سفارش‌ها</h2>
                  <button
                    type="button"
                    onClick={() => setTab('orders')}
                    className="text-xs font-bold text-[#8C5A2B] hover:text-[#2D1B0E] cursor-pointer"
                  >
                    مشاهده همه
                  </button>
                </div>
                {orders.length === 0 ? (
                  <p className="text-sm text-[#786452]">هنوز سفارشی ثبت نکرده‌اید.</p>
                ) : (
                  <div className="space-y-3">
                    {orders.slice(0, 3).map((ord) => {
                      const st = getOrderStatusInfo(ord.status);
                      return (
                        <div
                          key={ord.id}
                          className="p-4 rounded-xl bg-[#FAF7F2] border border-[#EDE5D6] flex flex-wrap items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-lg bg-white p-1 border border-[#EDE5D6]">
                              <HoneyJarIllustration artwork={ord.items[0]?.artwork || 'forest'} size="sm" />
                            </div>
                            <div>
                              <p className="font-bold text-sm text-[#2D1B0E] tabular-nums">
                                شماره سفارش {ord.orderNumber}
                              </p>
                              <p className="text-xs text-[#786452] tabular-nums">
                                {ord.createdAtFa} · {formatToman(ord.totalAmount)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${st.className}`}>{st.label}</span>
                            <button
                              type="button"
                              onClick={() => setSelectedOrder(ord)}
                              className="h-9 px-3.5 rounded-lg bg-white border border-[#EADFCE] text-xs font-bold text-[#2D1B0E] hover:bg-[#FAF2E1] cursor-pointer"
                            >
                              جزئیات
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'orders' && (
            <div className="bg-white rounded-2xl border border-[#EADFCE] p-5 space-y-4">
              <h1 className="text-lg font-extrabold text-[#2D1B0E]">سفارش‌های من</h1>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-right">
                  <thead>
                    <tr className="bg-[#FAF7F2] text-[#786452] text-xs border-b border-[#EDE5D6]">
                      <th className="py-3 px-4 font-bold">شماره سفارش</th>
                      <th className="py-3 px-4 font-bold">تاریخ سفارش</th>
                      <th className="py-3 px-4 font-bold">وضعیت</th>
                      <th className="py-3 px-4 font-bold">مبلغ کل</th>
                      <th className="py-3 px-4 font-bold">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDE5D6]">
                    {orders.map((ord) => {
                      const st = getOrderStatusInfo(ord.status);
                      return (
                        <tr key={ord.id} className="hover:bg-[#FAF7F2]/60">
                          <td className="py-3.5 px-4 font-bold tabular-nums">{ord.orderNumber}</td>
                          <td className="py-3.5 px-4 text-[#5A4431] tabular-nums">{ord.createdAtFa}</td>
                          <td className="py-3.5 px-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${st.className}`}>{st.label}</span>
                          </td>
                          <td className="py-3.5 px-4 font-bold tabular-nums">{formatToman(ord.totalAmount)}</td>
                          <td className="py-3.5 px-4">
                            <button
                              type="button"
                              onClick={() => setSelectedOrder(ord)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FAF2E1] hover:bg-[#F4B41A] text-[#2D1B0E] font-bold text-xs cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>مشاهده</span>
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

          {tab === 'profile' && (
            <div className="bg-white rounded-2xl border border-[#EADFCE] p-6 space-y-5 max-w-xl">
              <h1 className="text-lg font-extrabold text-[#2D1B0E]">ویرایش اطلاعات حساب</h1>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#5A4431] mb-1">نام و نام خانوادگی</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full h-11 px-4 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5A4431] mb-1">شماره موبایل</label>
                  <input
                    type="tel"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    className="w-full h-11 px-4 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5A4431] mb-1">ایمیل</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-11 px-4 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
                  />
                </div>
                {profileMsg && <p className="text-xs font-bold text-emerald-700">{profileMsg}</p>}
                <button
                  type="submit"
                  className="h-11 px-7 rounded-xl bg-[#F4B41A] hover:bg-[#E09F0A] text-[#2D1B0E] font-bold text-sm cursor-pointer"
                >
                  ذخیره تغییرات
                </button>
              </form>
            </div>
          )}

          {tab === 'addresses' && (
            <div className="bg-white rounded-2xl border border-[#EADFCE] p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h1 className="text-lg font-extrabold text-[#2D1B0E]">آدرس‌های تحویل من</h1>
                <button
                  type="button"
                  onClick={() => setShowAddAddr(!showAddAddr)}
                  className="h-10 px-4 rounded-xl bg-[#F4B41A] text-[#2D1B0E] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>افزودن آدرس</span>
                </button>
              </div>

              {showAddAddr && (
                <form onSubmit={handleCreateAddress} className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EDE5D6] grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="عنوان (مثلاً منزل)"
                    value={addrForm.title}
                    onChange={(e) => setAddrForm({ ...addrForm, title: e.target.value })}
                    className="h-10 px-3 rounded-xl bg-white border border-[#EADFCE] text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="نام گیرنده"
                    value={addrForm.recipientName}
                    onChange={(e) => setAddrForm({ ...addrForm, recipientName: e.target.value })}
                    className="h-10 px-3 rounded-xl bg-white border border-[#EADFCE] text-sm"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="موبایل گیرنده (0912...)"
                    value={addrForm.recipientMobile}
                    onChange={(e) => setAddrForm({ ...addrForm, recipientMobile: e.target.value })}
                    className="h-10 px-3 rounded-xl bg-white border border-[#EADFCE] text-sm tabular-nums"
                  />
                  <input
                    type="text"
                    required
                    placeholder="کد پستی ۱۰ رقمی"
                    value={addrForm.postalCode}
                    onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })}
                    className="h-10 px-3 rounded-xl bg-white border border-[#EADFCE] text-sm tabular-nums"
                  />
                  <input
                    type="text"
                    required
                    placeholder="استان"
                    value={addrForm.province}
                    onChange={(e) => setAddrForm({ ...addrForm, province: e.target.value })}
                    className="h-10 px-3 rounded-xl bg-white border border-[#EADFCE] text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="شهر"
                    value={addrForm.city}
                    onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                    className="h-10 px-3 rounded-xl bg-white border border-[#EADFCE] text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="نشانی کامل"
                    value={addrForm.addressLine}
                    onChange={(e) => setAddrForm({ ...addrForm, addressLine: e.target.value })}
                    className="sm:col-span-2 h-10 px-3 rounded-xl bg-white border border-[#EADFCE] text-sm"
                  />
                  {addrError && <p className="sm:col-span-2 text-xs text-rose-600">{addrError}</p>}
                  <button
                    type="submit"
                    className="sm:col-span-2 h-10 rounded-xl bg-[#3D2412] text-white font-bold text-xs cursor-pointer"
                  >
                    ثبت آدرس جدید
                  </button>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {addresses.map((addr) => (
                  <div key={addr.id} className="p-4 rounded-2xl border border-[#EDE5D6] bg-[#FAF7F2] space-y-1.5 relative">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-[#2D1B0E]">{addr.title}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(addr.id)}
                        className="text-[#9A8571] hover:text-rose-600 cursor-pointer"
                        aria-label="حذف آدرس"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#4A3525]">
                      {addr.province}، {addr.city} — {addr.addressLine}
                    </p>
                    <p className="text-xs text-[#786452] tabular-nums">
                      کد پستی: {addr.postalCode} · گیرنده: {addr.recipientName} ({addr.recipientMobile})
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'wishlist' && (
            <div className="bg-white rounded-2xl border border-[#EADFCE] p-6 space-y-4">
              <h1 className="text-lg font-extrabold text-[#2D1B0E]">علاقه‌مندی‌های من</h1>
              {wishlistedProducts.length === 0 ? (
                <p className="text-sm text-[#786452]">لیست علاقه‌مندی‌های شما خالی است.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {wishlistedProducts.map((p) => {
                    const v = p.variants[0];
                    return (
                      <div key={p.id} className="border border-[#EDE5D6] rounded-2xl p-3 space-y-2.5">
                        <div className="aspect-[4/3] bg-[#FAF6EE] rounded-xl p-2 cursor-pointer" onClick={() => onOpenProduct(p.slug)}>
                          <HoneyJarIllustration artwork={p.artwork} />
                        </div>
                        <p className="font-bold text-sm text-[#2D1B0E]">{p.name}</p>
                        <p className="text-xs font-bold text-[#8C5A2B] tabular-nums">{formatToman(v.discountPrice || v.price)}</p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => onQuickAdd(p, v.id)}
                            className="flex-1 h-9 rounded-lg bg-[#F4B41A] text-[#2D1B0E] font-bold text-xs inline-flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>افزودن</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleWishlist(p.id)}
                            className="h-9 px-3 rounded-lg border border-[#EADFCE] text-xs text-rose-600 cursor-pointer"
                          >
                            حذف
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Order Detail & Invoice Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#EADFCE] max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#EDE5D6] pb-3">
              <h3 className="font-extrabold text-lg text-[#2D1B0E] tabular-nums">فاکتور سفارش {selectedOrder.orderNumber}</h3>
              <button type="button" onClick={() => setSelectedOrder(null)} className="p-1.5 rounded-lg hover:bg-[#FAF7F2]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs bg-[#FAF7F2] p-3.5 rounded-xl">
              <div>
                <span className="text-[#786452]">وضعیت سفارش:</span>{' '}
                <strong className="text-[#2D1B0E]">{getOrderStatusInfo(selectedOrder.status).label}</strong>
              </div>
              <div>
                <span className="text-[#786452]">وضعیت پرداخت:</span>{' '}
                <strong className="text-[#2D1B0E]">{getPaymentStatusInfo(selectedOrder.paymentStatus).label}</strong>
              </div>
              <div>
                <span className="text-[#786452]">تاریخ:</span>{' '}
                <strong className="tabular-nums">{selectedOrder.createdAtFa}</strong>
              </div>
              <div>
                <span className="text-[#786452]">کد رهگیری:</span>{' '}
                <strong className="tabular-nums">{selectedOrder.trackingCode || 'در انتظار ثبت'}</strong>
              </div>
            </div>
            <div className="text-xs text-[#4A3525] space-y-1">
              <p className="font-bold text-[#2D1B0E]">آدرس تحویل:</p>
              <p>
                {selectedOrder.shippingAddress.recipientName} — {selectedOrder.shippingAddress.province}،{' '}
                {selectedOrder.shippingAddress.city}، {selectedOrder.shippingAddress.addressLine}
              </p>
            </div>
            <div className="border-t border-[#EDE5D6] pt-3 space-y-2 text-sm">
              {selectedOrder.items.map((it) => (
                <div key={it.id} className="flex justify-between tabular-nums">
                  <span>
                    {it.productName} ({it.variantLabel}) × {toFaDigits(it.quantity)}
                  </span>
                  <span className="font-bold">{formatToman(it.lineTotal)}</span>
                </div>
              ))}
              <div className="border-t border-[#EDE5D6] pt-2 flex justify-between font-extrabold text-[#2D1B0E] tabular-nums">
                <span>جمع کل پرداختی:</span>
                <span>{formatToman(selectedOrder.totalAmount)}</span>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="h-10 px-4 rounded-xl bg-[#3D2412] text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>چاپ فاکتور</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
