import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Heart, Minus, Plus, ShoppingCart, Star } from 'lucide-react';
import type { Product, Review, User } from '../shared/types';
import { apiFetch, formatToman, toFaDigits } from '../utils/format';
import { HoneyJarIllustration } from '../components/HoneyArtwork';

interface ProductDetailPageProps {
  slug: string;
  user: User | null;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, variantId: string, qty: number) => void;
  onBackToCatalog: () => void;
  onRequireAuth: () => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  slug,
  user,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
  onBackToCatalog,
  onRequireAuth,
}) => {
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [activeArtworkIdx, setActiveArtworkIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [activeTab, setActiveTab] = useState<'desc' | 'specs' | 'reviews'>('desc');

  // Review submission state
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    apiFetch<{ product: Product; reviews: Review[] }>(`/api/products/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (!mounted) return;
        setProduct(res.product);
        setReviews(res.reviews);
        const def = res.product.variants.find((v) => v.weightGrams === 500) || res.product.variants[0];
        setSelectedVariantId(def?.id || '');
        setActiveArtworkIdx(0);
        setQty(1);
      })
      .catch(() => {
        if (mounted) setProduct(null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="h-96 rounded-2xl bg-white border border-[#EADFCE] animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-extrabold text-[#2D1B0E]">محصول مورد نظر یافت نشد</h1>
        <button
          type="button"
          onClick={onBackToCatalog}
          className="h-11 px-6 rounded-xl bg-[#F4B41A] text-[#2D1B0E] font-bold text-sm cursor-pointer"
        >
          بازگشت به فروشگاه
        </button>
      </div>
    );
  }

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];
  const effectivePrice = selectedVariant.discountPrice || selectedVariant.price;
  const discountPercent =
    selectedVariant.discountPrice && selectedVariant.discountPrice < selectedVariant.price
      ? Math.round(((selectedVariant.price - selectedVariant.discountPrice) / selectedVariant.price) * 100)
      : 0;
  const inStock = selectedVariant.stockQty > 0;

  const schemaJsonLd = {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: product.name,
    description: product.shortDescription,
    brand: { '@type': 'Brand', name: 'شهدانه' },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'IRR',
      price: effectivePrice * 10,
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: product.ratingAvg,
      reviewCount: Math.max(1, product.reviewCount),
    },
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    setReviewMsg(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({ productId: product.id, rating: newRating, comment: newComment }),
      });
      setReviewMsg(res.message);
      setNewComment('');
    } catch (err) {
      setReviewMsg((err as Error).message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-8 pb-20 lg:pb-8">
      <script type="application/ld+json">{JSON.stringify(schemaJsonLd)}</script>

      {/* Breadcrumb */}
      <div className="flex items-center justify-between gap-4">
        <div className="text-xs sm:text-sm text-[#786452] flex items-center gap-2">
          <button type="button" onClick={onBackToCatalog} className="hover:text-[#2D1B0E] cursor-pointer">
            محصولات
          </button>
          <span>/</span>
          <span>{product.categoryName}</span>
          <span>/</span>
          <span className="font-bold text-[#2D1B0E]">{product.name}</span>
        </div>
        <button
          type="button"
          onClick={onBackToCatalog}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#8C5A2B] hover:text-[#2D1B0E] cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت</span>
        </button>
      </div>

      {/* Main Split PDP */}
      <div className="bg-white rounded-3xl border border-[#EADFCE] p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Gallery (Right in RTL) */}
        <div className="lg:col-span-5 space-y-3">
          <div className="aspect-[4/3] rounded-2xl bg-[#FAF6EE] border border-[#EDE5D6] p-4 flex items-center justify-center">
            <HoneyJarIllustration artwork={product.galleryArtworks[activeArtworkIdx] || product.artwork} size="lg" />
          </div>
          <div className="grid grid-cols-4 gap-2.5">
            {product.galleryArtworks.map((art, idx) => (
              <button
                key={`${art}-${idx}`}
                type="button"
                onClick={() => setActiveArtworkIdx(idx)}
                className={`aspect-[4/3] rounded-xl bg-[#FAF6EE] p-1.5 border-2 transition-all cursor-pointer ${
                  activeArtworkIdx === idx ? 'border-[#F4B41A]' : 'border-[#EDE5D6] opacity-75 hover:opacity-100'
                }`}
              >
                <HoneyJarIllustration artwork={art} />
              </button>
            ))}
          </div>
        </div>

        {/* Purchase Module (Left in RTL) */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          <div>
            <p className="text-xs font-semibold text-[#8C5A2B] mb-1">
              {product.categoryName} · {product.harvestRegion}
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2D1B0E]">{product.name}</h1>

            <div className="mt-2.5 flex items-center gap-3 text-sm">
              <div className="flex items-center gap-1 text-[#F4B41A]">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${i < Math.round(product.ratingAvg) ? 'fill-[#F4B41A]' : 'text-stone-300'}`}
                  />
                ))}
              </div>
              <span className="text-xs text-[#786452] tabular-nums">
                ({toFaDigits(product.ratingAvg)} · {toFaDigits(product.reviewCount)} نظر)
              </span>
            </div>
          </div>

          <p className="text-sm sm:text-base text-[#4A3525] leading-7">{product.shortDescription}</p>

          {/* Price & Discount */}
          <div className="flex flex-wrap items-center gap-3 bg-[#FAF7F2] rounded-2xl p-4 border border-[#EDE5D6]">
            <span className="text-2xl sm:text-3xl font-extrabold text-[#2D1B0E] tabular-nums">
              {formatToman(effectivePrice)}
            </span>
            {discountPercent > 0 && (
              <>
                <span className="text-sm text-[#9A8571] line-through tabular-nums">
                  {formatToman(selectedVariant.price)}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-xs font-bold tabular-nums">
                  {toFaDigits(discountPercent)}٪ تخفیف
                </span>
              </>
            )}
            <span
              className={`mr-auto text-xs sm:text-sm font-bold ${
                inStock ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {inStock ? `موجود در انبار (${toFaDigits(selectedVariant.stockQty)} عدد)` : 'ناموجود'}
            </span>
          </div>

          {/* Weight Variant Selector */}
          <div className="space-y-2">
            <span className="text-sm font-bold text-[#2D1B0E] block">انتخاب وزن بسته‌بندی:</span>
            <div className="flex flex-wrap gap-2.5">
              {product.variants.map((v) => {
                const active = v.id === selectedVariant.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSelectedVariantId(v.id);
                      setQty(1);
                    }}
                    className={`px-4 py-2.5 rounded-xl border text-sm font-bold transition-all cursor-pointer tabular-nums ${
                      active
                        ? 'bg-[#3D2412] text-white border-[#3D2412]'
                        : 'bg-white text-[#2D1B0E] border-[#EADFCE] hover:border-[#F4B41A]'
                    }`}
                  >
                    {v.label} — {formatToman(v.discountPrice || v.price)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity + CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="flex items-center border border-[#EADFCE] rounded-xl bg-white h-12">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-11 h-full flex items-center justify-center text-[#5A4431] hover:text-[#2D1B0E] cursor-pointer"
                aria-label="کاهش تعداد"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center font-bold text-base tabular-nums">{toFaDigits(qty)}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(selectedVariant.stockQty, q + 1))}
                className="w-11 h-full flex items-center justify-center text-[#5A4431] hover:text-[#2D1B0E] cursor-pointer"
                aria-label="افزایش تعداد"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!inStock}
              onClick={() => onAddToCart(product, selectedVariant.id, qty)}
              className="flex-1 min-w-[200px] h-12 px-6 rounded-xl bg-[#F4B41A] hover:bg-[#E09F0A] disabled:bg-stone-200 text-[#2D1B0E] font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ShoppingCart className="w-5 h-5" />
              <span>افزودن به سبد خرید</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              className={`h-12 px-4 rounded-xl border font-semibold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer ${
                isWishlisted
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-white border-[#EADFCE] text-[#5A4431] hover:bg-[#FAF7F2]'
              }`}
            >
              <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-rose-600 text-rose-600' : ''}`} />
              <span>{isWishlisted ? 'ذخیره شده' : 'علاقه‌مندی'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabs: Description, Technical Specs, Reviews */}
      <div className="bg-white rounded-3xl border border-[#EADFCE] overflow-hidden">
        <div className="flex border-b border-[#EDE5D6] px-4 sm:px-8 gap-6 overflow-x-auto">
          {[
            { id: 'desc', label: 'توضیحات تکمیلی' },
            { id: 'specs', label: 'مشخصات فنی و آزمایشگاهی' },
            { id: 'reviews', label: `نظرات کاربران (${toFaDigits(reviews.length)})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`py-4 text-sm font-bold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'border-[#F4B41A] text-[#2D1B0E]'
                  : 'border-transparent text-[#786452] hover:text-[#2D1B0E]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-6 sm:p-8">
          {activeTab === 'desc' && (
            <div className="space-y-4 max-w-3xl">
              <p className="text-sm sm:text-base text-[#4A3525] leading-8">{product.description}</p>
              <ul className="space-y-2.5 pt-2">
                {product.benefits.map((b) => (
                  <li key={b} className="flex items-center gap-2.5 text-sm font-medium text-[#2D1B0E]">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {activeTab === 'specs' && (
            <div className="max-w-2xl overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <tbody>
                  {[
                    ['نوع عسل', product.honeyType],
                    ['منطقه برداشت', product.harvestRegion],
                    ['سال برداشت', product.harvestYear],
                    ['درصد ساکارز (نتیجه آزمایش)', product.sucrosePercent],
                    ['درصد رطوبت', product.moisturePercent],
                    ['کد محصول (SKU)', selectedVariant.sku],
                  ].map(([k, v]) => (
                    <tr key={k} className="border-b border-[#EDE5D6] last:border-0">
                      <th className="py-3 px-4 text-right font-semibold text-[#786452] bg-[#FAF7F2] w-1/3">{k}</th>
                      <td className="py-3 px-4 font-bold text-[#2D1B0E] tabular-nums">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 space-y-4">
                {reviews.length === 0 ? (
                  <p className="text-sm text-[#786452]">هنوز نظری برای این محصول منتشر نشده است.</p>
                ) : (
                  reviews.map((rev) => (
                    <div key={rev.id} className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EDE5D6] space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#2D1B0E]">{rev.authorName}</span>
                        <span className="text-[#786452] tabular-nums">{rev.createdAtFa}</span>
                      </div>
                      <div className="flex items-center gap-0.5 text-[#F4B41A]">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className={`w-3.5 h-3.5 ${i < rev.rating ? 'fill-[#F4B41A]' : 'text-stone-300'}`} />
                        ))}
                      </div>
                      <p className="text-sm text-[#4A3525] leading-6">{rev.comment}</p>
                    </div>
                  ))
                )}
              </div>

              <div className="lg:col-span-5 bg-[#FAF7F2] rounded-2xl border border-[#EDE5D6] p-5 space-y-4">
                <h3 className="font-extrabold text-base text-[#2D1B0E]">ثبت دیدگاه شما</h3>
                <form onSubmit={handleReviewSubmit} className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#5A4431] mb-1">امتیاز شما:</label>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setNewRating(r)}
                          className="p-1 cursor-pointer"
                          aria-label={`امتیاز ${r}`}
                        >
                          <Star className={`w-5 h-5 ${r <= newRating ? 'fill-[#F4B41A] text-[#F4B41A]' : 'text-stone-300'}`} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5A4431] mb-1">متن دیدگاه:</label>
                    <textarea
                      rows={3}
                      required
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="تجربه خرید و طعم عسل را بنویسید..."
                      className="w-full p-3 rounded-xl bg-white border border-[#EADFCE] text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full h-10 rounded-xl bg-[#3D2412] text-white font-bold text-sm hover:bg-[#2A180B] cursor-pointer"
                  >
                    {user ? 'ارسال نظر' : 'ورود برای ثبت نظر'}
                  </button>
                  {reviewMsg && <p className="text-xs font-medium text-emerald-700">{reviewMsg}</p>}
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
