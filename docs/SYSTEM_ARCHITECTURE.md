# معماری سیستم (SYSTEM_ARCHITECTURE.md)

## ۱. معماری هدف برای پیاده‌سازی نهایی (Next.js App Router)
```text
shahdaneh-store/
├── src/
│   ├── app/
│   │   ├── (storefront)/        # صفحات عمومی فروشگاه با SSR/ISR برای سئو
│   │   ├── (auth)/              # ورود، ثبت‌نام، تایید OTP
│   │   ├── account/             # پنل اختصاصی مشتری (محافظت‌شده)
│   │   ├── admin/               # پنل مدیریت فروشگاه (محافظت‌شده با RBAC)
│   │   └── api/                 # Route Handlers سمت سرور با Zod
│   ├── modules/
│   │   ├── auth/                # مدیریت نشست، OTP، نقش‌ها و دسترسی‌ها
│   │   ├── catalog/             # محصولات، دسته‌بندی‌ها، تنوع وزن، موجودی
│   │   ├── cart-checkout/       # سبد خرید، کوپن، محاسبه ارسال و ایجاد سفارش
│   │   ├── payment/             # PaymentAdapter Interface + پیاده‌سازی درگاه‌ها
│   │   ├── shipping/            # ShippingAdapter Interface + تعرفه‌گذاری
│   │   ├── sms/                 # SmsAdapter Interface + ارسال OTP و پیامک وضعیت
│   │   └── storage/             # S3-Compatible Media Uploader (Presigned URLs)
│   ├── lib/
│   │   ├── prisma.ts            # کلاینت Prisma با Singleton در توسعه
│   │   ├── rate-limit.ts        # محدودکننده نرخ درخواست (Redis / In-Memory)
│   │   └── validators/          # اسکیمای مشترک Zod
│   └── components/              # کامپوننت‌های مشترک UI (Storefront + Admin)
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
└── docs/                        # ۱۲ سند مرجع مهندسی
```

## ۲. جریان داده و مرزهای اعتماد (Trust Boundaries)
1. **عدم اعتماد به قیمت کلاینت:** در زمان تسویه حساب، کلاینت فقط شناسه‌های `variantId` و `quantity` و `couponCode` را ارسال می‌کند. محاسبه قیمت واحد، تخفیف، هزینه ارسال و جمع کل منحصراً در سرور از پایگاه داده استعلام و قفل می‌شود.
2. **سفارش پیش از پرداخت (Order-First Pattern):** ابتدا رکورد `orders` در وضعیت `PENDING_PAYMENT` و با Snapshot کامل قیمت و نام محصول ایجاد می‌شود، سپس `payments` ایجاد و کاربر به درگاه هدایت می‌شود.
3. **بازگشت از درگاه (Callback Verification):** تایید نهایی تراکنش صرفاً از طریق درخواست Server-to-Server به آداپتور درگاه و کنترل یکتایی `refId` (Idempotency) انجام می‌شود.

## ۳. معماری آداپتورهای ماژولار
- **`PaymentAdapter`:** متدهای `initiatePayment(order)` و `verifyPayment(payload)` با انتخاب ارائه‌دهنده از `process.env.PAYMENT_PROVIDER`.
- **`SmsAdapter`:** متدهای `sendOtp(mobile, code)` و `sendOrderNotification(mobile, template, params)` با کلید از `process.env.SMS_API_KEY`.
- **`ShippingAdapter`:** متدهای `calculateRates(city, weightGrams, subtotal)` و `createShipment(order)`.
- **`StorageAdapter`:** آپلود امن تصاویر با بررسی MIME Type واقعی (Magic Bytes)، محدودیت حجم (۲ مگابایت) و ذخیره در S3 سازگار با `S3_ENDPOINT`.
