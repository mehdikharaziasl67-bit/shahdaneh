import React, { useState } from 'react';
import { Menu, Search, ShieldCheck, ShoppingCart, User, X } from 'lucide-react';
import type { SiteSettings, User as UserType } from '../shared/types';
import { toFaDigits } from '../utils/format';
import { ShahdanehLogo } from './HoneyArtwork';

export type AppRoute =
  | 'home'
  | 'products'
  | 'product_detail'
  | 'cart'
  | 'checkout'
  | 'order_confirmation'
  | 'payment_failed'
  | 'auth'
  | 'account'
  | 'admin'
  | 'about'
  | 'contact'
  | 'faq'
  | 'terms'
  | 'privacy'
  | 'shipping_policy'
  | 'track_order';

interface HeaderProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute, param?: string) => void;
  cartCount: number;
  searchQuery: string;
  onSearchSubmit: (q: string) => void;
  user: UserType | null;
  settings: SiteSettings;
}

export const Header: React.FC<HeaderProps> = ({
  currentRoute,
  onNavigate,
  cartCount,
  searchQuery,
  onSearchSubmit,
  user,
  settings,
}) => {
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { label: string; route: AppRoute }[] = [
    { label: 'صفحه اصلی', route: 'home' },
    { label: 'محصولات', route: 'products' },
    { label: 'درباره ما', route: 'about' },
    { label: 'سؤالات متداول', route: 'faq' },
    { label: 'تماس با ما', route: 'contact' },
  ];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(localSearch);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#EADFCE] no-print">
      {/* Slim Top Trust Bar */}
      <div className="bg-[#3D2412] text-[#F5EFE6] text-[11px] sm:text-xs">
        <div className="max-w-7xl mx-auto px-4 h-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto whitespace-nowrap">
            <span>ارسال سریع به سراسر کشور</span>
            <span aria-hidden="true" className="text-[#8C6E52]">·</span>
            <span>تضمین کیفیت و اصالت کالا</span>
            <span aria-hidden="true" className="hidden sm:inline text-[#8C6E52]">·</span>
            <span className="hidden sm:inline">پشتیبانی ۲۴ ساعته ({settings.phone})</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="inline-flex items-center gap-1.5 text-[#FCD34D] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>پنل مدیریت</span>
          </button>
        </div>
      </div>

      {/* Main 3-Zone Header */}
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Right (RTL Start): Mobile Hamburger + Brand */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-lg text-[#3D2412] hover:bg-[#FAF7F2] min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="منوی ناوبری"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-right cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4B41A] rounded-lg"
          >
            <ShahdanehLogo />
          </button>
        </div>

        {/* Center: Clean Single-Line Nav Links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#5A4431]">
          {navItems.map((item) => {
            const active = currentRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => onNavigate(item.route)}
                className={`whitespace-nowrap shrink-0 py-1.5 transition-colors cursor-pointer border-b-2 ${
                  active
                    ? 'text-[#2D1B0E] font-bold border-[#F4B41A]'
                    : 'border-transparent hover:text-[#2D1B0E] hover:border-[#EADFCE]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Left (RTL End): Search + Account + Cart */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <form onSubmit={handleSearch} className="hidden md:flex items-center relative w-52 xl:w-64">
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="جستجو در محصولات..."
              className="w-full h-10 pr-3.5 pl-9 rounded-lg bg-[#FAF7F2] border border-[#EADFCE] text-sm text-[#2D1B0E] placeholder:text-[#9A8571] focus:outline-none focus:border-[#F4B41A] focus:bg-white transition-colors"
            />
            <button
              type="submit"
              aria-label="جستجو"
              className="absolute left-2.5 text-[#786452] hover:text-[#2D1B0E] cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>

          <button
            type="button"
            onClick={() => onNavigate(user ? 'account' : 'auth')}
            className="inline-flex items-center gap-2 h-10 px-3 rounded-lg border border-[#EADFCE] bg-white hover:bg-[#FAF7F2] text-sm font-medium text-[#2D1B0E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <User className="w-4 h-4 text-[#8C5A2B]" />
            <span className="hidden sm:inline max-w-[110px] truncate">
              {user ? user.fullName : 'ورود / ثبت‌نام'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('cart')}
            aria-label="سبد خرید"
            className="relative inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-lg bg-[#F4B41A] hover:bg-[#E09F0A] text-[#2D1B0E] font-bold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4" />
            <span className="hidden sm:inline">سبد خرید</span>
            {cartCount > 0 && (
              <span className="tabular-nums min-w-[20px] h-5 px-1 rounded-full bg-[#3D2412] text-white text-[11px] font-bold flex items-center justify-center">
                {toFaDigits(cartCount)}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#EADFCE] bg-white px-4 py-4 space-y-3">
          <form onSubmit={handleSearch} className="relative">
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="جستجوی عسل طبیعی..."
              className="w-full h-11 pr-3.5 pl-10 rounded-lg bg-[#FAF7F2] border border-[#EADFCE] text-sm"
            />
            <button type="submit" aria-label="جستجو" className="absolute left-3 top-3 text-[#786452]">
              <Search className="w-5 h-5" />
            </button>
          </form>
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.route}
                type="button"
                onClick={() => {
                  onNavigate(item.route);
                  setMobileMenuOpen(false);
                }}
                className={`text-right px-3 py-2.5 rounded-lg text-sm font-medium min-h-[44px] ${
                  currentRoute === item.route ? 'bg-[#F4B41A]/20 text-[#2D1B0E] font-bold' : 'text-[#5A4431]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                onNavigate('track_order');
                setMobileMenuOpen(false);
              }}
              className="text-right px-3 py-2.5 rounded-lg text-sm font-medium text-[#5A4431] min-h-[44px]"
            >
              پیگیری سفارش
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
