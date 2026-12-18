import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  MapPin,
  Minus,
  Plus,
  Printer,
  ShieldCheck,
  Tag,
  Trash2,
  Truck,
} from 'lucide-react';
import type { Address, CartItem, Order, Product, SiteSettings, User } from '../shared/types';
import { apiFetch, formatToman, toFaDigits } from '../utils/format';
import type { AppRoute } from '../components/Header';
import { HoneyJarIllustration } from '../components/HoneyArtwork';

interface CartPageProps {
  cart: CartItem[];
  products: Product[];
  settings: SiteSettings;
  appliedCoupon: { code: string; discountAmount: number } | null;
  onUpdateQty: (productId: string, variantId: string, qty: number) => void;
  onRemoveItem: (productId: string, variantId: string) => void;
  onApplyCoupon: (coupon: { code: string; discountAmount: number } | null) => void;
  onNavigate: (route: AppRoute) => void;
}

export const CartPage: React.FC<CartPageProps> = ({
  cart,
  products,
  settings,
  appliedCoupon,
  onUpdateQty,
  onRemoveItem,
  onApplyCoupon,
  onNavigate,
}) => {
  const [couponInput, setCouponInput] = useState(appliedCoupon?.code || '');
  const [couponError, setCouponError] = useState<string | null>(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const detailedItems = cart
    .map((c) => {
      const product = products.find((p) => p.id === c.productId);
      const variant = product?.variants.find((v) => v.id === c.variantId);
      if (!product || !variant) return null;
      const unitPrice = variant.discountPrice || variant.price;
      return { ...c, product, variant, unitPrice, lineTotal: unitPrice * c.quantity };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const subtotal = detailedItems.reduce((s, i) => s + i.lineTotal, 0);
  const discount = appliedCoupon ? Math.min(appliedCoupon.discountAmount, subtotal) : 0;
  const afterDiscount = Math.max(0, subtotal - discount);
  const shippingCost =
    afterDiscount === 0 || afterDiscount >= settings.freeShippingThreshold ? 0 : settings.baseShippingCost;
  const payable = afterDiscount + shippingCost;
  const remainingForFree = Math.max(0, settings.freeShippingThreshold - afterDiscount);

  const handleCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError(null);
    setCheckingCoupon(true);
    try {
      const res = await apiFetch<{ coupon: { code: string }; discountAmount: number }>('/api/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: couponInput, subtotal }),
      });
      onApplyCoupon({ code: res.coupon.code, discountAmount: res.discountAmount });
    } catch (err) {
      setCouponError((err as Error).message);
      onApplyCoupon(null);
    } finally {
      setCheckingCoupon(false);
    }
  };

  if (detailedItems.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="bg-white rounded-3xl border border-[#EADFCE] p-10 space-y-4">
          <h1 className="text-2xl font-extrabold text-[#2D1B0E]">سبد خرید شما خالی است</h1>
          <p className="text-sm text-[#786452]">برای تجربه طعم اصیل عسل طبیعی، محصولات فروشگاه شهدانه را مشاهده کنید.</p>
          <button
            type="button"
            onClick={() => onNavigate('products')}
            className="h-11 px-7 rounded-xl bg-[#F4B41A] hover:bg-[#E09F0A] text-[#2D1B0E] font-bold text-sm cursor-pointer"
          >
            مشاهده محصولات
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-[#2D1B0E]">
          سبد خرید ({toFaDigits(detailedItems.reduce((s, i) => s + i.quantity, 0))} کالا)
        </h1>
        <button
          type="button"
          onClick={() => onNavigate('products')}
          className="text-sm font-bold text-[#8C5A2B] hover:text-[#2D1B0E] cursor-pointer"
        >
          ادامه خرید
        </button>
      </div>

      {/* Free Shipping Progress */}
      <div className="bg-white rounded-2xl border border-[#EADFCE] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
        <div className="flex items-center gap-2 text-[#3D2412] font-medium">
          <Truck className="w-5 h-5 text-emerald-600 shrink-0" />
          {remainingForFree === 0 ? (
            <span className="text-emerald-700 font-bold">تبریک! سفارش شما شامل ارسال رایگان است.</span>
          ) : (
            <span>
              فقط <strong className="tabular-nums">{formatToman(remainingForFree)}</strong> تا ارسال رایگان فاصله دارید!
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Cart Items */}
        <div className="lg:col-span-8 space-y-3">
          {detailedItems.map((item) => (
            <div
              key={`${item.productId}-${item.variantId}`}
              className="bg-white rounded-2xl border border-[#EADFCE] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-xl bg-[#FAF6EE] p-1 shrink-0">
                  <HoneyJarIllustration artwork={item.product.artwork} size="sm" />
                </div>
                <div>
                  <h2 className="font-bold text-base text-[#2D1B0E]">{item.product.name}</h2>
                  <p className="text-xs text-[#786452] mt-0.5">{item.variant.label}</p>
                  <p className="text-sm font-bold text-[#8C5A2B] mt-1 tabular-nums">
                    {formatToman(item.unitPrice)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4">
                <div className="flex items-center border border-[#EADFCE] rounded-xl h-10 bg-[#FAF7F2]">
                  <button
                    type="button"
                    onClick={() => onUpdateQty(item.productId, item.variantId, item.quantity - 1)}
                    className="w-9 h-full flex items-center justify-center text-[#5A4431] cursor-pointer"
                    aria-label="کاهش"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-8 text-center font-bold text-sm tabular-nums">{toFaDigits(item.quantity)}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateQty(item.productId, item.variantId, Math.min(item.variant.stockQty, item.quantity + 1))
                    }
                    className="w-9 h-full flex items-center justify-center text-[#5A4431] cursor-pointer"
                    aria-label="افزایش"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <span className="font-extrabold text-sm sm:text-base text-[#2D1B0E] tabular-nums min-w-[110px] text-left">
                  {formatToman(item.lineTotal)}
                </span>

                <button
                  type="button"
                  onClick={() => onRemoveItem(item.productId, item.variantId)}
                  className="p-2 text-[#9A8571] hover:text-rose-600 transition-colors cursor-pointer"
                  aria-label="حذف کالا"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary Card */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#EADFCE] p-5 space-y-5 sticky top-24">
          <h2 className="font-extrabold text-lg text-[#2D1B0E]">خلاصه سبد خرید</h2>

          {/* Coupon Form */}
          <form onSubmit={handleCoupon} className="space-y-2">
            <label className="text-xs font-semibold text-[#5A4431] flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-[#B45309]" />
              <span>کد تخفیف (نمونه آزمایشی: OFF20 یا WELCOME100)</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="کد تخفیف..."
                className="flex-1 h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm uppercase"
              />
              <button
                type="submit"
                disabled={checkingCoupon}
                className="h-10 px-4 rounded-xl bg-[#3D2412] text-white font-bold text-xs cursor-pointer whitespace-nowrap"
              >
                اعمال
              </button>
            </div>
            {couponError && <p className="text-xs text-rose-600">{couponError}</p>}
            {appliedCoupon && (
              <p className="text-xs font-semibold text-emerald-700">
                کد {appliedCoupon.code} اعمال شد ({formatToman(discount)} تخفیف)
              </p>
            )}
          </form>

          <div className="border-t border-[#EDE5D6] pt-4 space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-[#786452]">جمع کل خرید</span>
              <span className="font-bold text-[#2D1B0E] tabular-nums">{formatToman(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>تخفیف</span>
                <span className="font-bold tabular-nums">-{formatToman(discount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#786452]">هزینه ارسال</span>
              <span className={`font-bold tabular-nums ${shippingCost === 0 ? 'text-emerald-700' : 'text-[#2D1B0E]'}`}>
                {shippingCost === 0 ? 'رایگان' : formatToman(shippingCost)}
              </span>
            </div>
            <div className="border-t border-[#EDE5D6] pt-3 flex justify-between text-base font-extrabold text-[#2D1B0E]">
              <span>مبلغ قابل پرداخت</span>
              <span className="tabular-nums">{formatToman(payable)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('checkout')}
            className="w-full h-12 rounded-xl bg-[#F4B41A] hover:bg-[#E09F0A] text-[#2D1B0E] font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>ثبت سفارش و ادامه خرید</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ==================== CHECKOUT PAGE ==================== */
interface CheckoutPageProps {
  cart: CartItem[];
  products: Product[];
  user: User | null;
  appliedCoupon: { code: string; discountAmount: number } | null;
  onOrderSuccess: (order: Order) => void;
  onOrderFailed: (order: Order) => void;
  onNavigate: (route: AppRoute) => void;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({
  cart,
  products,
  user,
  appliedCoupon,
  onOrderSuccess,
  onOrderFailed,
  onNavigate,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [addressForm, setAddressForm] = useState({
    title: 'منزل',
    recipientName: user?.fullName || '',
    recipientMobile: user?.mobile || '',
    province: 'تهران',
    city: 'تهران',
    postalCode: '1345678912',
    addressLine: 'خیابان آزادی، پلاک ۱۳۴',
  });
  const [shippingMethod, setShippingMethod] = useState<'pishtaz' | 'tehran_express' | 'tipax'>('pishtaz');
  const [shippingRates, setShippingRates] = useState<
    { id: 'pishtaz' | 'tehran_express' | 'tipax'; label: string; eta: string; cost: number }[]
  >([]);
  const [paymentMethod, setPaymentMethod] = useState<'online_gateway' | 'cod'>('online_gateway');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Sandbox Gateway Simulator State
  const [gatewayModal, setGatewayModal] = useState<{ order: Order; authority: string; isSandbox: boolean } | null>(null);

  const detailedItems = cart
    .map((c) => {
      const product = products.find((p) => p.id === c.productId);
      const variant = product?.variants.find((v) => v.id === c.variantId);
      if (!product || !variant) return null;
      const unitPrice = variant.discountPrice || variant.price;
      return { ...c, product, variant, unitPrice, lineTotal: unitPrice * c.quantity };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const subtotal = detailedItems.reduce((s, i) => s + i.lineTotal, 0);
  const discount = appliedCoupon ? Math.min(appliedCoupon.discountAmount, subtotal) : 0;

  useEffect(() => {
    if (user) {
      apiFetch<{ addresses: Address[] }>('/api/addresses')
        .then((res) => {
          setSavedAddresses(res.addresses);
          const def = res.addresses.find((a) => a.isDefault) || res.addresses[0];
          if (def) {
            setAddressForm({
              title: def.title,
              recipientName: def.recipientName,
              recipientMobile: def.recipientMobile,
              province: def.province,
              city: def.city,
              postalCode: def.postalCode,
              addressLine: def.addressLine,
            });
          }
        })
        .catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    apiFetch<{ rates: typeof shippingRates }>('/api/shipping/rates', {
      method: 'POST',
      body: JSON.stringify({ subtotal: Math.max(0, subtotal - discount), city: addressForm.city }),
    })
      .then((res) => setShippingRates(res.rates))
      .catch(() => {});
  }, [subtotal, discount, addressForm.city]);

  const activeShipping = shippingRates.find((r) => r.id === shippingMethod) || { cost: 0, label: 'پست پیشتاز' };
  const totalPayable = Math.max(0, subtotal - discount + activeShipping.cost);

  const handlePlaceOrder = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const orderRes = await apiFetch<{ order: Order }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: cart,
          shippingMethod,
          paymentMethod,
          couponCode: appliedCoupon?.code || null,
          shippingAddress: addressForm,
        }),
      });

      if (paymentMethod === 'cod') {
        onOrderSuccess(orderRes.order);
        return;
      }

      const initRes = await apiFetch<{
        payment: { authority: string; isSandbox: boolean };
        order: Order;
      }>('/api/payments/initiate', {
        method: 'POST',
        body: JSON.stringify({ orderId: orderRes.order.id }),
      });

      setGatewayModal({
        order: initRes.order,
        authority: initRes.payment.authority,
        isSandbox: initRes.payment.isSandbox,
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifySandbox = async (outcome: 'success' | 'failed') => {
    if (!gatewayModal) return;
    setSubmitting(true);
    try {
      const res = await apiFetch<{ verified: boolean; order: Order }>('/api/payments/verify', {
        method: 'POST',
        body: JSON.stringify({
          orderId: gatewayModal.order.id,
          authority: gatewayModal.authority,
          outcome,
        }),
      });
      setGatewayModal(null);
      if (res.verified) {
        onOrderSuccess(res.order);
      } else {
        onOrderFailed(res.order);
      }
    } catch (err) {
      setError((err as Error).message);
      setGatewayModal(null);
    } finally {
      setSubmitting(false);
    }
  };

  if (detailedItems.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <button
          type="button"
          onClick={() => onNavigate('products')}
          className="h-11 px-6 rounded-xl bg-[#F4B41A] text-[#2D1B0E] font-bold text-sm"
        >
          بازگشت به فروشگاه
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      {/* 3-Step Stepper */}
      <div className="bg-white rounded-2xl border border-[#EADFCE] p-5">
        <div className="flex items-center justify-between max-w-2xl mx-auto">
          {[
            { num: 1, label: 'آدرس تحویل', icon: MapPin },
            { num: 2, label: 'روش ارسال', icon: Truck },
            { num: 3, label: 'پرداخت نهایی', icon: CreditCard },
          ].map((s, idx) => (
            <React.Fragment key={s.num}>
              <button
                type="button"
                onClick={() => setStep(s.num as 1 | 2 | 3)}
                className="flex flex-col items-center gap-1.5 cursor-pointer"
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-colors ${
                    step >= s.num ? 'bg-[#F4B41A] text-[#2D1B0E]' : 'bg-[#FAF7F2] text-[#9A8571] border border-[#EADFCE]'
                  }`}
                >
                  <s.icon className="w-4 h-4" />
                </div>
                <span className={`text-xs font-bold ${step >= s.num ? 'text-[#2D1B0E]' : 'text-[#9A8571]'}`}>
                  {s.label}
                </span>
              </button>
              {idx < 2 && <div className={`flex-1 h-0.5 mx-3 ${step > s.num ? 'bg-[#F4B41A]' : 'bg-[#EDE5D6]'}`} />}
            </React.Fragment>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Checkout Form */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#EADFCE] p-6 space-y-5">
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-[#2D1B0E]">مشخصات گیرنده و آدرس تحویل</h2>
              {savedAddresses.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() =>
                        setAddressForm({
                          title: addr.title,
                          recipientName: addr.recipientName,
                          recipientMobile: addr.recipientMobile,
                          province: addr.province,
                          city: addr.city,
                          postalCode: addr.postalCode,
                          addressLine: addr.addressLine,
                        })
                      }
                      className={`text-right p-3 rounded-xl border text-xs space-y-1 cursor-pointer ${
                        addressForm.addressLine === addr.addressLine
                          ? 'border-[#F4B41A] bg-[#FAF2E1]/40'
                          : 'border-[#EADFCE] hover:bg-[#FAF7F2]'
                      }`}
                    >
                      <p className="font-bold text-[#2D1B0E]">{addr.title} — {addr.recipientName}</p>
                      <p className="text-[#786452] line-clamp-1">{addr.city}، {addr.addressLine}</p>
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#5A4431] block mb-1">نام و نام خانوادگی گیرنده</label>
                  <input
                    type="text"
                    value={addressForm.recipientName}
                    onChange={(e) => setAddressForm({ ...addressForm, recipientName: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#5A4431] block mb-1">شماره موبایل (۱۱ رقم)</label>
                  <input
                    type="tel"
                    value={addressForm.recipientMobile}
                    onChange={(e) => setAddressForm({ ...addressForm, recipientMobile: e.target.value })}
                    placeholder="09121234567"
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#5A4431] block mb-1">استان</label>
                  <input
                    type="text"
                    value={addressForm.province}
                    onChange={(e) => setAddressForm({ ...addressForm, province: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#5A4431] block mb-1">شهر</label>
                  <input
                    type="text"
                    value={addressForm.city}
                    onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-[#5A4431] block mb-1">کد پستی (۱۰ رقم)</label>
                  <input
                    type="text"
                    value={addressForm.postalCode}
                    onChange={(e) => setAddressForm({ ...addressForm, postalCode: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm tabular-nums"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-[#5A4431] block mb-1">نشانی دقیق پستی</label>
                  <textarea
                    rows={2}
                    value={addressForm.addressLine}
                    onChange={(e) => setAddressForm({ ...addressForm, addressLine: e.target.value })}
                    className="w-full p-3 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="h-11 px-7 rounded-xl bg-[#F4B41A] hover:bg-[#E09F0A] text-[#2D1B0E] font-bold text-sm cursor-pointer"
              >
                ادامه و انتخاب روش ارسال
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-[#2D1B0E]">انتخاب شیوه ارسال</h2>
              <div className="space-y-3">
                {shippingRates.map((rate) => (
                  <label
                    key={rate.id}
                    className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-colors ${
                      shippingMethod === rate.id
                        ? 'border-[#F4B41A] bg-[#FAF2E1]/40'
                        : 'border-[#EADFCE] hover:bg-[#FAF7F2]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="shipping"
                        checked={shippingMethod === rate.id}
                        onChange={() => setShippingMethod(rate.id)}
                        className="accent-[#3D2412]"
                      />
                      <div>
                        <p className="font-bold text-sm text-[#2D1B0E]">{rate.label}</p>
                        <p className="text-xs text-[#786452]">{rate.eta}</p>
                      </div>
                    </div>
                    <span className="font-bold text-sm text-[#2D1B0E] tabular-nums">
                      {rate.cost === 0 ? 'رایگان' : formatToman(rate.cost)}
                    </span>
                  </label>
                ))}
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="h-11 px-5 rounded-xl border border-[#EADFCE] text-sm font-bold text-[#5A4431] cursor-pointer"
                >
                  بازگشت
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="h-11 px-7 rounded-xl bg-[#F4B41A] hover:bg-[#E09F0A] text-[#2D1B0E] font-bold text-sm cursor-pointer"
                >
                  ادامه به پرداخت
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-[#2D1B0E]">انتخاب روش پرداخت</h2>
              <div className="space-y-3">
                <label
                  className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer ${
                    paymentMethod === 'online_gateway' ? 'border-[#F4B41A] bg-[#FAF2E1]/40' : 'border-[#EADFCE]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === 'online_gateway'}
                      onChange={() => setPaymentMethod('online_gateway')}
                      className="accent-[#3D2412]"
                    />
                    <div>
                      <p className="font-bold text-sm text-[#2D1B0E]">پرداخت آنلاین از طریق درگاه بانکی (شتاب)</p>
                      <p className="text-xs text-[#786452]">اتصال امن ماژولار (حالت آزمایشی Sandbox برای بررسی جریان پرداخت)</p>
                    </div>
                  </div>
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                </label>

                <label
                  className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer ${
                    paymentMethod === 'cod' ? 'border-[#F4B41A] bg-[#FAF2E1]/40' : 'border-[#EADFCE]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                      className="accent-[#3D2412]"
                    />
                    <div>
                      <p className="font-bold text-sm text-[#2D1B0E]">پرداخت در محل (هنگام تحویل)</p>
                      <p className="text-xs text-[#786452]">ثبت سفارش فوری بدون نیاز به پرداخت آنلاین</p>
                    </div>
                  </div>
                </label>
              </div>

              {error && <p className="text-xs font-semibold text-rose-600 bg-rose-50 p-3 rounded-xl">{error}</p>}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="h-11 px-5 rounded-xl border border-[#EADFCE] text-sm font-bold text-[#5A4431] cursor-pointer"
                >
                  بازگشت
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handlePlaceOrder}
                  className="flex-1 h-12 rounded-xl bg-[#F4B41A] hover:bg-[#E09F0A] text-[#2D1B0E] font-extrabold text-sm cursor-pointer"
                >
                  {submitting
                    ? 'در حال ثبت سفارش...'
                    : paymentMethod === 'online_gateway'
                    ? 'اتصال به درگاه و پرداخت'
                    : 'ثبت نهایی سفارش'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Order Info Summary */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#EADFCE] p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-[#2D1B0E]">اطلاعات سفارش</h2>
          <div className="space-y-3 divide-y divide-[#EDE5D6]">
            {detailedItems.map((item) => (
              <div key={`${item.productId}-${item.variantId}`} className="pt-3 first:pt-0 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg bg-[#FAF6EE] p-1 shrink-0">
                    <HoneyJarIllustration artwork={item.product.artwork} size="sm" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#2D1B0E]">
                      {item.product.name} <span className="text-xs text-[#786452]">×{toFaDigits(item.quantity)}</span>
                    </p>
                    <p className="text-xs text-[#786452]">{item.variant.label}</p>
                  </div>
                </div>
                <span className="text-sm font-bold text-[#2D1B0E] tabular-nums">{formatToman(item.lineTotal)}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-[#EDE5D6] pt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[#786452]">جمع کالاها</span>
              <span className="font-bold tabular-nums">{formatToman(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>تخفیف</span>
                <span className="font-bold tabular-nums">-{formatToman(discount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#786452]">هزینه ارسال ({activeShipping.label})</span>
              <span className="font-bold tabular-nums">
                {activeShipping.cost === 0 ? 'رایگان' : formatToman(activeShipping.cost)}
              </span>
            </div>
            <div className="border-t border-[#EDE5D6] pt-3 flex justify-between text-base font-extrabold text-[#2D1B0E]">
              <span>جمع کل</span>
              <span className="tabular-nums">{formatToman(totalPayable)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Sandbox Gateway Simulator Modal */}
      {gatewayModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#EADFCE] max-w-md w-full p-6 space-y-5 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#FAF2E1] text-[#8C5A2B] flex items-center justify-center mx-auto">
              <CreditCard className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-[#2D1B0E]">شبیه‌ساز درگاه پرداخت (Sandbox)</h3>
              <p className="text-xs text-[#786452]">
                این صفحه جهت آزمایش چرخه واقعی Verify سمت سرور بدون نیاز به کلید بانکی واقعی است.
              </p>
            </div>
            <div className="bg-[#FAF7F2] rounded-2xl p-4 text-sm space-y-2 text-right">
              <div className="flex justify-between">
                <span className="text-[#786452]">شماره سفارش:</span>
                <span className="font-bold tabular-nums">{gatewayModal.order.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#786452]">مبلغ قابل پرداخت:</span>
                <span className="font-extrabold text-[#2D1B0E] tabular-nums">
                  {formatToman(gatewayModal.order.totalAmount)}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-[#786452]">شناسه تراکنش (Authority):</span>
                <span className="font-mono text-[#5A4431]">{gatewayModal.authority}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleVerifySandbox('success')}
                className="h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
              >
                پرداخت موفق
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleVerifySandbox('failed')}
                className="h-11 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm cursor-pointer"
              >
                انصراف / ناموفق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ==================== ORDER CONFIRMATION & PAYMENT FAILED ==================== */
export const OrderConfirmationPage: React.FC<{
  order: Order;
  onNavigate: (route: AppRoute) => void;
}> = ({ order, onNavigate }) => {
  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="bg-white rounded-3xl border border-[#EADFCE] p-8 sm:p-10 text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <h1 className="text-2xl font-extrabold text-[#2D1B0E]">سفارش شما با موفقیت ثبت شد!</h1>
        <p className="text-lg font-bold text-[#3D2412] tabular-nums">شماره سفارش: {order.orderNumber}</p>
        {order.paymentRefId && (
          <p className="text-xs text-[#786452] tabular-nums">کد پیگیری تراکنش بانکی: {order.paymentRefId}</p>
        )}
        <p className="text-sm text-[#5A4431]">از خرید شما متشکریم. بسته شما پس از آماده‌سازی ارسال خواهد شد.</p>

        {/* Printable Receipt Summary */}
        <div className="text-right bg-[#FAF7F2] rounded-2xl border border-[#EDE5D6] p-4 space-y-2 text-xs sm:text-sm">
          <div className="flex justify-between font-bold text-[#2D1B0E]">
            <span>گیرنده: {order.shippingAddress.recipientName}</span>
            <span className="tabular-nums">{order.shippingAddress.recipientMobile}</span>
          </div>
          <p className="text-[#5A4431]">
            {order.shippingAddress.province}، {order.shippingAddress.city}، {order.shippingAddress.addressLine}
          </p>
          <div className="border-t border-[#EADFCE] pt-2 space-y-1">
            {order.items.map((it) => (
              <div key={it.id} className="flex justify-between tabular-nums">
                <span>
                  {it.productName} ({it.variantLabel}) × {toFaDigits(it.quantity)}
                </span>
                <span className="font-bold">{formatToman(it.lineTotal)}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-[#EADFCE] pt-2 flex justify-between font-extrabold text-sm text-[#2D1B0E] tabular-nums">
            <span>مبلغ نهایی:</span>
            <span>{formatToman(order.totalAmount)}</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 h-11 rounded-xl border border-[#EADFCE] text-[#2D1B0E] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#FAF7F2] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>چاپ فاکتور</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('account')}
            className="flex-1 h-11 rounded-xl bg-[#F4B41A] hover:bg-[#E09F0A] text-[#2D1B0E] font-bold text-sm cursor-pointer"
          >
            مشاهده جزئیات سفارش
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex-1 h-11 rounded-xl bg-[#3D2412] text-white font-bold text-sm cursor-pointer"
          >
            بازگشت به صفحه اصلی
          </button>
        </div>
      </div>
    </div>
  );
};

export const PaymentFailedPage: React.FC<{
  order: Order | null;
  onRetryCheckout: () => void;
  onNavigate: (route: AppRoute) => void;
}> = ({ order, onRetryCheckout, onNavigate }) => {
  return (
    <div className="max-w-xl mx-auto px-4 py-14">
      <div className="bg-white rounded-3xl border border-[#EADFCE] p-8 text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-9 h-9" />
        </div>
        <h1 className="text-2xl font-extrabold text-[#2D1B0E]">پرداخت ناموفق بود</h1>
        <p className="text-sm text-[#5A4431] leading-7">
          تراکنش شما در درگاه بانکی تکمیل نشد. در صورت کسر وجه، مبلغ حداکثر تا ۷۲ ساعت به حساب شما بازگشت داده می‌شود.
          {order && ` شماره سفارش شما: ${order.orderNumber}`}
        </p>
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={onRetryCheckout}
            className="flex-1 h-11 rounded-xl bg-[#F4B41A] hover:bg-[#E09F0A] text-[#2D1B0E] font-bold text-sm cursor-pointer"
          >
            تلاش مجدد برای پرداخت
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex-1 h-11 rounded-xl border border-[#EADFCE] text-[#2D1B0E] font-bold text-sm cursor-pointer"
          >
            بازگشت به فروشگاه
          </button>
        </div>
      </div>
    </div>
  );
};
