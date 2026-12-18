import React, { useMemo, useState } from 'react';
import { Filter, SlidersHorizontal, X } from 'lucide-react';
import type { Category, Product } from '../shared/types';
import { formatToman, toFaDigits } from '../utils/format';
import { ProductCard } from '../components/ProductCard';

interface ProductsCatalogPageProps {
  products: Product[];
  categories: Category[];
  selectedCategory: string;
  searchQuery: string;
  wishlistIds: string[];
  onSelectCategory: (slug: string) => void;
  onToggleWishlist: (productId: string) => void;
  onOpenProduct: (slug: string) => void;
  onQuickAdd: (product: Product, variantId: string) => void;
  onClearSearch: () => void;
}

const HONEY_TYPES = ['جنگلی', 'کوهستان', 'کنار', 'آویشن', 'ارگانیک', 'مرکبات'];
const WEIGHT_FILTERS = [
  { grams: 250, label: '۲۵۰ گرم' },
  { grams: 500, label: '۵۰۰ گرم' },
  { grams: 1000, label: '۱ کیلوگرم' },
];

export const ProductsCatalogPage: React.FC<ProductsCatalogPageProps> = ({
  products,
  categories,
  selectedCategory,
  searchQuery,
  wishlistIds,
  onSelectCategory,
  onToggleWishlist,
  onOpenProduct,
  onQuickAdd,
  onClearSearch,
}) => {
  const [maxPrice, setMaxPrice] = useState<number>(2000000);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [selectedWeights, setSelectedWeights] = useState<number[]>([]);
  const [sortBy, setSortBy] = useState<'bestseller' | 'newest' | 'price_asc' | 'price_desc'>('bestseller');
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const toggleType = (t: string) => {
    setPage(1);
    setSelectedTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  };

  const toggleWeight = (w: number) => {
    setPage(1);
    setSelectedWeights((prev) => (prev.includes(w) ? prev.filter((x) => x !== w) : [...prev, w]));
  };

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);

  const filteredProducts = useMemo(() => {
    let list = products.filter((p) => p.isPublished);

    if (selectedCategory && selectedCategory !== 'all') {
      list = list.filter((p) => p.categorySlug === selectedCategory || p.categoryId === selectedCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q) ||
          p.honeyType.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q)
      );
    }
    if (selectedTypes.length > 0) {
      list = list.filter((p) => selectedTypes.includes(p.honeyType));
    }
    if (selectedWeights.length > 0) {
      list = list.filter((p) => p.variants.some((v) => selectedWeights.includes(v.weightGrams)));
    }
    list = list.filter((p) =>
      p.variants.some((v) => (v.discountPrice || v.price) <= maxPrice)
    );

    const minPriceOf = (p: Product) => Math.min(...p.variants.map((v) => v.discountPrice || v.price));
    if (sortBy === 'price_asc') {
      list = [...list].sort((a, b) => minPriceOf(a) - minPriceOf(b));
    } else if (sortBy === 'price_desc') {
      list = [...list].sort((a, b) => minPriceOf(b) - minPriceOf(a));
    } else if (sortBy === 'newest') {
      list = [...list].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else {
      list = [...list].sort((a, b) => b.salesCount - a.salesCount);
    }
    return list;
  }, [products, selectedCategory, searchQuery, selectedTypes, selectedWeights, maxPrice, sortBy]);

  const pageSize = 6;
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const pagedProducts = filteredProducts.slice((page - 1) * pageSize, page * pageSize);

  const resetFilters = () => {
    setMaxPrice(2000000);
    setSelectedTypes([]);
    setSelectedWeights([]);
    onSelectCategory('all');
    onClearSearch();
    setPage(1);
  };

  const FilterPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-extrabold text-[#2D1B0E] flex items-center gap-2">
          <Filter className="w-4 h-4 text-[#B45309]" />
          <span>فیلترها</span>
        </h3>
        <button
          type="button"
          onClick={resetFilters}
          className="text-xs font-semibold text-[#8C5A2B] hover:text-[#2D1B0E] cursor-pointer"
        >
          پاک کردن
        </button>
      </div>

      {/* Category Filter */}
      <div className="space-y-2.5 border-t border-[#EDE5D6] pt-4">
        <h4 className="text-sm font-bold text-[#2D1B0E]">دسته‌بندی</h4>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => {
              onSelectCategory('all');
              setPage(1);
            }}
            className={`w-full text-right px-3 py-1.5 rounded-lg text-sm transition-colors cursor-pointer ${
              selectedCategory === 'all' ? 'bg-[#F4B41A]/25 font-bold text-[#2D1B0E]' : 'text-[#5A4431] hover:bg-[#FAF7F2]'
            }`}
          >
            همه محصولات
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                onSelectCategory(cat.slug);
                setPage(1);
              }}
              className={`w-full text-right px-3 py-1.5 rounded-lg text-sm transition-colors cursor-pointer ${
                selectedCategory === cat.slug
                  ? 'bg-[#F4B41A]/25 font-bold text-[#2D1B0E]'
                  : 'text-[#5A4431] hover:bg-[#FAF7F2]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Price Slider */}
      <div className="space-y-2.5 border-t border-[#EDE5D6] pt-4">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold text-[#2D1B0E]">سقف قیمت (تومان)</h4>
          <span className="text-xs font-bold text-[#8C5A2B] tabular-nums">{formatToman(maxPrice)}</span>
        </div>
        <input
          type="range"
          min={400000}
          max={2000000}
          step={50000}
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(Number(e.target.value));
            setPage(1);
          }}
          className="w-full accent-[#F4B41A] cursor-pointer"
        />
        <div className="flex justify-between text-[11px] text-[#786452] tabular-nums">
          <span>۴۰۰,۰۰۰</span>
          <span>۲,۰۰۰,۰۰۰</span>
        </div>
      </div>

      {/* Honey Type */}
      <div className="space-y-2.5 border-t border-[#EDE5D6] pt-4">
        <h4 className="text-sm font-bold text-[#2D1B0E]">نوع عسل</h4>
        <div className="space-y-2">
          {HONEY_TYPES.map((type) => (
            <label key={type} className="flex items-center gap-2.5 text-sm text-[#4A3525] cursor-pointer">
              <input
                type="checkbox"
                checked={selectedTypes.includes(type)}
                onChange={() => toggleType(type)}
                className="w-4 h-4 rounded accent-[#F4B41A]"
              />
              <span>{type}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Weight */}
      <div className="space-y-2.5 border-t border-[#EDE5D6] pt-4">
        <h4 className="text-sm font-bold text-[#2D1B0E]">وزن بسته‌بندی</h4>
        <div className="space-y-2">
          {WEIGHT_FILTERS.map((w) => (
            <label key={w.grams} className="flex items-center gap-2.5 text-sm text-[#4A3525] cursor-pointer">
              <input
                type="checkbox"
                checked={selectedWeights.includes(w.grams)}
                onChange={() => toggleWeight(w.grams)}
                className="w-4 h-4 rounded accent-[#F4B41A]"
              />
              <span>{w.label}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Category Header Banner */}
      <div
        className="rounded-2xl border border-[#EADFCE] px-6 py-7 sm:px-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        style={{
          background: 'linear-gradient(100deg, #F6E2B3 0%, #7C5C24 60%, #4E3714 100%)',
        }}
      >
        <div className="space-y-1.5">
          <div className="text-xs text-[#FDE68A] flex items-center gap-1.5">
            <span>خانه</span>
            <span>/</span>
            <span>محصولات</span>
            {activeCategoryObj && (
              <>
                <span>/</span>
                <span className="font-semibold text-white">{activeCategoryObj.name}</span>
              </>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            {searchQuery
              ? `نتایج جستجو برای: «${searchQuery}»`
              : activeCategoryObj?.name || 'همه محصولات عسل طبیعی شهدانه'}
          </h1>
          <p className="text-xs sm:text-sm text-[#F5EFE6]">
            {activeCategoryObj?.description || 'مجموعه کامل عسل‌های تک‌گل و چندگیاه خالص با ضمانت آزمایشگاهی'}
          </p>
        </div>
        <div className="text-sm font-bold text-[#2D1B0E] bg-[#F4B41A] px-4 py-2 rounded-xl self-start sm:self-center tabular-nums whitespace-nowrap">
          {toFaDigits(filteredProducts.length)} محصول موجود
        </div>
      </div>

      {/* Sort & Mobile Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-[#EADFCE] px-4 py-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs sm:text-sm font-bold text-[#5A4431] ml-2">مرتب‌سازی بر اساس:</span>
          {[
            { id: 'bestseller', label: 'پرفروش‌ترین' },
            { id: 'newest', label: 'جدیدترین' },
            { id: 'price_asc', label: 'ارزان‌ترین' },
            { id: 'price_desc', label: 'گران‌ترین' },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSortBy(s.id as typeof sortBy)}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                sortBy === s.id
                  ? 'bg-[#3D2412] text-white'
                  : 'bg-[#FAF7F2] text-[#5A4431] hover:bg-[#EFE6D7]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setMobileFiltersOpen(true)}
          className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F4B41A] text-[#2D1B0E] font-bold text-xs cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>فیلترها</span>
        </button>
      </div>

      {/* Main Content: Sidebar + 3-Col Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 bg-white rounded-2xl border border-[#EADFCE] p-5 sticky top-28">
          {FilterPanel}
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9 space-y-6">
          {pagedProducts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#EADFCE] p-12 text-center space-y-3">
              <p className="text-lg font-bold text-[#2D1B0E]">محصولی با این فیلترها یافت نشد.</p>
              <p className="text-sm text-[#786452]">فیلترها یا عبارت جستجو را تغییر دهید.</p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-2 h-10 px-6 rounded-xl bg-[#F4B41A] text-[#2D1B0E] font-bold text-sm cursor-pointer"
              >
                نمایش همه محصولات
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {pagedProducts.map((product) => (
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
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  className={`w-10 h-10 rounded-xl text-sm font-bold tabular-nums transition-colors cursor-pointer ${
                    page === p
                      ? 'bg-[#F4B41A] text-[#2D1B0E]'
                      : 'bg-white border border-[#EADFCE] text-[#5A4431] hover:bg-[#FAF7F2]'
                  }`}
                >
                  {toFaDigits(p)}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters Modal */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end lg:hidden">
          <div className="w-80 max-w-full bg-white h-full p-5 overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-[#EADFCE] pb-3">
              <span className="font-extrabold text-[#2D1B0E]">فیلتر محصولات</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-2 rounded-lg hover:bg-[#FAF7F2]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {FilterPanel}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="w-full h-11 rounded-xl bg-[#3D2412] text-white font-bold text-sm"
            >
              اعمال و مشاهده ({toFaDigits(filteredProducts.length)})
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
