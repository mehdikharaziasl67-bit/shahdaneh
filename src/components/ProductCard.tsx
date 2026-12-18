import React from 'react';
import { Heart, ShoppingCart, Star } from 'lucide-react';
import type { Product } from '../shared/types';
import { formatToman, toFaDigits } from '../utils/format';
import { HoneyJarIllustration } from './HoneyArtwork';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onOpenProduct: (slug: string) => void;
  onQuickAdd: (product: Product, variantId: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isWishlisted,
  onToggleWishlist,
  onOpenProduct,
  onQuickAdd,
}) => {
  const defaultVariant = product.variants.find((v) => v.weightGrams === 500) || product.variants[0];
  const activePrice = defaultVariant?.discountPrice || defaultVariant?.price || 0;
  const hasDiscount = Boolean(defaultVariant?.discountPrice && defaultVariant.discountPrice < defaultVariant.price);
  const inStock = (defaultVariant?.stockQty || 0) > 0;

  return (
    <article className="group bg-white rounded-2xl border border-[#EADFCE] overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* 4:3 Studio Image Area */}
      <div className="relative aspect-[4/3] bg-[#FAF6EE] p-3 flex items-center justify-center overflow-hidden">
        <button
          type="button"
          onClick={() => onOpenProduct(product.slug)}
          className="w-full h-full cursor-pointer focus-visible:outline-none"
          aria-label={product.name}
        >
          <HoneyJarIllustration artwork={product.artwork} className="transition-transform duration-300 group-hover:scale-[1.03]" />
        </button>

        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={isWishlisted ? 'حذف از علاقه‌مندی‌ها' : 'افزودن به علاقه‌مندی‌ها'}
          className={`absolute top-3 left-3 w-9 h-9 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
            isWishlisted
              ? 'bg-rose-50 border-rose-200 text-rose-600'
              : 'bg-white/90 border-[#EADFCE] text-[#786452] hover:text-rose-600'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-rose-600' : ''}`} />
        </button>
      </div>

      {/* Card Content */}
      <div className="p-4 flex flex-col flex-1 gap-2.5">
        <div className="flex items-center justify-between gap-2 text-xs text-[#786452]">
          <span>{product.categoryName}</span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Star className="w-3.5 h-3.5 fill-[#F4B41A] text-[#F4B41A]" />
            {toFaDigits(product.ratingAvg.toFixed(1))}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onOpenProduct(product.slug)}
          className="text-right font-bold text-[#2D1B0E] text-base leading-6 hover:text-[#B45309] transition-colors line-clamp-1 cursor-pointer"
        >
          {product.name}
        </button>

        <div className="text-xs text-[#786452]">
          وزن: <span className="font-medium text-[#4A3525]">{defaultVariant?.label}</span>
          {!inStock && <span className="mr-2 text-rose-600 font-semibold">· ناموجود</span>}
        </div>

        <div className="mt-auto pt-2 flex items-baseline justify-between gap-2">
          <div className="flex flex-col">
            {hasDiscount && (
              <span className="text-xs text-[#9A8571] line-through tabular-nums">
                {formatToman(defaultVariant.price)}
              </span>
            )}
            <span className="text-base font-extrabold text-[#2D1B0E] tabular-nums">
              {formatToman(activePrice)}
            </span>
          </div>
          {hasDiscount && (
            <span className="text-[11px] font-bold text-rose-600">
              تخفیف ویژه
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={!inStock || !defaultVariant}
          onClick={() => defaultVariant && onQuickAdd(product, defaultVariant.id)}
          className="mt-2 w-full h-10 rounded-xl bg-[#F4B41A] hover:bg-[#E09F0A] disabled:bg-stone-200 disabled:text-stone-400 text-[#2D1B0E] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ShoppingCart className="w-4 h-4" />
          <span>{inStock ? 'افزودن به سبد خرید' : 'ناموجود'}</span>
        </button>
      </div>
    </article>
  );
};
