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

describe("Link Inline Tool (T-05-03)", () => {
  it("persists a link mark through render() → save() round-trip", async () => {
    const input: DocumentModel = {
      rootBlockIds: ["b1"],
      blocks: {
        b1: {
          id: "b1",
          type: "paragraph",
          data: {
            text: [
              { text: "زر " },
              {
                text: "هنا",
                marks: {
                  link: {
                    href: "https://example.com",
                    target: "_blank",
                    rel: "nofollow",
                  },
                },
              },
              { text: " للمزيد" },
            ],
          },
        },
      },
    };

    const e = await setup(input);
    const output = e.save();

    const inline = output.blocks["b1"]?.data.text as any[];
    expect(inline).toHaveLength(3);
    expect(inline[0].text).toBe("زر ");
    expect(inline[0].marks).toBeUndefined();

    expect(inline[1].text).toBe("هنا");
    expect(inline[1].marks.link.href).toBe("https://example.com");
    expect(inline[1].marks.link.target).toBe("_blank");
    expect(inline[1].marks.link.rel).toBe("nofollow");

    expect(inline[2].text).toBe(" للمزيد");
    expect(inline[2].marks).toBeUndefined();
  });

  it("handles a paragraph with only linked text", async () => {
    const e = await setup({
      rootBlockIds: ["b1"],
      blocks: {
        b1: {
          id: "b1",
          type: "paragraph",
          data: {
            text: [
              {
                text: "الرابط بالكامل",
                marks: {
                  link: { href: "https://example.com", target: "_self", rel: "noopener" },
                },
              },
            ],
          },
        },
      },
    });

    const output = e.save();
    const inline = output.blocks["b1"]?.data.text as any[];
    expect(inline).toHaveLength(1);
    expect(inline[0].marks.link.href).toBe("https://example.com");
  });

  it("preserves link marks across multiple blocks", async () => {
    const e = await setup({
      rootBlockIds: ["b1", "b2"],
      blocks: {
        b1: {
          id: "b1",
          type: "paragraph",
          data: {
            text: [
              {
                text: "رابط 1",
                marks: { link: { href: "https://a.com", target: "_blank", rel: "nofollow" } },
              },
            ],
          },
        },
        b2: {
          id: "b2",
          type: "heading",
          data: {
            text: [
              {
                text: "رابط 2",
                marks: { link: { href: "https://b.com", target: "_blank", rel: "nofollow" } },
              },
            ],
            level: 2,
          },
        },
      },
    });

    const output = e.save();
    expect((output.blocks["b1"]?.data.text as any[])[0].marks.link.href).toBe("https://a.com");
    expect((output.blocks["b2"]?.data.text as any[])[0].marks.link.href).toBe("https://b.com");
    expect(output.blocks["b2"]?.data.level).toBe(2);
  });

  it("supports combined link + bold + italic marks", async () => {
    const e = await setup({
      rootBlockIds: ["b1"],
      blocks: {
        b1: {
          id: "b1",
          type: "paragraph",
          data: {
            text: [
              { text: "عادي " },
              {
                text: "رابط عريض ومائل",
                marks: {
                  bold: true,
                  italic: true,
                  link: { href: "https://example.com", target: "_blank", rel: "nofollow" },
                },
              },
            ],
          },
        },
      },
    });

    const output = e.save();
    const inline = output.blocks["b1"]?.data.text as any[];
    expect(inline[1].marks).toHaveProperty("bold", true);
    expect(inline[1].marks).toHaveProperty("italic", true);
    expect(inline[1].marks.link.href).toBe("https://example.com");
  });
});
