# 💑 TwoSheet — پرزنت / Presentation

> نسخه‌ی فارسی و English در یک سند — برای اسلایدها می‌توانید از همین تیترها و اسکرین‌شات‌ها استفاده کنید.
> Persian & English in one doc — use the headings and screenshots directly as slides.

---

# 🇮🇷 فارسی

## اسلاید ۱ — ایده: «دفتر دیجیتالی یک رابطه»
- دو نفر، یک دفتر مشترک دیجیتال برای خاطره‌ها، قرارها و حال‌وهوای هر روز
- **اولویت اول: زیبایی و حس** 🎨 ← قابلیت 🎯 ← کارایی ⚡
- کاملاً رایگان: Google Sheets + Google Drive، بدون سرور و بدون هزینه‌ی ماهانه
- فارسی RTL با فونت وزیرمتن — و یک کلیک تا English کامل (LTR)

## اسلاید ۲ — داشبورد: «امروزِ ما چطوره؟»
![داشبورد فارسی](screenshots/dashboard-fa.png)
- شمارش روزهای باهم‌بودن، آمار قرارها و فیلم‌ها (انیمیشن شمارش)
- حال‌وهوای امروز هر دو نفر + نمودار ترند ۷ روزه‌ی احساسات
- صندوقچه‌ی هدف‌ها با نوار پیشرفت قابل ویرایش
- **پیشنهاد هوشمند:** اگر یکی خسته است قرار آرام پیشنهاد می‌شود؛ اگر ۲۱ روز قرار نرفتیم، جای تازه پیشنهاد می‌شود؛ نزدیک صدمین روز، ایده‌ی جشن

## اسلاید ۳ — قرارها و خاطره‌ها
- کارت خاطره: عکس کاور، دسته، وضعیت (بریم 🎯 / رفتیم ✅ / در حال 🔄 / فعلاً نه ⏸️)، امتیاز ستاره‌ای هر دو نفر، یادداشت
- جستجوی لحظه‌ای + فیلتر دسته/وضعیت/امتیاز/بازه‌ی تاریخ + مرتب‌سازی
- افزودن/ویرایش/حذف با فرم کامل روی موبایل و دسکتاپ

## اسلاید ۴ — گالری پولارویدی 📸
![گالری](screenshots/gallery-fa.png)
- پولارویدهای چرخیده که با هاور «صاف» می‌شوند — حس نوستالژیک واقعی
- آپلود با درگ‌ودراپ (روی کل صفحه)، فشرده‌سازی خودکار عکس، اتصال عکس به قرار، لایت‌باکس

## اسلاید ۵ — گردونه‌ی شانس 🎡
![گردونه](screenshots/wheel-fa.png)
- «نمی‌دونیم کجا بریم؟» — چرخش ۵ ثانیه‌ای بین قرارهای رفته یا برنامه‌ریزی‌شده
- افکت کانفتی، کارت نتیجه با امتیازها و دکمه‌های نقشه/عکس/ویرایش، سابقه‌ی چرخش‌ها

## اسلاید ۶ — نقشه‌ی خاطره‌ها 🗺️
![نقشه](screenshots/map-fa.png)
- هر قرار روی نقشه‌ی OpenStreetMap با پین ایموجی دسته‌اش
- مختصات از روی نام مکان به‌صورت خودکار پیدا می‌شود (با بایاس ایران/تهران)؛ اگر پیدا نشد، خودتان روی نقشه کلیک می‌کنید
- پاپ‌آپ: جزئیات قرار + دکمه‌ی مسیریابی و ویرایش

## اسلاید ۷ — تقویم و تایم‌لاین 🗓️
- تقویم جلالی واقعی با نقطه‌ی وضعیت هر قرار و کلیک روی روز
- تایم‌لاین عمودی گروه‌بندی‌شده بر اساس ماه — مرور کل داستان از اول رابطه

## اسلاید ۸ — دو زبانه، یک دکمه 🌐
![داشبورد انگلیسی](screenshots/dashboard-en.png)
- ⚙️ تنظیمات ← زبان رابط کاربری: فارسی ⇄ English
- چرخش کامل جهت (RTL ⇄ LTR)، فونت، اعداد، تاریخ‌ها، نام ماه‌ها و همه‌ی متن‌های داینامیک
- محتوای کاربر (اسم قرارها و یادداشت‌ها) دست‌نخورده می‌ماند — مثل این اسکرین‌شات که اسم هدف‌ها فارسی مانده‌اند

