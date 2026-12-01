# آرشیو موسیقی Mehrad Hidden

این نسخه بر اساس فایل اصلی `hidden_music.rar` اصلاح شده است.

## اجرا

1. ZIP را استخراج کن.
2. `index.html` را باز کن؛ فایل `data.js` اطلاعات آرشیو را بدون نیاز به `fetch()` بارگذاری می‌کند.
3. اگر ترجیح می‌دهی با وب‌سرور محلی اجرا کنی، در PowerShell داخل پوشه پروژه بزن:

```powershell
py -m http.server 5500
```

سپس `http://localhost:5500` را باز کن.

## ساختار کاتالوگ

- ۷۸ ترک از آرایه اصلی `script.js` فایل ارسالی، به‌علاوه تک‌آهنگ جدید «Be Yadet / به یادت»، در آرشیو صفحه اصلی قرار دارد.
- ترک‌های ۹ آلبوم فقط در صفحه اختصاصی همان آلبوم هستند و در آرشیو صفحه اصلی تکرار نمی‌شوند.
- مجموع ترک‌های ثبت‌شده در صفحات آلبوم: ۸۶.
- تمام ۷۹ ورودی آرشیو لینک صوتی دارند؛ لینک‌ها به میزبان‌های خارجی وابسته‌اند و دسترسی آن‌ها ممکن است در آینده تغییر کند.
- «Tabestoon» و «Tabstoon Kotahe» در فایل اصلی به یک فایل MP3 اشاره می‌کنند؛ هر دو عنوان منبع حفظ شده‌اند.
- آلبوم Pizza با همکاری Mehrad Hidden و Shayea ثبت شده و هر شش ترک همین اعتبار هنری را نشان می‌دهند.

## فایل‌های مهم

- `index.html` — صفحه اصلی
- `styles.css` — طراحی واکنش‌گرا
- `app.js` — منطق آرشیو و پخش‌کننده
- `data.json` — داده‌های قابل ویرایش
- `data.js` — داده‌های آماده بارگذاری مستقیم در مرورگر
- `pages/` — ۹ صفحه آلبوم
- `images/` — تصاویر و کاورها
- `catalog-report.md` — گزارش اصلاحات و منبع داده‌ها

## نکته درباره پخش

پلیر از لینک‌های مستقیم MP3 استفاده می‌کند. اگر یک میزبان خارجی از دسترس خارج شود یا درخواست پخش را مسدود کند، همان لینک ممکن است کار نکند؛ برای چنین موردی باید لینک سالم جایگزین شود.


## Updates (2026-11-26)

- Added missing recent releases and archive singles; see `catalog-report.md` for the full list and source notes.
- `Be Yadet` is shown in Latin transliteration with a 4:29 duration.
- Archive and album rows are clickable across the full row. The play symbol is centered in its circular frame.
- Closing the player clears the audio source and resets the player state.
- Metadata-only releases without a verified direct MP3 URL remain listed but cannot be played by the built-in HTML audio player until a valid audio source is supplied.
