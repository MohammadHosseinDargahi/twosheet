# 💑 TwoSheet — دفتر دیجیتالی یک رابطه

یک Web App فارسی و راست‌چین برای دو نفر: قرارها و خاطره‌ها، گالری پولارویدی، گردونه‌ی
انتخاب تصادفی، تقویم جلالی، تایم‌لاین، نقشه‌ی خاطره‌ها، حال‌وهوای امروز دونفره و صندوقچه‌ی هدف‌ها.
رابط کاربری **دوزبانه** است: از ⚙️ تنظیمات یک‌کلیک بین فارسی (RTL) و English (LTR) جابه‌جا می‌شود.

📸 اسکرین‌شات‌ها: [`docs/screenshots/`](docs/screenshots/) · 🎤 متن پرزنت دوزبانه: [`docs/PRESENTATION.md`](docs/PRESENTATION.md)

## 📸 نماها / Screenshots

| داشبورد فارسی 🇮🇷 | English Dashboard 🇬🇧 |
|:---:|:---:|
| ![داشبورد فارسی](docs/screenshots/dashboard-fa.png) | ![English dashboard](docs/screenshots/dashboard-en.png) |

| گالری پولارویدی 📸 | نقشه‌ی خاطره‌ها 🗺️ |
|:---:|:---:|
| ![گالری پولارویدی](docs/screenshots/gallery-fa.png) | ![نقشه‌ی خاطره‌ها](docs/screenshots/map-fa.png) |

| گردونه‌ی شانس 🎡 |
|:---:|
| ![گردونه‌ی شانس](docs/screenshots/wheel-fa.png) |

**اولویت:** طراحی و حس‌وحال 🎨 ← قابلیت 🎯 ← کارایی ⚡
**هزینه:** صفر — در حالت پیش‌فرض همه‌چیز در مرورگر (localStorage) ذخیره می‌شود و
در صورت تمایل داده‌ها در Google Sheets ذخیره می‌شوند.

---

## 🚀 اجرای محلی (بدون هیچ نصب)

```powershell
# از داخل پوشه twosheet:
python -m http.server 8000
# بعد در مرورگر: http://localhost:8000
```

یا کافی است `index.html` را مستقیم در مرورگر باز کنید (برای Google Fonts و Tailwind
CDN به اینترنت نیاز است).

> اولین اجرا با داده‌ی نمونه پر می‌شود تا همه‌ی صفحه‌ها زنده دیده شوند.
> از ⚙️ تنظیمات می‌توانید اسم‌ها، تاریخ شروع رابطه و داده‌ها را تغییر دهید،
> JSON پشتیبان بگیرید/وارد کنید یا به داده‌ی نمونه برگردید.

---

## ☁️ اتصال به Google Sheets (اختیاری، رایگان)

1. یک فایل Google Sheets جدید بسازید (یا بگذارید اسکریپت خودش بسازد).
2. از منوی **Extensions ← Apps Script** کد `js/apps-script/Code.gs` را کامل جایگزین کنید.
3. تابع `setup` را یک‌بار اجرا کنید تا تب‌های زیر ساخته شوند:

   | تب | ستون‌ها |
   |---|---|
   | `Dates` | id, title, category, status, date, location, locationUrl, note, myRating, partnerRating, image, createdAt, lat, lng |
   | `Photos` | id, caption, dateId, image, createdAt |
   | `Goals` | id, title, percent, emoji |
   | `Moods` | date, me, partner |
   | `Settings` | key, value |
   | `Spins` | dateId, title, at |

4. **Deploy ← New deployment ← Web app**
   - Execute as: **Me**
   - Who has access: **Anyone** (برای استفاده‌ی دونفره؛ لینک را فقط با همسرتان به اشتراک بگذارید)
5. آدرس `.../exec` را در TwoSheet ← ⚙️ تنظیمات ← «آدرس Google Apps Script» بگذارید و ذخیره کنید.
   از این به بعد هر تغییری به Sheets فرستاده می‌شود و با دکمه‌ی **☁️ دریافت از سرور**
   می‌توانید روی دستگاه دیگر همگام کنید. عکس‌های آپلودشده (data URL) به‌صورت خودکار
   در پوشه‌ی `TwoSheet Photos` در Google Drive ذخیره و لینکشان در Sheet ثبت می‌شود.

> 💡 داخل خود برنامه (⚙️ تنظیمات ← «راهنمای فعال‌سازی Google Sheets») همین مراحل
> قدم‌به‌قدم نوشته شده و دکمه‌ی **📋 کپی کد Apps Script** هم هست، پس نیازی به بازکردن فایل‌ها نیست.
> اگر شیت قبلاً ساخته شده، فقط یک‌بار تابع `setup` را دوباره اجرا کنید تا ستون‌های جدید (lat/lng) اضافه شوند.
> فنی: چون Apps Script محدودیت CORS دارد، ارسال تغییرات با `no-cors` و دریافت با JSONP انجام می‌شود.

---

## 📁 ساختار پروژه

