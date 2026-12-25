# الورد اليومي (Alwird)

برنامج سطح مكتب شخصي يعرض كل صباح: **ثلاث أدعية** من حصن المسلم، **صفحتين من المصحف** بالرسم العثماني تكملان من حيث توقفت، و**حديثاً مع شرحه** من موسوعة الأحاديث النبوية. يعمل على الماك والويندوز **بدون إنترنت**، وله أيقونة بجانب الساعة وتنبيه صباحي.

- التصميم: `docs/superpowers/specs/2026-12-22-islamec-design.md`
- خطة التنفيذ: `docs/superpowers/plans/2026-12-22-islamec-v1.md`
- قائمة فحص الويندوز: `docs/windows-test-checklist.md`

## التسطيب

التنزيل من صفحة **Releases** على GitHub (`MahmoudSaidHassan/islamec`). البرنامج غير موقّع بشهادة مدفوعة، لذلك يحتاج النظام تأكيداً مرة واحدة:

**ماك (macOS 12 أو أحدث):** افتح `Alwird-x.y.z.dmg` واسحب التطبيق إلى Applications. أول مرة: **كليك يمين → Open → Open** (بدلاً من الدبل كليك).

**ويندوز 10/11:** شغّل `Alwird Setup x.y.z.exe`. في شاشة SmartScreen اضغط **More info → Run anyway**. التسطيب للمستخدم الحالي ولا يحتاج صلاحيات مدير.

**آيفون (نسخة ويب):** ارفع مجلد `app/` كما هو إلى مجلد على الدومين (مثل `engyimpiantisrl.com/alwird/`)، افتحه في Safari ثم **مشاركة → إضافة إلى الشاشة الرئيسية**. يعمل بدون إنترنت بعد أول فتح. (لا تنبيه صباحي في هذه النسخة.)

## أين تُحفظ بياناتي؟

التقدّم والإعدادات محلية على كل جهاز، في ملف واحد:

- ماك: `~/Library/Application Support/alwird/storage.json`
- ويندوز: `%APPDATA%\alwird\storage.json`
- آيفون/متصفح: `localStorage` الخاص بالموقع

للنقل بين الأجهزة: **الإعدادات → تصدير التقدّم** ثم **استيراد** على الجهاز الآخر. إعادة التسطيب فوق نسخة قديمة لا تمسح شيئاً.

## التطوير

يتطلب Node 22. على ماك محمود Node الافتراضي قديم (16)، والنسخة 22 مثبّتة في `~/.local/node22`:

```bash
export PATH="$HOME/.local/node22/bin:$PATH"
npm install          # مرة واحدة (ينزّل Electron 43)
npm run dev          # يشغّل البرنامج
npm test             # الاختبارات (node --test)
npm run smoke        # تحميل صامت والتحقق من خلو الكونسول من الأخطاء
npm run selftest     # اختبار سلوك سطح المكتب: الإخفاء للـ tray، التخزين، التنبيه، فحص التحديث
```

نسخة الويب للمعاينة في المتصفح: `python3 -m http.server 8080 --directory app` ثم `http://localhost:8080/`.

### تحديث المحتوى

المحتوى مُجمَّع داخل `app/data/*.json` ولا يحتاج إنترنت وقت التشغيل. لإعادة جلبه من المصادر:

```bash
npm run fetch-data    # المصحف من Quran.com، الأحاديث من hadeethenc.com، حصن المسلم من hisnmuslim.com
npm run make-order    # فقط إن تغيّرت قائمة الأحاديث (يعيد توليد الترتيب الثابت)
```

### إضافة بطاقة جديدة (مثلاً أذكار الصباح)

1. أنشئ `app/cards/<name>/index.js` يصدّر كائناً بالشكل:
   `{ id, title, defaultEnabled, styles: new URL('./style.css', import.meta.url), async load(ctx), render(ctx, el, frame) }`
   (`ctx` يوفر: `day` التاريخ ورقم اليوم، `storage.scope(id)` تخزين خاص بالبطاقة، `data.loadJson(name)`، `ui` أدوات الواجهة، `platform`، `settings`).
2. أضف سطر استيراد وإدخالاً في `app/cards/index.js`.

هذا كل شيء: البطاقة تظهر في الواجهة وفي قائمة الترتيب داخل الإعدادات. القواعد المنطقية الخالصة توضع في `app/core/` مع اختبار في `tests/`.

## الإصدار

```bash
npm version patch     # يرفع الرقم في package.json ويختم sw.js و version.json تلقائياً
git push && git push --tags
```

GitHub Actions يبني `.dmg` للماك و`.exe` للويندوز وينشرهما في **Releases** خلال دقائق. البرامج المثبّتة تعرض شريط «فيه نسخة جديدة» مع رابط التحميل خلال يوم (أو فوراً من الإعدادات → تحقق من التحديثات).

قبل اعتماد الإصدار: نفّذ `docs/windows-test-checklist.md` على جهاز الويندوز.

### قيود معروفة

- Electron مثبّت على **43.x** لأن الإصدارات الأحدث لا تعمل على macOS 12 (جهاز محمود). لا ترفعه قبل تغيير الجهاز.
- لا تحديث تلقائي صامت: يحتاج توقيعاً مدفوعاً على الماك. الشريط + التحميل اليدوي بديل مقصود.

## المصادر والحقوق

- الأحاديث وشروحها: [موسوعة الأحاديث النبوية](https://hadeethenc.com) (hadeethenc.com)
- نص المصحف: [Quran.com API](https://api-docs.quran.com) — خط KFGQPC Uthmanic Script HAFS من مجمع الملك فهد
- الأدعية: [حصن المسلم](https://www.hisnmuslim.com)
- خط الواجهة: Noto Naskh Arabic (SIL OFL 1.1)
