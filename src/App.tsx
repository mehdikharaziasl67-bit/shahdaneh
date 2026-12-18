import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { CartItem, Category, FaqItem, Order, Product, SiteSettings, User } from './shared/types';
import { apiFetch, setAuthToken } from './utils/format';
import { Header, type AppRoute } from './components/Header';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { ProductsCatalogPage } from './pages/ProductsCatalogPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import {
  CartPage,
  CheckoutPage,
  OrderConfirmationPage,
  PaymentFailedPage,
} from './pages/CartCheckoutPages';
import {
  AboutPage,
  AuthPage,
  ContactPage,
  FaqPage,
  LegalPage,
  TrackOrderPage,
} from './pages/AuthAndInfoPages';
import { CustomerDashboardPage } from './pages/CustomerDashboardPage';
import { AdminPanelPage } from './pages/AdminPanelPage';

const DEFAULT_SETTINGS: SiteSettings = {
  storeName: 'شهدانه',
  shortDescription: 'فروشگاه تخصصی عسل طبیعی، ارگانیک و فرآورده‌های زنبور عسل',
  phone: '۰۲۱-۱۲۳۴۵۶۷۸',
  email: 'info@shahdaneh.ir',
  address: 'تهران، خیابان ولیعصر، نبش کوچه بهار، پلاک ۴۲',
  primaryColor: '#F4B41A',
  freeShippingThreshold: 1500000,
  baseShippingCost: 65000,
  paymentProvider: 'sandbox',
  paymentSandboxMode: true,
  smsProvider: 'sandbox',
  shippingProvider: 'sandbox',
  newsletterEnabled: true,
};

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => {
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
      return 'admin';
    }
    return 'home';
  });
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedProductSlug, setSelectedProductSlug] = useState<string>('authentic-forest-honey');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [banners, setBanners] = useState<
    { id: string; title: string; subtitle: string; ctaText: string; ctaTarget: string; position: 'HERO' | 'PROMO'; isActive: boolean }[]
  >([]);
  const [adminSetupStatus, setAdminSetupStatus] = useState({ hasEnvPasscode: false, isClaimed: false });

  const [user, setUser] = useState<User | null>(null);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('shahdaneh_cart');
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('shahdaneh_wishlist');
      return saved ? (JSON.parse(saved) as string[]) : ['prod-1', 'prod-2'];
    } catch {
      return ['prod-1', 'prod-2'];
    }
  });
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number } | null>(null);
  const [lastOrder, setLastOrder] = useState<Order | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const loadStorefront = async () => {
    try {
      const [boot, prodRes] = await Promise.all([
        apiFetch<{
          settings: SiteSettings;
          categories: Category[];
          banners: typeof banners;
          faqs: FaqItem[];
          adminSetupStatus: { hasEnvPasscode: boolean; isClaimed: boolean };
        }>('/api/storefront/bootstrap'),
        apiFetch<{ products: Product[] }>('/api/products'),
      ]);
      setSettings(boot.settings);
      setCategories(boot.categories);
      setBanners(boot.banners);
      setFaqs(boot.faqs);
      setAdminSetupStatus(boot.adminSetupStatus);
      setProducts(prodRes.products);
    } catch {
      // handled silently
    }
  };

  useEffect(() => {
    loadStorefront();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('shahdaneh_cart', JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('shahdaneh_wishlist', JSON.stringify(wishlistIds));
    } catch {
      // ignore
    }
  }, [wishlistIds]);

  const navigate = (next: AppRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategory = (slug: string) => {
    setSelectedCategory(slug);
    setSearchQuery('');
    navigate('products');
  };

  const handleOpenProduct = (slug: string) => {
    setSelectedProductSlug(slug);
    navigate('product_detail');
  };

  const handleAddToCart = (product: Product, variantId: string, qty = 1) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id && i.variantId === variantId);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + qty };
        return copy;
      }
      return [...prev, { productId: product.id, variantId, quantity: qty }];
    });
    showToast(`«${product.name}» به سبد خرید اضافه شد.`);
  };

  const handleUpdateCartQty = (productId: string, variantId: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => !(i.productId === productId && i.variantId === variantId)));
      return;
    }
    setCart((prev) =>
      prev.map((i) => (i.productId === productId && i.variantId === variantId ? { ...i, quantity: qty } : i))
    );
  };

  const handleRemoveCartItem = (productId: string, variantId: string) => {
    setCart((prev) => prev.filter((i) => !(i.productId === productId && i.variantId === variantId)));
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const handleSearchSubmit = (q: string) => {
    setSearchQuery(q);
    setSelectedCategory('all');
    navigate('products');
  };

  const handleLogout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setAuthToken(null);
    setUser(null);
    navigate('home');
  };

  const totalCartItems = cart.reduce((sum, i) => sum + i.quantity, 0);

  if (route === 'admin') {
    return (
      <AdminPanelPage
        user={user}
        categories={categories}
        adminSetupStatus={adminSetupStatus}
        onAuthSuccess={(u) => setUser(u)}
        onSettingsUpdated={(s) => setSettings(s)}
        onProductsChanged={loadStorefront}
        onBackToStore={() => navigate('home')}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2]">
      <Header
        currentRoute={route}
        onNavigate={navigate}
        cartCount={totalCartItems}
        searchQuery={searchQuery}
        onSearchSubmit={handleSearchSubmit}
        user={user}
        settings={settings}
      />

      <main className="flex-1">
        {route === 'home' && (
          <HomePage
            categories={categories}
            products={products}
            banners={banners}
            settings={settings}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            onNavigate={navigate}
            onSelectCategory={handleSelectCategory}
            onOpenProduct={handleOpenProduct}
            onQuickAdd={(p, v) => handleAddToCart(p, v, 1)}
          />
        )}

        {route === 'products' && (
          <ProductsCatalogPage
            products={products}
            categories={categories}
            selectedCategory={selectedCategory}
            searchQuery={searchQuery}
            wishlistIds={wishlistIds}
            onSelectCategory={setSelectedCategory}
            onToggleWishlist={handleToggleWishlist}
            onOpenProduct={handleOpenProduct}
            onQuickAdd={(p, v) => handleAddToCart(p, v, 1)}
            onClearSearch={() => setSearchQuery('')}
          />
        )}

        {route === 'product_detail' && (
          <ProductDetailPage
            slug={selectedProductSlug}
            user={user}
            isWishlisted={wishlistIds.includes(
              products.find((p) => p.slug === selectedProductSlug)?.id || ''
            )}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={handleAddToCart}
            onBackToCatalog={() => navigate('products')}
            onRequireAuth={() => navigate('auth')}
          />
        )}

        {route === 'cart' && (
          <CartPage
            cart={cart}
            products={products}
            settings={settings}
            appliedCoupon={appliedCoupon}
            onUpdateQty={handleUpdateCartQty}
            onRemoveItem={handleRemoveCartItem}
            onApplyCoupon={setAppliedCoupon}
            onNavigate={navigate}
          />
        )}

        {route === 'checkout' && (
          <CheckoutPage
            cart={cart}
            products={products}
            user={user}
            appliedCoupon={appliedCoupon}
            onOrderSuccess={(ord) => {
              setLastOrder(ord);
              setCart([]);
              setAppliedCoupon(null);
              loadStorefront();
              navigate('order_confirmation');
            }}
            onOrderFailed={(ord) => {
              setLastOrder(ord);
              navigate('payment_failed');
            }}
            onNavigate={navigate}
          />
        )}

        {route === 'order_confirmation' && lastOrder && (
          <OrderConfirmationPage order={lastOrder} onNavigate={navigate} />
        )}

        {route === 'payment_failed' && (
          <PaymentFailedPage
            order={lastOrder}
            onRetryCheckout={() => navigate('checkout')}
            onNavigate={navigate}
          />
        )}

        {route === 'auth' && (
          <AuthPage
            onAuthSuccess={(u) => {
              setUser(u);
              navigate(u.role === 'customer' ? 'account' : 'admin');
            }}
            onNavigate={navigate}
          />
        )}

        {route === 'account' && (
          user ? (
            <CustomerDashboardPage
              user={user}
              products={products}
              wishlistIds={wishlistIds}
              onToggleWishlist={handleToggleWishlist}
              onQuickAdd={(p, v) => handleAddToCart(p, v, 1)}
              onOpenProduct={handleOpenProduct}
              onUserUpdated={(u) => setUser(u)}
              onLogout={handleLogout}
            />
          ) : (
            <AuthPage
              onAuthSuccess={(u) => {
                setUser(u);
                navigate('account');
              }}
              onNavigate={navigate}
            />
          )
        )}

        {route === 'about' && <AboutPage />}
        {route === 'faq' && <FaqPage faqs={faqs} />}
        {route === 'contact' && <ContactPage settings={settings} />}
        {route === 'terms' && <LegalPage kind="terms" />}
        {route === 'privacy' && <LegalPage kind="privacy" />}
        {route === 'shipping_policy' && <LegalPage kind="shipping_policy" />}
        {route === 'track_order' && <TrackOrderPage />}
      </main>

      <Footer settings={settings} onNavigate={navigate} />

      {/* Subtle Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 left-5 z-50 bg-[#3D2412] text-white px-4 py-3 rounded-2xl shadow-lg flex items-center gap-2.5 text-sm font-semibold no-print">
          <CheckCircle2 className="w-4 h-4 text-[#F4B41A] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
