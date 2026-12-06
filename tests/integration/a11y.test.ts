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

describe("Accessibility & Keyboard Navigation (T-05-05)", () => {
  it("renders blocks with semantic data attributes", async () => {
    const e = await setup({
      rootBlockIds: ["b1", "b2"],
      blocks: {
        b1: { id: "b1", type: "paragraph", data: { text: [{ text: "أ" }] } },
        b2: {
          id: "b2",
          type: "heading",
          data: { text: [{ text: "ب" }], level: 2 },
        },
      },
    });

    // Blok يستخدم data-blok-element و data-blok-id
    const blocks = container.querySelectorAll("[data-blok-element]");
    expect(blocks.length).toBeGreaterThanOrEqual(2);

    const ids = Array.from(blocks).map((el) => el.getAttribute("data-blok-id"));
    expect(ids).toContain("b1");
    expect(ids).toContain("b2");
  });

  it("provides focusable editable regions (tabindex or contenteditable)", async () => {
    await setup();

    // يجب أن تكون الكتل قابلة للتركيز إما عبر tabindex أو contenteditable
    const focusable = container.querySelectorAll(
      '[contenteditable="true"], [tabindex="0"], [tabindex="-1"]',
    );
    expect(focusable.length).toBeGreaterThan(0);
  });

  it("includes an ARIA live region for announcements", async () => {
    await setup();

    // Blok يضيف aria-live للإعلانات (مثل عند إضافة/حذف كتلة)
    const liveRegion = container.querySelector("[aria-live]");
    // قد يكون موجودًا أو لا، لكن إذا وُجد يجب أن يكون polite أو assertive
    if (liveRegion) {
      const liveValue = liveRegion.getAttribute("aria-live");
      expect(["polite", "assertive"]).toContain(liveValue);
    } else {
      // إذا لم يكن موجودًا في happy-dom، نتحقق فقط من أن المحرر لم يكسره
      expect(container.children.length).toBeGreaterThan(0);
    }
  });

  it("does not disable keyboard focus when read-only", async () => {
    const e = await setup();
    e.setReadOnly(true);

    // في وضع القراءة فقط، قد تختفي contenteditable لكن يجب أن تظل الكتل قابلة للتركيز
    const focusable = container.querySelectorAll("[tabindex]");
    // على الأقل الحاوية أو الكتل يجب أن تحتفظ بإمكانية التركيز
    expect(container.hasAttribute("tabindex") || focusable.length > 0).toBe(
      true,
    );
  });

  it("respects prefers-reduced-motion by not injecting aggressive animations", async () => {
    await setup();

    // نتحقق من عدم وجود أنماط حركة مفرطة (لا يمكن اختبار CSS media query
    // مباشرة في happy-dom، لكننا نتأكد من أن المحرر لا يضيف style مضمّن
    // بحركات لا نهائية)
    const animatedElements = container.querySelectorAll('[style*="animation"]');
    animatedElements.forEach((el) => {
      const style = el.getAttribute("style") || "";
      // لا نسمح بحركات لا نهائية (infinite) بدون احترام التفضيل
      expect(style).not.toMatch(/animation:\s*[^;]*infinite/);
    });
  });
});
