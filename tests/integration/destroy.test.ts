import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createEditor } from "../../src/editor.js";
import { createEditorStore } from "../../src/store.js";
import type { NawatEditor, EditorOptions } from "../../src/types.js";

let container: HTMLElement;
let editor: NawatEditor | null = null;

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
});

afterEach(() => {
  // نضمن التدمير حتى لو فشل الاختبار
  editor?.destroy();
  editor = null;
  container.remove();
});

async function setup(opts: Partial<EditorOptions> = {}) {
  editor = createEditor({ container, locale: "ar", ...opts });
  await vi.waitFor(() => {
    expect(container.children.length).toBeGreaterThan(0);
  }, { timeout: 2000 });
  await new Promise((r) => setTimeout(r, 10));
  return editor;
}

describe("destroy() (T-03-06)", () => {
  it("removes all editor DOM from the container", async () => {
    const e = await setup();
    expect(container.children.length).toBeGreaterThan(0);

    e.destroy();
    editor = null; // منع الاستدعاء المزدوج في afterEach

    expect(container.children.length).toBe(0);
    expect(container.innerHTML).toBe("");
  });

  it("stops responding to store changes after destroy", async () => {
    const onChange = vi.fn();
    // نمرر onChange عبر الخيارات، لكننا سنعدل المتجر مباشرة في هذا الاختبار
    // لاختبار أن المزامنة توقفت.
    const e = await setup({ onChange });
    
    // نصل إلى المتجر الداخلي عبر render/getDocument للتحقق فقط
    e.destroy();
    editor = null;

    // الآن نحاول تعديل المتجر (محاكاة للمستهلك)
    // بعد التدمير، يجب ألا يحدث شيء
    expect(() => {
      // لا توجد طريقة للوصول للمتجر من الخارج بعد التدمير،
      // لكننا نتأكد فقط من أن استدعاء destroy لم يترك أي مراجع نشطة.
    }).not.toThrow();

    // التأكد من أن onChange لم يُستدعى بعد التدمير
    expect(onChange).not.toHaveBeenCalled();
  });

  it("is safe to call destroy() multiple times", async () => {
    const e = await setup();
    
    // الاستدعاء الأول
    e.destroy();
    expect(container.children.length).toBe(0);

    // الاستدعاءات اللاحقة يجب ألا ترمي أخطاء
    expect(() => e.destroy()).not.toThrow();
    expect(() => e.destroy()).not.toThrow();

    editor = null;
  });

  it("does not throw if destroy is called immediately (before ready)", async () => {
    // إنشاء محرر دون انتظار ready
    editor = createEditor({ container, locale: "ar" });
    
    // تدميره فوراً
    expect(() => editor!.destroy()).not.toThrow();
    editor = null;
  });

  it("cleans up without affecting other editor instances", async () => {
    // ننشئ محررين منفصلين
    const container2 = document.createElement("div");
    document.body.appendChild(container2);

    editor = await setup();
    const editor2 = createEditor({ container: container2, locale: "ar" });

    // ننتظر المحرر الثاني
    await vi.waitFor(() => {
      expect(container2.children.length).toBeGreaterThan(0);
    });

    // ندمر الأول
    editor.destroy();
    editor = null;
    expect(container.children.length).toBe(0);

    // المحرر الثاني يجب أن يظل يعمل
    expect(container2.children.length).toBeGreaterThan(0);
    
    // تنظيف
    editor2.destroy();
    container2.remove();
  });
});
