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

describe("Italic Inline Tool (T-05-02)", () => {
  it("persists an italic mark through render() → save() round-trip", async () => {
    const input: DocumentModel = {
      rootBlockIds: ["b1"],
      blocks: {
        b1: {
          id: "b1",
          type: "paragraph",
          data: {
            text: [
              { text: "كلمة " },
              { text: "مائلة", marks: { italic: true } },
              { text: " عادية" },
            ],
          },
        },
      },
    };

    const e = await setup(input);
    const output = e.save();

    const inline = output.blocks["b1"]?.data.text as any[];
    expect(inline).toHaveLength(3);
    expect(inline[0].text).toBe("كلمة ");
    expect(inline[0].marks).toBeUndefined();

    expect(inline[1].text).toBe("مائلة");
    expect(inline[1].marks).toEqual({ italic: true });

    expect(inline[2].text).toBe(" عادية");
    expect(inline[2].marks).toBeUndefined();
  });

  it("handles a paragraph with only italic text", async () => {
    const e = await setup({
      rootBlockIds: ["b1"],
      blocks: {
        b1: {
          id: "b1",
          type: "paragraph",
          data: { text: [{ text: "كله مائل", marks: { italic: true } }] },
        },
      },
    });

    const output = e.save();
    const inline = output.blocks["b1"]?.data.text as any[];
    expect(inline).toHaveLength(1);
    expect(inline[0].marks).toEqual({ italic: true });
  });

  it("preserves italic across multiple blocks", async () => {
    const e = await setup({
      rootBlockIds: ["b1", "b2"],
      blocks: {
        b1: {
          id: "b1",
          type: "paragraph",
          data: { text: [{ text: "مائل 1", marks: { italic: true } }] },
        },
        b2: {
          id: "b2",
          type: "heading",
          data: {
            text: [{ text: "مائل 2", marks: { italic: true } }],
            level: 2,
          },
        },
      },
    });

    const output = e.save();
    expect((output.blocks["b1"]?.data.text as any[])[0].marks).toEqual({
      italic: true,
    });
    expect((output.blocks["b2"]?.data.text as any[])[0].marks).toEqual({
      italic: true,
    });
    expect(output.blocks["b2"]?.data.level).toBe(2);
  });

  it("supports combined bold + italic marks", async () => {
    const e = await setup({
      rootBlockIds: ["b1"],
      blocks: {
        b1: {
          id: "b1",
          type: "paragraph",
          data: {
            text: [
              { text: "عادي " },
              { text: "عريض ومائل", marks: { bold: true, italic: true } },
            ],
          },
        },
      },
    });

    const output = e.save();
    const inline = output.blocks["b1"]?.data.text as any[];
    expect(inline[1].marks).toEqual({ bold: true, italic: true });
  });
});
