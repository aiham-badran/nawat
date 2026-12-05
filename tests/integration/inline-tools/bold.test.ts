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

describe("Bold Inline Tool (T-05-01)", () => {
  it("persists a bold mark through render() → save() round-trip", async () => {
    const input: DocumentModel = {
      rootBlockIds: ["b1"],
      blocks: {
        b1: {
          id: "b1",
          type: "paragraph",
          data: {
            text: [
              { text: "كلمة " },
              { text: "عريضة", marks: { bold: true } },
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

    expect(inline[1].text).toBe("عريضة");
    expect(inline[1].marks).toEqual({ bold: true });

    expect(inline[2].text).toBe(" عادية");
    expect(inline[2].marks).toBeUndefined();
  });

  it("handles a paragraph with only bold text", async () => {
    const e = await setup({
      rootBlockIds: ["b1"],
      blocks: {
        b1: {
          id: "b1",
          type: "paragraph",
          data: { text: [{ text: "كله عريض", marks: { bold: true } }] },
        },
      },
    });

    const output = e.save();
    const inline = output.blocks["b1"]?.data.text as any[];
    expect(inline).toHaveLength(1);
    expect(inline[0].marks).toEqual({ bold: true });
  });

  it("preserves bold across multiple blocks", async () => {
    const e = await setup({
      rootBlockIds: ["b1", "b2"],
      blocks: {
        b1: {
          id: "b1",
          type: "paragraph",
          data: { text: [{ text: "عريض 1", marks: { bold: true } }] },
        },
        b2: {
          id: "b2",
          type: "heading",
          data: {
            text: [{ text: "عريض 2", marks: { bold: true } }],
            level: 2,
          },
        },
      },
    });

    const output = e.save();
    expect((output.blocks["b1"]?.data.text as any[])[0].marks).toEqual({
      bold: true,
    });
    expect((output.blocks["b2"]?.data.text as any[])[0].marks).toEqual({
      bold: true,
    });
    expect(output.blocks["b2"]?.data.level).toBe(2);
  });
});