## اسلاید ۹ — فناوری و معماری
- فرانت: HTML + Tailwind CSS (CDN) + Vanilla JS — بدون بیلد، بدون فریم‌ورک
- داده: `localStorage` به‌صورت پیش‌فرض؛ Google Sheets از طریق Apps Script (ارسال با `no-cors`، دریافت با JSONP برای عبور از محدودیت CORS)
- عکس‌ها: در صورت آپلود، در Google Drive ذخیره و لینکشان در شیت ثبت می‌شود
- PWA + Service Worker برای نصب و آفلاین؛ Chart.js برای آمار؛ Leaflet برای نقشه

## اسلاید ۱۰ — جمع‌بندی
- یک تجربه‌ی زیبا و احساسی برای دو نفر، با هزینه‌ی صفر و نگهداری تقریباً صفر
- قابل اجرا در ۲ دقیقه (فقط باز کردن `index.html`) و قابل اتصال به Sheets در ۵ دقیقه
- نقشه‌ی راه: یادداشت صوتی، حالت سفر، «بازپخش خاطره‌ی امروزِ سال گذشته»

---

# 🇬🇧 English

## Slide 1 — The idea: “A digital journal for two”
- Two people, one shared digital journal for memories, dates and everyday moods
- **Priority #1: beauty & feeling** 🎨 → features 🎯 → performance ⚡
- Completely free: Google Sheets + Drive, no server, no monthly bill
- Persian RTL with Vazirmatn — one tap away from a full English (LTR) UI

## Slide 2 — Dashboard: “How is our today?”
![English dashboard](screenshots/dashboard-en.png)
- Days-together counter, date & movie stats (animated count-up)
- Both partners’ mood today + a 7-day mood trend chart
- Goals treasure box with editable progress sliders
- **Smart suggestions:** tired? → a calm date. No date in 21 days? → a new place. Nearing day 100? → celebration ideas

## Slide 3 — Dates & Memories
- Memory cards: cover photo, category, status (Upcoming 🎯 / Done ✅ / In progress 🔄 / Paused ⏸️), dual star ratings, notes
- Instant search + filters (category / status / rating / date range) + sorting
- Full add/edit/delete flows on mobile and desktop

## Slide 4 — Polaroid Gallery 📸
![Gallery](screenshots/gallery-en.png)
- Slightly rotated polaroids that straighten on hover — real nostalgia
- Drag & drop upload (anywhere on the page), automatic image compression, photo ↔ date linking, lightbox

## Slide 5 — Spin the Wheel 🎡
![Wheel](screenshots/wheel-en.png)
- “Can’t decide where to go?” — a 5-second spin among past or planned dates
- Confetti, result card with ratings and map/photo/edit actions, spin history

## Slide 6 — Memory Map 🗺️
![Map](screenshots/map-en.png)
- Every date pinned on OpenStreetMap with its category emoji
- Coordinates are found automatically from the place name (Iran/Tehran-biased); if not found, you tap the map yourself
- Popup: date details + Directions and Edit actions

## Slide 7 — Calendar & Timeline 🗓️
- A real Jalali (Persian) calendar with a status dot per event, tap a day to see it
- A month-grouped vertical timeline — your whole story, from day one

## Slide 8 — Bilingual, one switch 🌐
![Persian dashboard](screenshots/dashboard-fa.png)
- ⚙️ Settings → UI language: فارسی ⇄ English
- Full direction flip (RTL ⇄ LTR), fonts, digits, dates, month names and every dynamic string
- User content (date titles, notes) stays untouched — see the English screenshot with Persian goal names

## Slide 9 — Stack & architecture
- Frontend: HTML + Tailwind CSS (CDN) + Vanilla JS — no build step, no framework
- Data: `localStorage` by default; Google Sheets via Apps Script (writes via `no-cors`, reads via JSONP to sidestep CORS)
- Photos: uploaded images land in Google Drive, links stored in the sheet
- PWA + Service Worker (installable, offline shell); Chart.js for stats; Leaflet for maps

## Slide 10 — Wrap-up
- A beautiful, emotional app for two people — at zero cost and near-zero maintenance
- Running in 2 minutes (just open `index.html`), Sheets-connected in 5
- Roadmap: voice notes, trip mode, “on this day last year” memory replay
