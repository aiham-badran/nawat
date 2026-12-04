import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createEditor } from "../../src/editor.js";
import type { NawatEditor, DocumentModel, EditorOptions } from "../../src/types.js";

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

async function setup(opts: Partial<EditorOptions> = {}) {
  editor = createEditor({ container, locale: "ar", ...opts });
  await vi.waitFor(() => {
    expect(container.children.length).toBeGreaterThan(0);
  }, { timeout: 2000 });
  // ننتظر قليلاً حتى تستقر المزامنة الأولية
  await new Promise((r) => setTimeout(r, 50));
  return editor;
}

describe("Editor Callbacks (FR-08)", () => {
  describe("onReady", () => {
    it("fires exactly once after initialization", async () => {
      const onReady = vi.fn();
      await setup({ onReady });
      
      // قد نحتاج للانتظار قليلاً في CI
      await vi.waitFor(() => {
        expect(onReady).toHaveBeenCalledTimes(1);
      }, { timeout: 1000 });
    });
  });

  describe("onSave", () => {
    it("fires when save() is called and receives the correct document", async () => {
      const onSave = vi.fn();
      const e = await setup({ onSave });

      // يجب ألا تُطلق قبل save()
      expect(onSave).not.toHaveBeenCalled();

      const doc = e.save();
      
      expect(onSave).toHaveBeenCalledTimes(1);
      expect(onSave).toHaveBeenCalledWith(doc);
      expect(doc).toHaveProperty("rootBlockIds");
      expect(doc).toHaveProperty("blocks");
    });

    it("fires every time save() is called", async () => {
      const onSave = vi.fn();
      const e = await setup({ onSave });

      e.save();
      e.save();
      e.save();

      expect(onSave).toHaveBeenCalledTimes(3);
    });
  });

  describe("onChange", () => {
    it("does NOT fire on initial load", async () => {
      const onChange = vi.fn();
      await setup({ onChange });

      // الانتظار لضمان انتهاء أي مزامنة أولية
      await new Promise((r) => setTimeout(r, 50));
      
      expect(onChange).not.toHaveBeenCalled();
    });

    it("fires when render() is called", async () => {
      const onChange = vi.fn();
      const e = await setup({ onChange });

      const newDoc: DocumentModel = {
        rootBlockIds: ["b1"],
        blocks: { b1: { id: "b1", type: "paragraph", data: { text: [{ text: "جديد" }] } } },
      };

      e.render(newDoc);
      
      // ننتظر المزامنة غير المتزامنة
      await vi.waitFor(() => {
        expect(onChange).toHaveBeenCalled();
      }, { timeout: 1000 });

      const lastCallDoc = onChange.mock.calls[0][0];
      expect(lastCallDoc.rootBlockIds).toEqual(["b1"]);
    });

    it("does not fire when calling getDocument()", async () => {
      const onChange = vi.fn();
      const e = await setup({ onChange });

      e.getDocument();
      e.getDocument();
      
      await new Promise((r) => setTimeout(r, 10));
      expect(onChange).not.toHaveBeenCalled();
    });

    it("does not fire when calling setReadOnly()", async () => {
      const onChange = vi.fn();
      const e = await setup({ onChange });

      e.setReadOnly(true);
      e.setReadOnly(false);
      
      await new Promise((r) => setTimeout(r, 10));
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe("Optional Callbacks", () => {
    it("works perfectly without any callbacks provided", async () => {
      const e = await setup(); // لا توجد callbacks
      
      expect(() => e.save()).not.toThrow();
      expect(() => e.render({ rootBlockIds: [], blocks: {} })).not.toThrow();
      expect(() => e.setReadOnly(true)).not.toThrow();
    });
  });
});
