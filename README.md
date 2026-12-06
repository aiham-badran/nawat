# Nawat (نواة)

**نواة محرر نصوص كتلي عربي** تعمل على المتصفح، مبنية على محرك [Blok](https://github.com/bloklabs/blok).

## الميزات الأساسية

- دعم RTL/LTR تلقائي بناءً على اللغة والمحتوى.
- 5 كتل أساسية: فقرة، عنوان، قائمة نقطية، قائمة مرقمة، اقتباس.
- أدوات سطرية: عريض، مائل، رابط.
- حفظ واسترجاع كـ JSON نقي (خريطة كتل مسطحة).
- واجهة برمجية بسيطة (`createEditor`).

---

## الميزات الاختيارية (Optional Features)

### 1. قائمة الأوامر المنبثقة (Slash Menu)

تأتي القائمة مفعلة افتراضيًا. يمكنك تعطيلها عند التهيئة، أو التحكم بها برمجيًا.

**تعطيلها عند التهيئة:**

```typescript
import { createEditor } from "nawat";

const editor = createEditor({
  container: document.getElementById("editor")!,
  locale: "ar",
  slashMenu: false, // تعطيل القائمة
});
```

**التحكم البرمجي:**

```typescript
// فتح القائمة
editor.toggleSlashMenu(true);

// إغلاق القائمة
editor.toggleSlashMenu(false);

// تبديل الحالة (فتح/إغلاق)
editor.toggleSlashMenu();
```

### 2. التسميات ثنائية اللغة (Bilingual Labels)

الكتل المدمجة الخمسة تحتوي على تسميات عربية (`label.ar`) وإنجليزية (`label.en`). التسميات الإنجليزية جاهزة للإصدار القادم (Phase 2) حيث سيتم دعم واجهة مستخدم إنجليزية بالكامل.

**للاطلاع على التسميات برمجيًا:**

```typescript
import { getAllBlockDefinitions } from "nawat";

const definitions = getAllBlockDefinitions();
definitions.forEach((def) => {
  console.log(def.type, def.label.ar, def.label.en);
});
```

**عند تسجيل كتلة مخصصة:**
التسمية الإنجليزية اختيارية. يمكنك توفيرها إذا كنت تخطط لدعم واجهة إنجليزية لاحقًا:

```typescript
import { registerBlock } from "nawat";

registerBlock({
  type: "contract-clause",
  label: { ar: "بند عقد", en: "Contract Clause" }, // en اختياري
  defaultData: () => ({ text: "" }),
  render: (block) => document.createElement("div"),
});
```

---

## طرق التضمين (Installation & Distribution)

بما أن `Nawat` في نسختها الأولية (MVP) لا تُنشر على NPM، يمكنك تضمينها في مشروعك بإحدى الطرق الثلاث التالية:

### 1. الاستنساخ المباشر (للتطوير والتجربة)

```bash
git clone https://github.com/aiham-badran/nawat.git
cd nawat
npm install
npm run build
```

### 2. الربط عبر Git في `package.json` (للمشاريع المستهلكة)

أضف `Nawat` كاعتمادية في مشروعك عبر Git:

```json
{
  "dependencies": {
    "nawat": "github:aiham-badran/nawat#v0.1.0"
  }
}
```

أو إذا كنت تعمل على كلا المشروعين محلياً في نفس الوقت:

```json
{
  "dependencies": {
    "nawat": "file:../nawat"
  }
}
```

### 3. Git Submodule (للمشاريع التي تريد تثبيت إصدار)

```bash
git submodule add https://github.com/aiham-badran/nawat.git vendor/nawat
```

---

## مثال تضمين سريع (HTML/JS)

بعد تثبيت الحزمة وبناءها، يمكنك تضمين المحرر في أي صفحة HTML كالتالي:

```html
<!DOCTYPE html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <title>محرر Nawat</title>
    <!-- استيراد أنماط Nawat الأساسية -->
    <link rel="stylesheet" href="./node_modules/nawat/dist/style.css" />
  </head>
  <body>
    <div
      id="editor"
      style="padding: 2rem; max-width: 800px; margin: 0 auto;"
    ></div>

    <script type="module">
      // استيراد واجهة Nawat البرمجية
      import { createEditor } from "./node_modules/nawat/dist/index.js";

      const editor = createEditor({
        container: document.getElementById("editor"),
        locale: "ar",
        slashMenu: true,
        onReady: () => console.log("المحرر جاهز!"),
        onChange: (doc) => console.log("تم تغيير المستند:", doc),
      });

      // حفظ عند الضغط على Ctrl+S
      document.addEventListener("keydown", (e) => {
        if (e.ctrlKey && e.key === "s") {
          e.preventDefault();
          const json = editor.save();
          localStorage.setItem("nawat-doc", JSON.stringify(json));
          alert("تم الحفظ محلياً!");
        }
      });
    </script>
  </body>
</html>
```

---

## التطوير المحلي

```bash
npm install
npm run build
npm run test
npm run test:coverage
```
