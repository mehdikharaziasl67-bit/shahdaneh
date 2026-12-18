# راهنمای استقرار و نگهداری (DEPLOYMENT_GUIDE.md)

## ۱. پیش‌نیازهای سرور (Node.js / VPS با Docker یا PM2)
- Node.js 20 LTS یا 22 LTS
- PostgreSQL 16+
- Nginx به‌عنوان Reverse Proxy با گواهی SSL (Let's Encrypt / HTTPS اجباری)
- فضای ذخیره‌سازی سازگار با S3 (مانند MinIO یا سرویس‌های ابری S3)

## ۲. متغیرهای محیطی تولید (`.env`)
تمامی کلیدها باید صرفاً در محیط سرور تنظیم شوند:
- `DATABASE_URL`: رشته اتصال امن PostgreSQL با SSL
- `SESSION_SECRET`: رشته تصادفی حداقل ۶۴ کاراکتری
- `PAYMENT_PROVIDER` و `PAYMENT_MERCHANT_ID`: شناسه پذیرنده واقعی درگاه بانکی
- `SMS_PROVIDER` و `SMS_API_KEY`: کلید سرویس پیامک برای OTP
- `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`
- `APP_URL`: دامنه اصلی با `https://`

## ۳. مراحل Build و Migration
```bash
npm ci --omit=dev
npx prisma migrate deploy
npm run build
pm2 start ecosystem.config.cjs --env production
```

## ۴. بکاپ، مانیتورینگ و Rollback
- **پشتیبان‌گیری خودکار (Backup):** اجرای کران‌جاب روزانه `pg_dump --format=custom` همراه با انتقال رمزنگاری‌شده به باکت بکاپ S3 و نگهداری نسخه‌های ۱۴ روزه.
- **لاگ و پایش:** ثبت لاگ‌های ساختاریافته JSON (بدون ثبت رمز عبور یا توکن) و اتصال Endpoint سلامت `/api/health` به ابزارهای پایش.
- **روش Rollback:** نگهداری دو نسخه Build قبلی در سرور؛ در صورت بروز خطا پس از استقرار، بازگردانی فوری Symlink نسخه قبل، بررسی نیاز به Rollback اسکیما و راه‌اندازی مجدد سرویس با Zero-Downtime Reload.
