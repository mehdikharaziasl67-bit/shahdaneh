import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Headphones, Leaf, ShieldCheck, Truck } from 'lucide-react';
import type { Banner, Category, Product, SiteSettings } from '../shared/types';
import { apiFetch } from '../utils/format';
import type { AppRoute } from '../components/Header';
import { HeroHoneyScene, HoneyJarIllustration } from '../components/HoneyArtwork';
import { ProductCard } from '../components/ProductCard';

interface HomePageProps {
  categories: Category[];
  products: Product[];
  banners: Banner[];
  settings: SiteSettings;
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onNavigate: (route: AppRoute, param?: string) => void;
  onSelectCategory: (slug: string) => void;
  onOpenProduct: (slug: string) => void;
  onQuickAdd: (product: Product, variantId: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  categories,
  products,
  banners,
  settings,
  wishlistIds,
  onToggleWishlist,
  onNavigate,
  onSelectCategory,
  onOpenProduct,
  onQuickAdd,
}) => {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submittingNews, setSubmittingNews] = useState(false);

  const heroBanner = banners.find((b) => b.position === 'HERO');
  const featuredProducts = products.filter((p) => p.isFeatured).slice(0, 4);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingNews(true);
    setNewsletterStatus(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: newsletterEmail }),
      });
      setNewsletterStatus({ type: 'ok', text: res.message });
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterStatus({ type: 'err', text: (err as Error).message });
    } finally {
      setSubmittingNews(false);
    }
  };

  return (
    <div className="space-y-12 pb-8">
      {/* 1. Hero Banner */}
      <section className="max-w-7xl mx-auto px-4 pt-6">
        <div
          className="relative rounded-3xl overflow-hidden border border-[#EADFCE] shadow-sm"
          style={{
            background:
              'linear-gradient(115deg, #FFF7E2 0%, #FDE9B4 42%, #F6D27B 78%, #E7B85B 100%)',
          }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6 px-6 py-10 sm:px-10 lg:px-14 lg:py-12">
            {/* Hero Text */}
            <div className="lg:col-span-6 space-y-5 text-right z-10">
              <p className="text-xs sm:text-sm font-semibold text-[#784E24]">
                برداشت مستقیم از زنبورستان‌های ارگانیک ایران
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#2D1B0E] leading-[1.35] text-balance">
                {heroBanner?.title || 'عسل طبیعی و ارگانیک شهدانه'}
              </h1>
              <p className="text-base sm:text-lg text-[#4F3722] max-w-xl leading-8">
                {heroBanner?.subtitle || 'سلامتی و انرژی، هدیه طبیعت به شما — عرضه با برگه آزمایش ساکارز و ضمانت اصالت.'}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('products')}
                  className="h-12 px-7 rounded-xl bg-[#3D2412] hover:bg-[#2A180B] text-white font-bold text-sm sm:text-base inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{heroBanner?.ctaText || 'مشاهده محصولات'}</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="h-12 px-6 rounded-xl bg-white/85 hover:bg-white text-[#2D1B0E] border border-[#D8C1A0] font-semibold text-sm inline-flex items-center transition-colors cursor-pointer whitespace-nowrap"
                >
                  درباره آزمایشگاه و اصالت
                </button>
              </div>
            </div>

            {/* Hero Artwork */}
            <div className="lg:col-span-6 flex justify-center">
              <HeroHoneyScene />
            </div>
          </div>
        </div>

        {/* 2. Four-Column Trust Strip */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            { icon: Leaf, title: '۱۰۰٪ طبیعی بدون افزودنی', sub: 'خام و حرارت‌ندیده با برگه آزمایش' },
            { icon: ShieldCheck, title: 'تضمین کیفیت و اصالت کالا', sub: 'ضمانت ۷ روزه بازگشت وجه' },
            { icon: Truck, title: 'ارسال سریع به سراسر کشور', sub: 'ارسال رایگان بالای ۱.۵ میلیون تومان' },
            { icon: Headphones, title: 'پشتیبانی ۲۴ ساعته', sub: 'مشاوره خرید و پیگیری مرسوله' },
          ].map((item) => (
            <div
              key={item.title}
              className="bg-white rounded-2xl border border-[#EADFCE] px-4 py-4 flex items-center gap-3"
            >
              <div className="w-11 h-11 rounded-xl bg-[#FAF2E1] text-[#8C5A2B] flex items-center justify-center shrink-0">
                <item.icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-xs sm:text-sm font-bold text-[#2D1B0E] truncate">{item.title}</h2>
                <p className="text-[11px] text-[#786452] mt-0.5 truncate">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Product Categories Row */}
      <section className="max-w-7xl mx-auto px-4 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#2D1B0E]">دسته‌بندی محصولات</h2>
            <p className="text-xs sm:text-sm text-[#786452] mt-1">انتخاب بر اساس منشأ گیاهی و منطقه برداشت</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('products')}
            className="h-10 px-4 rounded-xl bg-[#F4B41A]/20 hover:bg-[#F4B41A]/35 text-[#3D2412] font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>مشاهده همه دسته‌ها</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.slug)}
              className="group bg-white rounded-2xl border border-[#EADFCE] p-3 text-center hover:border-[#F4B41A] hover:shadow-sm transition-all cursor-pointer flex flex-col items-center gap-2.5"
            >
              <div className="w-full aspect-[4/3] rounded-xl bg-[#FAF6EE] overflow-hidden p-1.5">
                <HoneyJarIllustration artwork={cat.artwork} className="group-hover:scale-105 transition-transform duration-200" />
              </div>
              <span className="text-sm font-bold text-[#2D1B0E] group-hover:text-[#B45309] transition-colors">
                {cat.name}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 4. Bestselling Products */}
      <section className="max-w-7xl mx-auto px-4 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#2D1B0E]">محصولات پرفروش</h2>
            <p className="text-xs sm:text-sm text-[#786452] mt-1">محبوب‌ترین انتخاب‌های مشتریان شهدانه</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('products')}
            className="text-sm font-bold text-[#8C5A2B] hover:text-[#2D1B0E] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <span>همه محصولات</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featuredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isWishlisted={wishlistIds.includes(product.id)}
              onToggleWishlist={onToggleWishlist}
              onOpenProduct={onOpenProduct}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      </section>

      {/* 5. Newsletter & Guarantee Strip */}
      {settings.newsletterEnabled && (
        <section className="max-w-7xl mx-auto px-4">
          <div className="rounded-3xl bg-gradient-to-l from-[#FDF4DC] via-[#FAF0D1] to-[#F5E3B3] border border-[#E6D2A6] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 items-center gap-6">
            <div className="lg:col-span-4 flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#3D2412] text-[#F4B41A] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-[#2D1B0E]">خرید مطمئن با ضمانت بازگشت وجه</h3>
                <p className="text-xs sm:text-sm text-[#5A4431] mt-1">
                  تضمین خلوص ۱۰۰٪ در آزمایشگاه معتبر مواد غذایی
                </p>
              </div>
            </div>

            <div className="lg:col-span-8">
              <p className="text-sm font-bold text-[#2D1B0E] mb-2.5">
                با عضویت در خبرنامه از جدیدترین برداشت‌ها و تخفیف‌های ویژه باخبر شوید!
              </p>
              <form onSubmit={handleNewsletter} className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="آدرس ایمیل خود را وارد کنید..."
                  className="flex-1 h-11 px-4 rounded-xl bg-white border border-[#DEC9A4] text-sm text-[#2D1B0E] focus:outline-none focus:border-[#3D2412]"
                />
                <button
                  type="submit"
                  disabled={submittingNews}
                  className="h-11 px-7 rounded-xl bg-[#3D2412] hover:bg-[#2A180B] text-white font-bold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {submittingNews ? 'در حال ثبت...' : 'عضویت در خبرنامه'}
                </button>
              </form>
              {newsletterStatus && (
                <p
                  className={`text-xs font-medium mt-2 ${
                    newsletterStatus.type === 'ok' ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {newsletterStatus.text}
                </p>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
