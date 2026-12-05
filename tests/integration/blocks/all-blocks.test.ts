import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createEditor } from "../../../src/editor.js";
import type { NawatEditor, DocumentModel } from "../../../src/types.js";

let container: HTMLElement;
let editor: NawatEditor | null = null;

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
});

afterEach(() => {
  editor?.destroy();
  editor = null;
  container.remove();
});

async function setup(initialData?: DocumentModel) {
  editor = createEditor({ container, locale: "ar", data: initialData });
  await vi.waitFor(() => {
    expect(container.children.length).toBeGreaterThan(0);
  }, { timeout: 2000 });
  await new Promise((r) => setTimeout(r, 20));
  return editor;
}

describe("All Built-in Blocks (T-04-07)", () => {
  it("renders and round-trips a mixed document with all 5 block types", async () => {
    const mixedDoc: DocumentModel = {
      rootBlockIds: ["p1", "h1", "lb1", "ln1", "q1"],
      blocks: {
        p1: {
          id: "p1",
          type: "paragraph",
          data: { text: [{ text: "هذه فقرة عادية." }] },
        },
        h1: {
          id: "h1",
          type: "heading",
          data: { text: [{ text: "عنوان رئيسي" }], level: 2 },
        },
        lb1: {
          id: "lb1",
          type: "list-bullet",
          data: { text: [{ text: "عنصر نقطي" }], style: "unordered" },
        },
        ln1: {
          id: "ln1",
          type: "list-numbered",
          data: { text: [{ text: "عنصر مرقم" }], style: "ordered" },
        },
        q1: {
          id: "q1",
          type: "quote",
          data: { text: [{ text: "اقتباس ملهم" }], caption: "" },
        },
      },
    };

    const e = await setup(mixedDoc);

    // نطلب حفظ المستند بعد التحميل
    const saved = e.save();

    // 1. التأكد من الحفاظ على الترتيب
    expect(saved.rootBlockIds).toEqual(["p1", "h1", "lb1", "ln1", "q1"]);

    // 2. التأكد من الأنواع
    expect(saved.blocks.p1?.type).toBe("paragraph");
    expect(saved.blocks.h1?.type).toBe("heading");
    expect(saved.blocks.lb1?.type).toBe("list-bullet");
    expect(saved.blocks.ln1?.type).toBe("list-numbered");
    expect(saved.blocks.q1?.type).toBe("quote");

    // 3. التأكد من البيانات الخاصة (مثل level و style)
    expect(saved.blocks.h1?.data.level).toBe(2);
    expect(saved.blocks.lb1?.data.style).toBe("unordered");
    expect(saved.blocks.ln1?.data.style).toBe("ordered");
  });

  it("allows programmatic insertion of all 5 types without tool collision", async () => {
    const e = await setup();

    // نستخدم المتجر الداخلي (عبر render) لمحاكاة إدراج متعدد
    // لأن createEditor لا يكشف insertBlock برمجياً للمستهلك النهائي
    const doc: DocumentModel = {
      rootBlockIds: ["b1", "b2", "b3", "b4", "b5"],
      blocks: {
        b1: { id: "b1", type: "paragraph", data: { text: [{ text: "ف" }] } },
        b2: { id: "b2", type: "heading", data: { text: [{ text: "ع" }], level: 1 } },
        b3: { id: "b3", type: "list-bullet", data: { text: [{ text: "ن" }], style: "unordered" } },
        b4: { id: "b4", type: "list-numbered", data: { text: [{ text: "ر" }], style: "ordered" } },
        b5: { id: "b5", type: "quote", data: { text: [{ text: "ق" }], caption: "" } },
      },
    };

    e.render(doc);
    await new Promise((r) => setTimeout(r, 20));

    const saved = e.save();
    expect(saved.rootBlockIds.length).toBe(5);
    expect(saved.blocks.b3?.data.style).toBe("unordered");
    expect(saved.blocks.b4?.data.style).toBe("ordered");
  });

  it("maintains data integrity when reordering mixed blocks", async () => {
    const e = await setup({
      rootBlockIds: ["a", "b"],
      blocks: {
        a: { id: "a", type: "heading", data: { text: [{ text: "عنوان" }], level: 3 } },
        b: { id: "b", type: "list-numbered", data: { text: [{ text: "قائمة" }], style: "ordered" } },
      },
    });

    // نعكس الترتيب
    e.render({
      rootBlockIds: ["b", "a"],
      blocks: e.getDocument().blocks, // نعيد استخدام نفس الكتل
    });
    await new Promise((r) => setTimeout(r, 20));

    const saved = e.save();
    expect(saved.rootBlockIds).toEqual(["b", "a"]);
    
    // البيانات يجب ألا تتأثر بإعادة الترتيب
    expect(saved.blocks.b?.type).toBe("list-numbered");
    expect(saved.blocks.b?.data.style).toBe("ordered");
    expect(saved.blocks.a?.type).toBe("heading");
    expect(saved.blocks.a?.data.level).toBe(3);
  });
});
