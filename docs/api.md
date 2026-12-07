# دليل واجهة برمجة التطبيقات (API Reference)

هذا الدليل يوثق الواجهة البرمجية العامة لحزمة `Nawat`.

---

## 1. الدالة الرئيسية: `createEditor()`

تقوم بتهيئة محرر كتلي عربي جديد وإرجاع كائن `NawatEditor`.

```typescript
import { createEditor } from "nawat";

const editor = createEditor({
  container: document.getElementById("editor"),
  locale: "ar",
  slashMenu: true,
});
```

### الخيارات (`EditorOptions`):
| الخيار | النوع | الافتراضي | الوصف |
| :--- | :--- | :--- | :--- |
| `container` | `HTMLElement` | **مطلوب** | العنصر الذي سيُركب المحرر بداخله. |
| `locale` | `"ar" \| "en"` | **مطلوب** | اللغة الأساسية للمحرر. |
| `data` | `DocumentModel` | `undefined` | المستند الأولي (إن وجد). |
| `slashMenu` | `boolean` | `true` | تفعيل أو تعطيل قائمة الأوامر (`/`). |
| `onChange` | `(doc: DocumentModel) => void` | `undefined` | يُستدعى عند كل تغيير في المستند. |
| `onSave` | `(doc: DocumentModel) => void` | `undefined` | يُستدعى عند استدعاء `editor.save()`. |
| `onReady` | `() => void` | `undefined` | يُستدعى مرة واحدة عند جاهزية المحرك. |

---

## 2. واجهة `NawatEditor`

الكائن الذي يتم إرجاعه من `createEditor`.

### `save(): DocumentModel`
يُرجع نسخة من المستند الحالي (JSON) ويستدعي `onSave` إن وُجد.
```typescript
const doc = editor.save();
```

### `render(data: DocumentModel): void`
يستبدل محتوى المحرر بالكامل بمستند جديد.
```typescript
editor.render({
  rootBlockIds: ["b1"],
  blocks: { b1: { id: "b1", type: "paragraph", data: { text: "مرحباً" } } }
});
```

### `getDocument(): DocumentModel`
يُرجع نسخة عميقة (Immutable) من المستند الحالي. التعديل على هذه النسخة لا يؤثر على المحرر.

### `setReadOnly(value: boolean): void`
يفعّل أو يلغي وضع القراءة فقط (يمنع التعديل).

### `isReadOnly(): boolean`
يُرجع `true` إذا كان المحرر في وضع القراءة فقط.

### `toggleSlashMenu(forceState?: boolean): void`
يفتح أو يغلق قائمة الأوامر (`/`).
- `forceState: true`: فتح.
- `forceState: false`: إغلاق.
- بدون وسيط: تبديل الحالة.

### `setLocale(locale: "ar" | "en"): Promise<void>`
يغير لغة المحرر، ويقوم تلقائياً بإعادة تقييم اتجاه النص (RTL/LTR) بناءً على المحتوى.

### `destroy(): void`
يدمر المحرر، يزيل عناصر DOM، ويلغي جميع الاشتراكات (آمن للاستدعاء المتكرر).

---

## 3. إدارة الكتل المخصصة (Block Registry)

### `registerBlock(definition: BlockDefinition): void`
يسجل نوع كتلة جديد في السجل العام. يرفع خطأ إذا كان النوع مسجلاً مسبقاً أو كانت البيانات غير صالحة.

```typescript
import { registerBlock } from "nawat";

registerBlock({
  type: "contract-clause",
  label: { ar: "بند عقد", en: "Contract Clause" },
  defaultData: () => ({ text: "" }),
  render: (block, api) => {
    const el = document.createElement("div");
    el.textContent = block.data.text as string;
    return el;
  },
});
```

### دوال السجل الأخرى:
- `getBlockDefinition(type: string): BlockDefinition | undefined`
- `getAllBlockDefinitions(): BlockDefinition[]`
- `hasBlockDefinition(type: string): boolean`

---

## 4. أنواع البيانات الأساسية (Types)

### `DocumentModel`
```typescript
interface DocumentModel {
  rootBlockIds: string[];
  blocks: Record<string, Block>;
}
```

### `Block`
```typescript
interface Block {
  id: string;
  type: string;
  data: Record<string, unknown>;
}
```

### `BlockDefinition`
```typescript
interface BlockDefinition {
  type: string;
  label: { ar: string; en?: string };
  defaultData: () => Record<string, unknown>;
  render: (block: Block, api: BlockApi) => HTMLElement;
  tool?: unknown;
}
```

---

## 5. دوال مساعدة (Utilities)

### `resolveDirection(locale, content?)`
دالة نقية تحدد اتجاه النص (`"rtl"` أو `"ltr"`) بناءً على اللغة والمحتوى (باستخدام خوارزمية Unicode للبحث عن أول حرف قوي).
```typescript
import { resolveDirection } from "nawat";

console.log(resolveDirection("ar", "API هذا وصف")); // "ltr"
console.log(resolveDirection("ar", "مرحبا"));       // "rtl"
```
