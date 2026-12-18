# طراحی پایگاه داده PostgreSQL (DATABASE_SCHEMA.md)

## ۱. اصول طراحی اسکیما
- موتور هدف: **PostgreSQL 16+** با **Prisma ORM**.
- مبالغ مالی با نوع `BIGINT` (به تومان) یا `INTEGER` بدون ممیز شناور برای جلوگیری از خطای گردکردن ذخیره می‌شوند.
- تمامی اقلام سفارش (`order_items`) و آدرس ارسال در لحظه ثبت سفارش به صورت **Snapshot** ذخیره می‌شوند تا تغییر قیمت یا حذف محصول در آینده سوابق مالی را مخدوش نکند.

## ۲. جداول اصلی و ارتباطات (۲۳ جدول استاندارد)

### الف) احراز هویت و دسترسی (RBAC)
1. **`users`**: `id (uuid PK)`, `full_name`, `mobile (unique, indexed)`, `email (unique nullable)`, `password_hash (nullable)`, `role_id (FK -> roles.id)`, `is_active`, `mobile_verified_at`, `created_at`, `updated_at`
2. **`roles`**: `id (PK)`, `name (unique: customer, support, content_editor, store_manager, super_admin)`, `title_fa`
3. **`permissions`**: `id (PK)`, `code (unique: products.write, orders.manage, reports.view, ...)`, `description`
4. **`role_permissions`** (جدول رابط N:M): `role_id`, `permission_id`
5. **`addresses`**: `id (PK)`, `user_id (FK -> users.id)`, `title`, `recipient_name`, `recipient_mobile`, `province`, `city`, `postal_code`, `address_line`, `is_default`

### ب) کاتالوگ و انبار
6. **`categories`**: `id (PK)`, `parent_id (self FK nullable)`, `name`, `slug (unique)`, `description`, `image_url`, `sort_order`, `is_active`
7. **`products`**: `id (PK)`, `category_id (FK -> categories.id)`, `name`, `slug (unique)`, `short_description`, `description`, `honey_type`, `harvest_region`, `harvest_year`, `sucrose_percent`, `moisture_percent`, `is_published`, `is_featured`, `rating_avg`, `review_count`, `created_at`
8. **`product_images`**: `id (PK)`, `product_id (FK -> products.id)`, `url`, `alt_text`, `sort_order`, `is_primary`
9. **`product_variants`**: `id (PK)`, `product_id (FK -> products.id)`, `sku (unique)`, `weight_grams`, `label (e.g. ۵۰۰ گرم)`, `price`, `discount_price (nullable)`, `stock_qty`, `is_active`

### ج) سبد خرید، سفارش، پرداخت و ارسال
10. **`carts`**: `id (PK)`, `user_id (FK nullable)`, `guest_token (unique nullable)`, `coupon_code (nullable)`, `updated_at`
11. **`cart_items`**: `id (PK)`, `cart_id (FK)`, `variant_id (FK -> product_variants.id)`, `quantity` — محدودیت یکتایی `(cart_id, variant_id)`
12. **`orders`**: `id (PK)`, `order_number (unique, indexed e.g. #1025)`, `user_id (FK -> users.id)`, `subtotal_amount`, `discount_amount`, `shipping_amount`, `total_amount`, `coupon_code_snapshot`, `shipping_method`, `shipping_address_snapshot (jsonb)`, `status (PENDING_PAYMENT, PAID, PROCESSING, SHIPPED, DELIVERED, CANCELLED, REFUNDED)`, `payment_status (UNPAID, PENDING, PAID, FAILED, REFUNDED)`, `notes`, `created_at`
13. **`order_items`**: `id (PK)`, `order_id (FK -> orders.id)`, `product_id`, `variant_id`, `product_name_snapshot`, `variant_label_snapshot`, `unit_price_snapshot`, `quantity`, `line_total`
14. **`payments`**: `id (PK)`, `order_id (FK -> orders.id)`, `provider`, `authority_token (indexed)`, `ref_id (unique nullable)`, `amount`, `status (INITIATED, VERIFIED, FAILED)`, `raw_gateway_meta (jsonb)`, `paid_at`, `created_at`
15. **`shipments`**: `id (PK)`, `order_id (FK unique -> orders.id)`, `carrier`, `tracking_code (indexed)`, `shipped_at`, `delivered_at`, `status`

### د) تخفیف، نظرات، اعلان‌ها و محتوا
16. **`coupons`**: `id (PK)`, `code (unique)`, `type (PERCENT | FIXED)`, `value`, `min_order_amount`, `max_discount_amount`, `usage_limit`, `used_count`, `starts_at`, `expires_at`, `is_active`
17. **`coupon_usages`**: `id (PK)`, `coupon_id (FK)`, `user_id (FK)`, `order_id (FK)`, `used_at`
18. **`reviews`**: `id (PK)`, `product_id (FK)`, `user_id (FK)`, `rating (1..5)`, `comment`, `is_approved`, `created_at`
19. **`notifications`**: `id (PK)`, `user_id (FK nullable)`, `channel (SMS | EMAIL | IN_APP)`, `title`, `body`, `is_read`, `created_at`
20. **`settings`**: `key (PK)`, `value (jsonb)`, `group (general | theme | payment | sms | shipping)`, `updated_at`
21. **`banners`**: `id (PK)`, `title`, `subtitle`, `cta_text`, `cta_link`, `image_url`, `position (HERO | PROMO)`, `sort_order`, `is_active`
22. **`pages`**: `id (PK)`, `title`, `slug (unique)`, `content_html_sanitized`, `meta_title`, `meta_description`, `is_active`
23. **`blog_posts`**: `id (PK)`, `title`, `slug (unique)`, `excerpt`, `content`, `cover_url`, `author_id (FK)`, `is_published`, `published_at`
24. **`admin_activity_logs`**: `id (PK)`, `admin_id (FK -> users.id)`, `action`, `entity_type`, `entity_id`, `metadata (jsonb)`, `ip_address`, `created_at`

## ۳. ایندکس‌های کلیدی
- ایندکس ترکیبی روی `products (is_published, category_id, created_at DESC)` برای صفحه‌بندی سریع فروشگاه.
- ایندکس روی `orders (user_id, created_at DESC)` و `orders (status, created_at DESC)` برای پنل مشتری و ادمین.
- ایندکس یکتا روی `payments (authority_token)` و `payments (ref_id)` برای جلوگیری از تایید تکراری تراکنش.
