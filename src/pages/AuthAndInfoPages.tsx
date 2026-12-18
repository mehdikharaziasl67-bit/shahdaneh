import React, { useState } from 'react';
import { ChevronDown, Mail, MapPin, Phone, Search, ShieldCheck, Truck } from 'lucide-react';
import type { FaqItem, Order, SiteSettings, User } from '../shared/types';
import { apiFetch, formatToman, getOrderStatusInfo, setAuthToken, toFaDigits } from '../utils/format';
import type { AppRoute } from '../components/Header';
import { HoneyJarIllustration } from '../components/HoneyArtwork';

/* ==================== AUTH PAGE (LOGIN / SIGNUP / OTP) ==================== */
interface AuthPageProps {
  onAuthSuccess: (user: User) => void;
  onNavigate: (route: AppRoute) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onAuthSuccess, onNavigate }) => {
  const [mode, setMode] = useState<'otp' | 'login' | 'register'>('otp');
  const [mobile, setMobile] = useState('09121234567');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [sandboxHint, setSandboxHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ isSandbox: boolean; sandboxCodePreview?: string }>('/api/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ mobile }),
      });
      setOtpSent(true);
      if (res.isSandbox && res.sandboxCodePreview) {
        setSandboxHint(res.sandboxCodePreview);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: User }>('/api/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({ mobile, code: otpCode, fullName: fullName || undefined }),
      });
      setAuthToken(res.token);
      onAuthSuccess(res.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier: mobile, password }),
      });
      setAuthToken(res.token);
      onAuthSuccess(res.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: User }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ fullName, mobile, email, password }),
      });
      setAuthToken(res.token);
      onAuthSuccess(res.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <div className="bg-white rounded-3xl border border-[#EADFCE] overflow-hidden grid grid-cols-1 md:grid-cols-12 shadow-sm">
        {/* Right Warm Welcome Panel (matching 05_login_signup) */}
        <div
          className="md:col-span-5 p-8 flex flex-col justify-between items-center text-center"
          style={{ background: 'linear-gradient(160deg, #FDEAB6 0%, #F4CA64 100%)' }}
        >
          <div className="space-y-2 pt-2">
            <h1 className="text-2xl font-extrabold text-[#2D1B0E]">به شهدانه خوش آمدید</h1>
            <p className="text-sm text-[#4F3722]">با ما، طعم سلامتی و اصالت را تجربه کنید</p>
          </div>
          <div className="w-56 h-44 my-4">
            <HoneyJarIllustration artwork="organic" />
          </div>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="text-xs font-bold text-[#3D2412] underline underline-offset-4 cursor-pointer"
          >
            ورود مدیران فروشگاه (/admin)
          </button>
        </div>

        {/* Left Form Panel */}
        <div className="md:col-span-7 p-6 sm:p-8 space-y-6">
          <div className="flex border-b border-[#EDE5D6] gap-6">
            {[
              { id: 'otp', label: 'ورود با کد یکبار مصرف' },
              { id: 'login', label: 'ورود با رمز' },
              { id: 'register', label: 'ثبت‌نام' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setMode(t.id as typeof mode);
                  setError(null);
                }}
                className={`pb-3 text-sm font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  mode === t.id ? 'border-[#F4B41A] text-[#2D1B0E]' : 'border-transparent text-[#786452]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {error && <p className="text-xs font-semibold text-rose-700 bg-rose-50 p-3 rounded-xl">{error}</p>}

          {mode === 'otp' && !otpSent && (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#5A4431] mb-1.5">شماره موبایل</label>
                <input
                  type="tel"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="09121234567"
                  className="w-full h-11 px-4 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm tabular-nums"
                />
              </div>
              <p className="text-xs text-[#786452]">
                برای بررسی سریع پنل مشتری، می‌توانید با شماره نمونه <code className="font-mono">09121234567</code> کد یکبارمصرف دریافت کنید.
              </p>
              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl bg-[#F4B41A] hover:bg-[#E09F0A] text-[#2D1B0E] font-extrabold text-sm cursor-pointer"
              >
                {loading ? 'در حال ارسال...' : 'ارسال کد تایید (OTP)'}
              </button>
            </form>
          )}

          {mode === 'otp' && otpSent && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              {sandboxHint && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  حالت آزمایشی پیامک (Sandbox) — کد تایید ارسال‌شده: <strong className="font-mono text-sm">{sandboxHint}</strong>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-[#5A4431] mb-1.5">کد ۵ رقمی ارسال‌شده به {mobile}</label>
                <input
                  type="text"
                  required
                  maxLength={5}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="کد ۵ رقمی..."
                  className="w-full h-11 px-4 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm tracking-widest text-center font-bold tabular-nums"
                />
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false);
                    setSandboxHint(null);
                  }}
                  className="h-11 px-4 rounded-xl border border-[#EADFCE] text-xs font-bold text-[#5A4431] cursor-pointer"
                >
                  تغییر شماره
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 h-11 rounded-xl bg-[#F4B41A] hover:bg-[#E09F0A] text-[#2D1B0E] font-extrabold text-sm cursor-pointer"
                >
                  {loading ? 'در حال بررسی...' : 'تایید و ورود به حساب'}
                </button>
              </div>
            </form>
          )}

          {mode === 'login' && (
            <form onSubmit={handlePasswordLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#5A4431] mb-1.5">شماره موبایل یا ایمیل</label>
                <input
                  type="text"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="w-full h-11 px-4 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5A4431] mb-1.5">رمز عبور</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-11 px-4 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl bg-[#F4B41A] hover:bg-[#E09F0A] text-[#2D1B0E] font-extrabold text-sm cursor-pointer"
              >
                {loading ? 'در حال ورود...' : 'ورود به حساب'}
              </button>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#5A4431] mb-1">نام و نام خانوادگی</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5A4431] mb-1">شماره موبایل</label>
                <input
                  type="tel"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="09120000000"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5A4431] mb-1">ایمیل (اختیاری)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5A4431] mb-1">رمز عبور (حداقل ۶ کاراکتر)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl bg-[#F4B41A] hover:bg-[#E09F0A] text-[#2D1B0E] font-extrabold text-sm cursor-pointer"
              >
                {loading ? 'در حال ثبت‌نام...' : 'ثبت‌نام و ورود'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

/* ==================== FAQ PAGE (14_faq) ==================== */
export const FaqPage: React.FC<{ faqs: FaqItem[] }> = ({ faqs }) => {
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id || null);

  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2D1B0E]">سؤالات متداول</h1>
        <p className="text-sm text-[#786452]">پاسخ پرسش‌های رایج درباره اصالت عسل، ارسال و روش‌های پرداخت</p>
      </div>

      <div className="bg-white rounded-3xl border border-[#EADFCE] p-4 sm:p-6 space-y-3">
        {faqs.map((item) => {
          const open = openId === item.id;
          return (
            <div key={item.id} className="border border-[#EDE5D6] rounded-2xl overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenId(open ? null : item.id)}
                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-right font-bold text-sm sm:text-base text-[#2D1B0E] hover:bg-[#FAF7F2] transition-colors cursor-pointer"
              >
                <span>{item.question}</span>
                <ChevronDown className={`w-5 h-5 text-[#8C5A2B] transition-transform shrink-0 ${open ? 'rotate-180' : ''}`} />
              </button>
              {open && <div className="px-5 pb-4 text-sm text-[#5A4431] leading-7 border-t border-[#FAF2E1] pt-3">{item.answer}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ==================== CONTACT US PAGE (15_contact_us) ==================== */
export const ContactPage: React.FC<{ settings: SiteSettings }> = ({ settings }) => {
  const [fullName, setFullName] = useState('');
  const [emailOrMobile, setEmailOrMobile] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setStatus(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ fullName, emailOrMobile, message }),
      });
      setStatus({ type: 'ok', text: res.message });
      setFullName('');
      setEmailOrMobile('');
      setMessage('');
    } catch (err) {
      setStatus({ type: 'err', text: (err as Error).message });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-6">
      <div className="bg-white rounded-3xl border border-[#EADFCE] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Form (Right) */}
        <div className="lg:col-span-6 space-y-5">
          <div>
            <h1 className="text-2xl font-extrabold text-[#2D1B0E]">تماس با ما</h1>
            <p className="text-sm text-[#786452] mt-1">
              در صورت داشتن هرگونه سؤال یا پیشنهاد با ما در تماس باشید.
            </p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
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
              <label className="block text-xs font-semibold text-[#5A4431] mb-1">ایمیل یا شماره تماس</label>
              <input
                type="text"
                required
                value={emailOrMobile}
                onChange={(e) => setEmailOrMobile(e.target.value)}
                className="w-full h-11 px-4 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5A4431] mb-1">پیام شما</label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full p-4 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm"
              />
            </div>
            {status && (
              <p className={`text-xs font-bold p-3 rounded-xl ${status.type === 'ok' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                {status.text}
              </p>
            )}
            <button
              type="submit"
              disabled={sending}
              className="w-full h-11 rounded-xl bg-[#F4B41A] hover:bg-[#E09F0A] text-[#2D1B0E] font-extrabold text-sm cursor-pointer"
            >
              {sending ? 'در حال ارسال...' : 'ارسال پیام'}
            </button>
          </form>
        </div>

        {/* Map & Contact Info (Left) */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-2xl overflow-hidden border border-[#EADFCE] bg-[#FAF6EE] h-64 relative">
            {/* Clean Vector Street Map Illustration matching 15_contact_us */}
            <svg viewBox="0 0 500 280" className="w-full h-full object-cover" aria-label="نقشه موقعیت فروشگاه شهدانه">
              <rect width="500" height="280" fill="#F4EFE6" />
              <path d="M0 70 L500 90 M0 175 L500 160 M130 0 L150 280 M310 0 L290 280 M410 0 L430 280" stroke="#FFFFFF" strokeWidth="14" />
              <path d="M0 70 L500 90 M0 175 L500 160 M130 0 L150 280 M310 0 L290 280" stroke="#E6D8C3" strokeWidth="2" />
              <rect x="175" y="105" width="90" height="45" rx="6" fill="#DCEBD2" />
              <circle cx="250" cy="130" r="22" fill="#F4B41A" fillOpacity="0.25" />
              <path d="M250 100 C236 100 226 111 226 125 C226 142 250 164 250 164 C250 164 274 142 274 125 C274 111 264 100 250 100 Z" fill="#DC2626" />
              <circle cx="250" cy="124" r="8" fill="#FFFFFF" />
            </svg>
          </div>
          <div className="bg-[#FAF7F2] rounded-2xl border border-[#EDE5D6] p-5 space-y-3 text-sm">
            <div className="flex items-center gap-2.5 text-[#2D1B0E]">
              <Phone className="w-4 h-4 text-[#B45309]" />
              <span className="font-bold tabular-nums">{settings.phone}</span>
            </div>
            <div className="flex items-center gap-2.5 text-[#2D1B0E]">
              <Mail className="w-4 h-4 text-[#B45309]" />
              <span className="font-bold">{settings.email}</span>
            </div>
            <div className="flex items-start gap-2.5 text-[#2D1B0E]">
              <MapPin className="w-4 h-4 text-[#B45309] mt-0.5 shrink-0" />
              <span>{settings.address}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== ABOUT, POLICIES & TRACK ORDER ==================== */
export const AboutPage: React.FC = () => (
  <div className="max-w-5xl mx-auto px-4 py-10 space-y-8">
    <div className="bg-white rounded-3xl border border-[#EADFCE] p-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
      <div className="md:col-span-7 space-y-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2D1B0E]">داستان شهدانه؛ از کندوهای بکر تا سفره شما</h1>
        <p className="text-sm sm:text-base text-[#4A3525] leading-8">
          فروشگاه اینترنتی شهدانه با همکاری مستقیم با زنبورداران متعهد در جنگل‌های هیرکانی، دامنه‌های سبلان، زاگرس و نخلستان‌های جنوب کشور، عسل خام و حرارت‌ندیده را بدون هیچ‌گونه افزودنی و تغذیه مصنوعی به دست مصرف‌کنندگان می‌رساند.
        </p>
        <div className="grid grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EDE5D6]">
            <ShieldCheck className="w-6 h-6 text-emerald-700 mb-2" />
            <h2 className="font-bold text-sm text-[#2D1B0E]">تضمین برگه آزمایش</h2>
            <p className="text-xs text-[#786452] mt-1">آزمون ساکارز و دیاستاز در آزمایشگاه معتبر</p>
          </div>
          <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EDE5D6]">
            <Truck className="w-6 h-6 text-[#B45309] mb-2" />
            <h2 className="font-bold text-sm text-[#2D1B0E]">بسته‌بندی ایمن شیشه‌ای</h2>
            <p className="text-xs text-[#786452] mt-1">ارسال ضربه‌گیر به تمام استان‌های کشور</p>
          </div>
        </div>
      </div>
      <div className="md:col-span-5">
        <HoneyJarIllustration artwork="mountain" size="lg" />
      </div>
    </div>
  </div>
);

export const LegalPage: React.FC<{ kind: 'terms' | 'privacy' | 'shipping_policy' }> = ({ kind }) => {
  const content = {
    terms: {
      title: 'قوانین و مقررات استفاده از فروشگاه شهدانه',
      paragraphs: [
        'ثبت سفارش در فروشگاه اینترنتی شهدانه به معنای آگاهی و پذیرش کامل قوانین خرید، زمان‌بندی ارسال و شرایط ضمانت است.',
        'تمامی قیمت‌ها به تومان محاسبه شده و قیمت نهایی محصول در لحظه ثبت سفارش در فاکتور قفل می‌شود.',
        'کلیه اطلاعات سفارش و مرسوله از طریق پنل مشتری و بخش پیگیری سفارش قابل استعلام است.',
      ],
    },
    privacy: {
      title: 'حریم خصوصی و امنیت اطلاعات کاربران',
      paragraphs: [
        'شهدانه اطلاعات تماس و نشانی تحویل مشتریان را صرفاً جهت پردازش، بسته‌بندی و ارسال مرسوله‌ها استفاده می‌کند.',
        'رمزهای عبور کاربران با الگوریتم رمزنگاری یک‌طرفه (scrypt) ذخیره شده و هرگز به صورت متن ساده نگهداری نمی‌شوند.',
      ],
    },
    shipping_policy: {
      title: 'شرایط ارسال و ضمانت ۷ روزه بازگشت کالا',
      paragraphs: [
        'ارسال سفارش‌های بالای ۱,۵۰۰,۰۰۰ تومان به سراسر کشور رایگان است.',
        'در صورت عدم رضایت از کیفیت یا بروز آسیب فیزیکی در حمل‌ونقل، تا ۷ روز پس از تحویل امکان بازگشت کالا و عودت کامل وجه وجود دارد.',
      ],
    },
  }[kind];

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="bg-white rounded-3xl border border-[#EADFCE] p-8 space-y-4">
        <h1 className="text-2xl font-extrabold text-[#2D1B0E]">{content.title}</h1>
        <div className="space-y-3 text-sm sm:text-base text-[#4A3525] leading-8">
          {content.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      </div>
    </div>
  );
};

export const TrackOrderPage: React.FC = () => {
  const [orderNumber, setOrderNumber] = useState('#1025');
  const [mobile, setMobile] = useState('09121234567');
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setOrder(null);
    try {
      const res = await apiFetch<{ order: Order }>(
        `/api/orders/track?orderNumber=${encodeURIComponent(orderNumber)}&mobile=${encodeURIComponent(mobile)}`
      );
      setOrder(res.order);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const st = order ? getOrderStatusInfo(order.status) : null;

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 space-y-6">
      <div className="bg-white rounded-3xl border border-[#EADFCE] p-6 sm:p-8 space-y-5">
        <h1 className="text-2xl font-extrabold text-[#2D1B0E]">پیگیری سریع سفارش</h1>
        <p className="text-xs sm:text-sm text-[#786452]">
          شماره سفارش (مثلاً #1025) و شماره موبایل ثبت‌شده هنگام خرید را وارد کنید.
        </p>
        <form onSubmit={handleTrack} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="شماره سفارش (#1025)"
            className="h-11 px-3.5 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm tabular-nums"
          />
          <input
            type="tel"
            required
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder="شماره موبایل"
            className="h-11 px-3.5 rounded-xl bg-[#FAF7F2] border border-[#EADFCE] text-sm tabular-nums"
          />
          <button
            type="submit"
            disabled={loading}
            className="h-11 rounded-xl bg-[#F4B41A] hover:bg-[#E09F0A] text-[#2D1B0E] font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>جستجو</span>
          </button>
        </form>

        {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

        {order && st && (
          <div className="border-t border-[#EDE5D6] pt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-[#2D1B0E] tabular-nums">سفارش {order.orderNumber}</span>
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${st.className}`}>{st.label}</span>
            </div>
            <div className="text-xs text-[#786452] flex flex-wrap gap-4 tabular-nums">
              <span>تاریخ ثبت: {order.createdAtFa}</span>
              <span>مبلغ کل: {formatToman(order.totalAmount)}</span>
              {order.trackingCode && <span>کد رهگیری پستی: {order.trackingCode}</span>}
            </div>
            <div className="bg-[#FAF7F2] rounded-xl p-3 space-y-1 text-xs">
              {order.items.map((it) => (
                <div key={it.id} className="flex justify-between tabular-nums">
                  <span>{it.productName} ({it.variantLabel}) × {toFaDigits(it.quantity)}</span>
                  <span className="font-bold">{formatToman(it.lineTotal)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
