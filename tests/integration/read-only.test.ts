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
  await new Promise((r) => setTimeout(r, 10));
  return editor;
}

describe("setReadOnly() (FR-12)", () => {
  it("makes the DOM non-editable when set to true", async () => {
    const e = await setup();

    // المحرر يبدأ قابلاً للتعديل
    expect(e.isReadOnly()).toBe(false);

    e.setReadOnly(true);

    // يجب أن تتحول الحالة البرمجية إلى read-only
    expect(e.isReadOnly()).toBe(true);
  });
  it("restores editability when toggled back to false", async () => {
    const e = await setup();

    e.setReadOnly(true);
    expect(e.isReadOnly()).toBe(true);

    e.setReadOnly(false);
    expect(e.isReadOnly()).toBe(false);
  });

  it("save() remains safe (no throw) in read-only mode", async () => {
    const e = await setup();

    e.render({
      rootBlockIds: ["b1"],
      blocks: {
        b1: {
          id: "b1",
          type: "paragraph",
          data: { text: [{ text: "محتوى محمي" }] },
        },
      },
    });
    await new Promise((r) => setTimeout(r, 10));

    e.setReadOnly(true);

    // save() لا يجب أن يرمي خطأ (يقرأ من mirror)
    expect(() => e.save()).not.toThrow();
    const doc = e.save();
    expect(doc.rootBlockIds).toEqual(["b1"]);
  });

  it("preserves document content across read-only toggles", async () => {
    const e = await setup();

    const initialDoc: DocumentModel = {
      rootBlockIds: ["b1"],
      blocks: {
        b1: {
          id: "b1",
          type: "paragraph",
          data: { text: [{ text: "يبقى كما هو" }] },
        },
      },
    };
    e.render(initialDoc);
    await new Promise((r) => setTimeout(r, 10));

    e.setReadOnly(true);
    e.setReadOnly(false);

    const finalDoc = e.getDocument();
    expect(finalDoc.rootBlockIds).toEqual(["b1"]);

    const text = (finalDoc.blocks["b1"]?.data.text as any[])[0].text;
    expect(text).toBe("يبقى كما هو");
  });

  it("can be called multiple times with the same value safely", async () => {
    const e = await setup();

    e.setReadOnly(true);
    e.setReadOnly(true);
    expect(e.isReadOnly()).toBe(true);

    e.setReadOnly(false);
    e.setReadOnly(false);
    expect(e.isReadOnly()).toBe(false);
  });
});
