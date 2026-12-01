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
  // ننتظر حتى يكتمل تركيب المحرك
  await vi.waitFor(() => {
    expect(container.children.length).toBeGreaterThan(0);
  }, { timeout: 2000 });
  // ننتظر قليلاً حتى تستقر المزامنة الأولية
  await new Promise((r) => setTimeout(r, 10));
  return editor;
}

describe("getDocument() Immutability (FR-13)", () => {
  it("returns the current document state", async () => {
    const e = await setup();
    
    const doc = e.getDocument();
    expect(doc).toHaveProperty("rootBlockIds");
    expect(doc).toHaveProperty("blocks");
  });

  it("mutating the returned blocks map does not affect internal state", async () => {
    const e = await setup();
    
    // 1. أضف كتلة ليكون هناك شيء نعدله
    e.render({
      rootBlockIds: ["b1"],
      blocks: { b1: { id: "b1", type: "paragraph", data: { text: [{ text: "أصلي" }] } } },
    });
    await new Promise((r) => setTimeout(r, 10));

    // 2. احصل على نسخة وعدّلها
    const doc = e.getDocument();
    doc.blocks["b1"]!.data.text = [{ text: "تم الاختراق" }];
    doc.blocks["ghost"] = { id: "ghost", type: "paragraph", data: {} };

    // 3. احصل على نسخة جديدة وتأكد أن التعديل لم يؤثر
    const freshDoc = e.getDocument();
    expect(freshDoc.blocks["ghost"]).toBeUndefined();
    
    const text = (freshDoc.blocks["b1"]?.data.text as any[])[0].text;
    expect(text).toBe("أصلي");
  });

  it("mutating the returned rootBlockIds array does not affect internal state", async () => {
    const e = await setup();
    
    e.render({
      rootBlockIds: ["b1"],
      blocks: { b1: { id: "b1", type: "paragraph", data: { text: [{ text: "أ" }] } } },
    });
    await new Promise((r) => setTimeout(r, 10));

    const doc = e.getDocument();
    doc.rootBlockIds.push("injected-id");
    doc.rootBlockIds[0] = "hacked-id";

    const freshDoc = e.getDocument();
    expect(freshDoc.rootBlockIds).toEqual(["b1"]);
  });

  it("returns a fresh clone on every call", async () => {
    const e = await setup();
    
    e.render({
      rootBlockIds: ["b1"],
      blocks: { b1: { id: "b1", type: "paragraph", data: { text: [{ text: "أ" }] } } },
    });
    await new Promise((r) => setTimeout(r, 10));

    const doc1 = e.getDocument();
    const doc2 = e.getDocument();

    // يجب أن يكونا متساويين في القيمة
    expect(doc1).toEqual(doc2);
    // ولكن ليسا نفس المرجع (Reference)
    expect(doc1).not.toBe(doc2);
    expect(doc1.blocks).not.toBe(doc2.blocks);
    expect(doc1.rootBlockIds).not.toBe(doc2.rootBlockIds);
  });

  it("works correctly with an empty document", async () => {
    const e = await setup();
    const doc = e.getDocument();
    
    // قد يضيف Blok كتلة فارغة افتراضية، لذا نتأكد فقط من الهيكل
    expect(Array.isArray(doc.rootBlockIds)).toBe(true);
    expect(typeof doc.blocks).toBe("object");
  });
});
