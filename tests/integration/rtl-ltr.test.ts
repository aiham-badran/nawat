import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createEditor } from "../../src/editor.js";
import type { NawatEditor, DocumentModel } from "../../src/types.js";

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
  await vi.waitFor(
    () => {
      expect(container.children.length).toBeGreaterThan(0);
    },
    { timeout: 2000 },
  );
  await new Promise((r) => setTimeout(r, 20));
  return editor;
}

describe("Comprehensive RTL/LTR Integration (T-06-04)", () => {
  it("respects locale when content is neutral, but content overrides locale", async () => {
    // نبدأ بمحتوى محايد (أرقام) ليعتمد الاتجاه على اللغة فقط
    const neutralData: DocumentModel = {
      rootBlockIds: ["b1"],
      blocks: {
        b1: {
          id: "b1",
          type: "paragraph",
          data: { text: "12345" },
        },
      },
    };
    const e = await setup(neutralData);

    // 1. يبدأ بـ RTL بناءً على اللغة (ar)
    expect(container.getAttribute("dir")).toBe("rtl");

    // 2. التبديل إلى الإنجليزية -> يجب أن يصبح LTR لأن المحتوى محايد
    await e.setLocale("en");
    expect(container.getAttribute("dir")).toBe("ltr");

    // 3. التبديل إلى العربية -> يعود إلى RTL
    await e.setLocale("ar");
    expect(container.getAttribute("dir")).toBe("rtl");

    // 4. الآن نضيف محتوى عربيًا. حتى لو كانت اللغة إنجليزية، المحتوى يفرض RTL
    e.render({
      rootBlockIds: ["b1"],
      blocks: {
        b1: { id: "b1", type: "paragraph", data: { text: "نص عربي" } },
      },
    });
    await new Promise((r) => setTimeout(r, 20));

    // اللغة الآن "ar"، لكن المحتوى عربي، فيجب أن يبقى rtl
    expect(container.getAttribute("dir")).toBe("rtl");

    // نغير اللغة إلى الإنجليزية
    await e.setLocale("en");
    // يجب أن يبقى RTL لأن المحتوى العربي يتغلب على اللغة
    expect(container.getAttribute("dir")).toBe("rtl");
  });

  it("updates direction when render() replaces content with different strong characters", async () => {
    const e = await setup();

    // محتوى إنجليزي -> يجب أن يصبح LTR
    e.render({
      rootBlockIds: ["b1"],
      blocks: {
        b1: { id: "b1", type: "paragraph", data: { text: "Hello world" } },
      },
    });
    await new Promise((r) => setTimeout(r, 20));
    expect(container.getAttribute("dir")).toBe("ltr");

    // محتوى عربي -> يجب أن يصبح RTL
    e.render({
      rootBlockIds: ["b2"],
      blocks: {
        b2: { id: "b2", type: "paragraph", data: { text: "مرحبا بالعالم" } },
      },
    });
    await new Promise((r) => setTimeout(r, 20));
    expect(container.getAttribute("dir")).toBe("rtl");
  });

  it("matches the direction of the first block when blocks are mixed", async () => {
    const e = await setup({
      rootBlockIds: ["b1", "b2"],
      blocks: {
        // أول كتلة إنجليزية
        b1: { id: "b1", type: "paragraph", data: { text: "First is English" } },
        // ثاني كتلة عربية
        b2: { id: "b2", type: "paragraph", data: { text: "الثانية عربية" } },
      },
    });

    // يجب أن يكون الاتجاه LTR بناءً على أول كتلة
    expect(container.getAttribute("dir")).toBe("ltr");
  });

  it("updates the dir attribute when content changes to neutral, falling back to locale", async () => {
    const e = await setup();

    // محتوى عربي
    e.render({
      rootBlockIds: ["b1"],
      blocks: { b1: { id: "b1", type: "paragraph", data: { text: "عربي" } } },
    });
    await new Promise((r) => setTimeout(r, 20));
    expect(container.getAttribute("dir")).toBe("rtl");

    // محتوى محايد (أرقام) -> يعود للغة (العربية = RTL)
    e.render({
      rootBlockIds: ["b2"],
      blocks: { b2: { id: "b2", type: "paragraph", data: { text: "12345" } } },
    });
    await new Promise((r) => setTimeout(r, 20));
    expect(container.getAttribute("dir")).toBe("rtl");

    // تغيير اللغة إلى الإنجليزية -> يجب أن يصبح LTR لأن المحتوى محايد
    await e.setLocale("en");
    expect(container.getAttribute("dir")).toBe("ltr");
  });

  it("does not lose content or duplicate DOM nodes across direction changes", async () => {
    const e = await setup({
      rootBlockIds: ["b1"],
      blocks: { b1: { id: "b1", type: "paragraph", data: { text: "محتوى" } } },
    });

    const initialChildrenCount = container.children.length;

    await e.setLocale("en");
    await e.setLocale("ar");

    // عدد العناصر الأساسية في DOM يجب أن يبقى ثابتًا
    expect(container.children.length).toBe(initialChildrenCount);
    expect(e.getDocument().rootBlockIds).toEqual(["b1"]);
  });
});
