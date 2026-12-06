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

## التطوير المحلي

```bash
npm install
npm run build
npm run test
npm run test:coverage
```
