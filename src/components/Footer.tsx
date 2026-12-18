import React from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import type { SiteSettings } from '../shared/types';
import type { AppRoute } from './Header';
import { ShahdanehLogo } from './HoneyArtwork';

interface FooterProps {
  settings: SiteSettings;
  onNavigate: (route: AppRoute) => void;
}

export const Footer: React.FC<FooterProps> = ({ settings, onNavigate }) => {
  return (
    <footer className="bg-[#3D2412] text-[#F5EFE6] mt-16 no-print">
      <div className="max-w-7xl mx-auto px-4 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {/* Column 1: Brand & Contact */}
        <div className="space-y-4">
          <ShahdanehLogo variant="light" />
          <p className="text-sm text-[#D8C7B2] leading-7">
            عرضه‌کننده بهترین و باکیفیت‌ترین عسل‌های طبیعی، ارگانیک و فرآورده‌های زنبور عسل مستقیم از زنبورستان‌های منتخب ایران.
          </p>
          <div className="space-y-2 text-xs text-[#E6D5BE] pt-1">
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#F4B41A] shrink-0" />
              <span className="tabular-nums">{settings.phone}</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#F4B41A] shrink-0" />
              <span>{settings.email}</span>
            </div>
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#F4B41A] shrink-0 mt-0.5" />
              <span>{settings.address}</span>
            </div>
          </div>
        </div>

        {/* Column 2: Quick Links */}
        <div>
          <h3 className="text-sm font-bold text-white mb-4">دسترسی سریع</h3>
          <ul className="space-y-2.5 text-sm text-[#D8C7B2]">
            <li>
              <button type="button" onClick={() => onNavigate('products')} className="hover:text-[#F4B41A] transition-colors cursor-pointer">
                فروشگاه و محصولات
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('about')} className="hover:text-[#F4B41A] transition-colors cursor-pointer">
                درباره شهدانه
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('contact')} className="hover:text-[#F4B41A] transition-colors cursor-pointer">
                تماس با ما
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('account')} className="hover:text-[#F4B41A] transition-colors cursor-pointer">
                پنل کاربری مشتری
              </button>
            </li>
          </ul>
        </div>

        {/* Column 3: Customer Services */}
        <div>
          <h3 className="text-sm font-bold text-white mb-4">خدمات مشتریان</h3>
          <ul className="space-y-2.5 text-sm text-[#D8C7B2]">
            <li>
              <button type="button" onClick={() => onNavigate('track_order')} className="hover:text-[#F4B41A] transition-colors cursor-pointer">
                پیگیری سفارش
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('faq')} className="hover:text-[#F4B41A] transition-colors cursor-pointer">
                سؤالات متداول
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('shipping_policy')} className="hover:text-[#F4B41A] transition-colors cursor-pointer">
                شرایط ارسال و بازگشت کالا
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('admin')} className="hover:text-[#F4B41A] transition-colors cursor-pointer">
                ورود به پنل مدیریت
              </button>
            </li>
          </ul>
        </div>

        {/* Column 4: Policies & Trust */}
        <div>
          <h3 className="text-sm font-bold text-white mb-4">قوانین و راهنمای خرید</h3>
          <ul className="space-y-2.5 text-sm text-[#D8C7B2]">
            <li>
              <button type="button" onClick={() => onNavigate('terms')} className="hover:text-[#F4B41A] transition-colors cursor-pointer">
                قوانین و مقررات استفاده
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-[#F4B41A] transition-colors cursor-pointer">
                حریم خصوصی کاربران
              </button>
            </li>
          </ul>
          <div className="mt-5 p-3.5 rounded-xl bg-[#2A180B] border border-[#5A3A20]">
            <p className="text-xs font-semibold text-[#F4B41A]">ضمانت ۷ روزه بازگشت وجه</p>
            <p className="text-[11px] text-[#D8C7B2] mt-1 leading-5">
              تمام محصولات شهدانه با برگه تضمین اصالت و آزمایش ساکارز عرضه می‌شوند.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Copyright Strip */}
      <div className="border-t border-[#52341C] bg-[#2A180B]">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#C6B299]">
          <p>© ۱۴۰۴ کلیه حقوق مادی و معنوی متعلق به فروشگاه اینترنتی شهدانه است.</p>
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => onNavigate('terms')} className="hover:text-white cursor-pointer">
              قوانین و مقررات
            </button>
            <span aria-hidden="true">|</span>
            <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-white cursor-pointer">
              حریم خصوصی
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