```
twosheet/
├── index.html              # رابط کاربری (هر ۵ نما + مودال‌ها) — RTL، Vazirmatn
├── css/
│   └── styles.css          # توکن‌های دقیق طراحی: رنگ، سایه، انیمیشن، موشنِ کاهش‌یافته
├── js/
│   ├── data.js             # دسته‌ها/وضعیت‌ها/حال‌وهواها + داده‌ی نمونه (seed)
│   ├── app.js              # منطق برنامه: روتینگ، داشبورد، فیلتر، گالری، گردونه، تقویم جلالی، تایم‌لاین، همگام‌سازی
│   └── apps-script/
│       └── Code.gs         # بک‌اند Google Apps Script (Sheets + Drive)
├── manifest.webmanifest    # PWA
└── sw.js                   # Service Worker (کش app-shell برای آفلاین)
```

## ✨ قابلیت‌ها

- **داشبورد:** کارت‌های آمار با شمارش متحرک، حال‌وهوای امروز دونفره + تحلیل ۷ روزه،
  هدف‌ها با نوار پیشرفت قابل ویرایش، پیشنهاد هوشمند بر اساس حال‌وهوا و فاصله از آخرین قرار،
  نمودار روند ماهانه (Chart.js)، خاطره‌های اخیر
- **قرارها:** جستجوی لحظه‌ای، فیلتر دسته/وضعیت/امتیاز/بازه‌ی تاریخ، مرتب‌سازی،
  کارت خاطره با امتیاز دونفره، افزودن/ویرایش/حذف (با تأیید)، حالت خالی و اسکلت بارگذاری
- **گالری:** پولاروید چرخیده با هاور «صاف‌شدن»، جستجو و مرتب‌سازی، لایت‌باکس،
  آپلود با درگ‌ودراپ (روی صفحه یا روی مودال) با فشرده‌سازی خودکار عکس
- **گردونه:** قرعه‌کشی از قرارهای رفته/برنامه‌ریزی‌شده/همه، انیمیشن ۵ ثانیه‌ای،
  افکت کانفتی، سابقه‌ی چرخش‌ها
- **تقویم و تایم‌لاین:** تقویم جلالی واقعی با نقطه‌ی وضعیت هر قرار، کلیک روی روز،
  و تایم‌لاین عمودی گروه‌بندی‌شده بر اساس ماه
- **نقشه‌ی خاطره‌ها:** نقشه‌ی OpenStreetMap (Leaflet) با پین ایموجی هر دسته و پاپ‌آپ
  جزئیات + مسیریابی؛ مختصات از نام مکان به‌صورت خودکار پیدا می‌شود (Nominatim) و
  برای مکان‌های ناموجود می‌توان دستی روی نقشه کلیک کرد. مختصات در همان Sheet ذخیره می‌شوند (`lat`/`lng`)
- **تنظیمات:** زبان رابط (فارسی ⇄ English با چرخش کامل RTL/LTR)، اسم‌ها، تاریخ شروع رابطه،
  اتصال Apps Script (با راهنمای قدم‌به‌قدم و دکمه‌ی کپی کد)، خروجی/ورودی JSON، ریست

## 🎨 سیستم طراحی

رنگ‌های دقیق سند: رز `#FF6B9D` به‌عنوان اصلی، آبی آسمانی `#0EA5E9` ثانویه،
پس‌زمینه‌های گرم `#FFF8F0`؛ فونت Vazirmatn (فارسی) + Inter؛ فاصله‌گذاری با واحد
۴px؛ انیمیشن‌ها ۱۵۰–۵۰۰ms با `ease-out`؛ همه‌ی حالت‌های هاور/فوکوس/فعال/غیرفعال؛
واکنش‌گرا (موبایل ← دسکتاپ) با ناوبری پایین در موبایل.

## 🌐 English (summary)

**TwoSheet** is a bilingual (Persian ⇄ English) digital journal web app for couples:
dates & memories with dual star ratings, a polaroid gallery, a spin-the-wheel picker,
a Jalali calendar + timeline, a Leaflet memory map, daily two-person moods with a
7-day trend, editable goals, and smart date suggestions. It runs entirely in the
browser (`localStorage`) and can optionally sync to **Google Sheets + Drive** via the
included Apps Script backend (`js/apps-script/Code.gs`) — completely free.

Quick start: open `index.html` (or `python -m http.server 8000`). Sheets setup:
in the app → ⚙️ Settings → “Google Sheets setup guide” → copy code → paste into
Apps Script → run `setup()` → deploy as Web App → paste the `/exec` URL back.
Switch language anytime in Settings → UI language (full RTL ⇄ LTR flip; your own
content stays untouched). See [`docs/PRESENTATION.md`](docs/PRESENTATION.md) for the
bilingual slide deck and screenshots.

## 🗺️ نقشه‌ی راه (نسخه‌های بعد)

یادداشت صوتی، حالت تعطیلات/سفر، «بازپخش خاطره» (امروزِ سال گذشته)،
و همگام‌سازی بلادرنگ کامل (الان: ارسال تغییرات + دریافت دستی با یک دکمه).
