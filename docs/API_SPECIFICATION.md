# مستندات APIهای سمت سرور (API_SPECIFICATION.md)

تمام مسیرهای API با prefix `/api` پیاده‌سازی شده و ورودی‌ها با **Zod** اعتبارسنجی می‌شوند. خطاها با ساختار یکنواخت `{ error: string, code: string, details?: unknown }` بازگردانده می‌شوند.

## ۱. احراز هویت (`/api/auth`)
- **`POST /api/auth/otp/request`**: دریافت `{ mobile }` (الگوی `09xxxxxxxxx`)، اعمال Rate Limit، تولید کد ۵ رقمی و ارسال از طریق `SmsAdapter`. خروجی: `{ success, expiresInSec }`.
- **`POST /api/auth/otp/verify`**: دریافت `{ mobile, code, fullName? }`، بررسی تاریخ انقضا و تعداد تلاش، صدور توکن Bearer / نشست امن.
- **`POST /api/auth/login`**: ورود با `{ identifier (mobile|email), password }`، بررسی هش `scrypt` با `timingSafeEqual`.
- **`POST /api/auth/register`**: ثبت‌نام مشتری جدید با `{ fullName, mobile, email?, password }`.
- **`GET /api/auth/me`**: نیاز به نشست معتبر؛ بازگرداندن پروفایل و نقش کاربر.
- **`POST /api/auth/logout`**: ابطال توکن نشست در سرور.

## ۲. فروشگاه، محصولات و دسته‌بندی‌ها
- **`GET /api/products`**: فیلترهای `?category=`, `?honeyType=`, `?weight=`, `?minPrice=`, `?maxPrice=`, `?q=`, `?sort=bestseller|newest|price_asc|price_desc`, `?page=`.
- **`GET /api/products/:slug`**: جزئیات کامل محصول، واریانت‌ها، مشخصات فنی و نظرات تاییدشده.
- **`GET /api/categories`**: لیست دسته‌بندی‌های فعال به همراه تعداد محصول.
- **`GET /api/reviews` & `POST /api/reviews`**: ثبت نظر جدید (نیازمند ورود)؛ انتشار پس از تایید مدیر.

## ۳. سبد خرید، کد تخفیف و سفارش‌ها
- **`POST /api/coupons/validate`**: ورودی `{ code, subtotal }` — بررسی فعال بودن، تاریخ انقضا، حداقل سبد خرید و سقف استفاده؛ خروجی مبلغ تخفیف محاسبه‌شده.
- **`GET /api/orders`**: فهرست سفارش‌های کاربر احراز هویت شده (مالکیت بررسی می‌شود).
- **`GET /api/orders/:orderNumber`**: جزئیات و فاکتور سفارش (فقط برای مالک سفارش یا مدیر مجاز).
- **`POST /api/orders`**: ایجاد سفارش در وضعیت `PENDING_PAYMENT` با بررسی موجودی اتمیک و محاسبه قیمت سمت سرور؛ ورودی `{ items, addressId | addressSnapshot, shippingMethod, paymentMethod, couponCode? }`.
- **`GET /api/orders/track?orderNumber=&mobile=`**: پیگیری عمومی سفارش با تطبیق شماره سفارش و موبایل.

## ۴. پرداخت ماژولار (`/api/payments`)
- **`POST /api/payments/initiate`**: ایجاد درخواست پرداخت برای `orderId` (تعلق سفارش به کاربر بررسی می‌شود) و دریافت لینک انتقال امن به درگاه.
- **`POST /api/payments/verify`**: دریافت `authority` و تایید سمت سرور؛ کسر قطعی موجودی، ثبت `refId` یکتا، تغییر وضعیت سفارش به `PAID` و جلوگیری از Double-Spending.

## ۵. آدرس‌ها و حساب مشتری (`/api/addresses`, `/api/customer`)
- **`GET / POST / PUT / DELETE /api/addresses`**: مدیریت آدرس‌های تحویل متعلق به کاربر جاری.
- **`PUT /api/customer/profile`**: ویرایش نام، ایمیل و مدیریت شماره‌تماس.

## ۶. پنل مدیریت (`/api/admin`) — نیازمند نقش مدیریتی
- **`GET /api/admin/overview`**: شاخص‌های KPI، نمودار ۱۲ ماهه، توزیع وضعیت سفارش‌ها و آخرین سفارش‌ها.
- **`GET / POST / PUT / DELETE /api/admin/products`**: مدیریت کامل محصولات و واریانت‌ها.
- **`GET / PATCH /api/admin/orders`**: فهرست سفارش‌ها و به‌روزرسانی وضعیت سفارش و کد رهگیری.
- **`GET / PATCH /api/admin/customers`**: فهرست مشتریان و تغییر وضعیت فعال/مسدود.
- **`GET / POST / PUT / DELETE /api/admin/coupons`**: مدیریت کدهای تخفیف.
- **`GET / PATCH / DELETE /api/admin/reviews`**: تایید یا رد نظرات مشتریان.
- **`GET /api/admin/reports`**: گزارش فروش با بازه زمانی و خروجی ساختاریافته برای اکسل.
- **`GET / PUT /api/admin/settings`**: خواندن و ذخیره تنظیمات عمومی، پرداخت، ارسال و پیامک.
- **`GET / POST / PUT / DELETE /api/admin/content`**: مدیریت صفحات، بلاگ، بنرها، سوالات متداول و پیام‌های تماس.
- **`GET /api/admin/audit-logs`**: مشاهده لاگ فعالیت مدیران.
