import { describe, it, expect, beforeEach, afterEach } from "vitest";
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

async function setup() {
  editor = createEditor({ container, locale: "ar" });
  await vi.waitFor(
    () => {
      expect(container.children.length).toBeGreaterThan(0);
    },
    { timeout: 2000 },
  );
  await new Promise((r) => setTimeout(r, 10)); // wait for onReady
  return editor;
}

describe("Round-trip: render() → save() (AC-03)", () => {
  it("preserves a simple paragraph document exactly", async () => {
    const e = await setup();

    const input: DocumentModel = {
      rootBlockIds: ["b1", "b2"],
      blocks: {
        b1: {
          id: "b1",
          type: "paragraph",
          data: { text: [{ text: "الفقرة الأولى" }] },
        },
        b2: {
          id: "b2",
          type: "paragraph",
          data: { text: [{ text: "الفقرة الثانية" }] },
        },
      },
    };

    e.render(input);
    await new Promise((r) => setTimeout(r, 10)); // allow sync

    const output = e.save();

    // Exact structural and data equality
    expect(output).toEqual(input);
  });

  it("preserves mixed block types (paragraph, heading, quote)", async () => {
    const e = await setup();

    const input: DocumentModel = {
      rootBlockIds: ["h1", "p1", "q1"],
      blocks: {
        h1: {
          id: "h1",
          type: "heading",
          data: { text: [{ text: "عنوان رئيسي" }], level: 1 },
        },
        p1: {
          id: "p1",
          type: "paragraph",
          data: { text: [{ text: "نص عادي" }] },
        },
        q1: {
          id: "q1",
          type: "quote",
          data: { text: [{ text: "اقتباس ملهم" }], caption: "" },
        },
      },
    };

    e.render(input);
    await new Promise((r) => setTimeout(r, 10));

    const output = e.save();
    expect(output).toEqual(input);
  });

  it("preserves rich text inline marks (bold, italic)", async () => {
    const e = await setup();

    const input: DocumentModel = {
      rootBlockIds: ["b1"],
      blocks: {
        b1: {
          id: "b1",
          type: "paragraph",
          data: {
            text: [
              { text: "كلمة " },
              { text: "عريضة", marks: ["bold"] },
              { text: " وكلمة " },
              { text: "مائلة", marks: ["italic"] },
            ],
          },
        },
      },
    };

    e.render(input);
    await new Promise((r) => setTimeout(r, 10));

    const output = e.save();
    // Blok might normalize mark ordering, but the text and types must match
    const outText = output.blocks["b1"]?.data.text as any[];
    expect(outText.length).toBe(4);
    expect(outText[1].text).toBe("عريضة");
    expect(outText[1].marks).toContain("bold");
    expect(outText[3].text).toBe("مائلة");
    expect(outText[3].marks).toContain("italic");
  });

  it("handles an empty document gracefully", async () => {
    const e = await setup();

    e.render({ rootBlockIds: [], blocks: {} });
    await new Promise((r) => setTimeout(r, 10));

    const output = e.save();
    expect(output.rootBlockIds).toEqual([]);
    expect(output.blocks).toEqual({});
  });

  it("preserves ids across multiple round-trips (idempotency)", async () => {
    const e = await setup();

    const input: DocumentModel = {
      rootBlockIds: ["x1"],
      blocks: {
        x1: {
          id: "x1",
          type: "paragraph",
          data: { text: [{ text: "مستقر" }] },
        },
      },
    };

    // Trip 1
    e.render(input);
    await new Promise((r) => setTimeout(r, 10));
    const out1 = e.save();
    expect(out1.rootBlockIds).toEqual(["x1"]);

    // Trip 2 (re-render the output)
    e.render(out1);
    await new Promise((r) => setTimeout(r, 10));
    const out2 = e.save();

    // Trip 3
    e.render(out2);
    await new Promise((r) => setTimeout(r, 10));
    const out3 = e.save();

    expect(out3).toEqual(input);
  });
});
