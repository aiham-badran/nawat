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

async function setup(opts: { locale?: "ar" | "en"; data?: DocumentModel } = {}) {
  editor = createEditor({
    container,
    locale: opts.locale ?? "ar",
    data: opts.data,
  });
  await vi.waitFor(() => {
    expect(container.children.length).toBeGreaterThan(0);
  }, { timeout: 2000 });
  await new Promise((r) => setTimeout(r, 20));
  return editor;
}

describe("Direction Resolution (T-06-01)", () => {
  it("sets RTL for Arabic locale with no content", async () => {
    await setup({ locale: "ar" });
    expect(container.getAttribute("dir")).toBe("rtl");
  });

  it("sets LTR for English locale with no content", async () => {
    await setup({ locale: "en" });
    expect(container.getAttribute("dir")).toBe("ltr");
  });

  it("overrides locale when content starts with a strong LTR character", async () => {
    const data: DocumentModel = {
      rootBlockIds: ["b1"],
      blocks: {
        b1: {
          id: "b1",
          type: "paragraph",
          data: { text: "API هذا وصف" },
        },
      },
    };
    await setup({ locale: "ar", data });
    expect(container.getAttribute("dir")).toBe("ltr");
  });

  it("overrides locale when content starts with a strong RTL character", async () => {
    const data: DocumentModel = {
      rootBlockIds: ["b1"],
      blocks: {
        b1: {
          id: "b1",
          type: "paragraph",
          data: { text: "مرحبا API" },
        },
      },
    };
    await setup({ locale: "en", data });
    expect(container.getAttribute("dir")).toBe("rtl");
  });

  it("falls back to locale when content has no strong character", async () => {
    const data: DocumentModel = {
      rootBlockIds: ["b1"],
      blocks: {
        b1: {
          id: "b1",
          type: "paragraph",
          data: { text: "123 !!!" },
        },
      },
    };
    await setup({ locale: "ar", data });
    expect(container.getAttribute("dir")).toBe("rtl");

    const dataEn: DocumentModel = {
      rootBlockIds: ["b1"],
      blocks: {
        b1: {
          id: "b1",
          type: "paragraph",
          data: { text: "123 !!!" },
        },
      },
    };
    const c2 = document.createElement("div");
    document.body.appendChild(c2);
    const e2 = createEditor({ container: c2, locale: "en", data: dataEn });
    await vi.waitFor(() => {
      expect(c2.children.length).toBeGreaterThan(0);
    }, { timeout: 2000 });
    expect(c2.getAttribute("dir")).toBe("ltr");
    e2.destroy();
    c2.remove();
  });

  it("re-evaluates direction when render() replaces content", async () => {
    const e = await setup({ locale: "ar" });
    expect(container.getAttribute("dir")).toBe("rtl");

    e.render({
      rootBlockIds: ["b1"],
      blocks: {
        b1: {
          id: "b1",
          type: "paragraph",
          data: { text: "Hello world" },
        },
      },
    });
    await new Promise((r) => setTimeout(r, 20));

    expect(container.getAttribute("dir")).toBe("ltr");
  });

  it("re-evaluates direction when setLocale() is called", async () => {
    const e = await setup({ locale: "ar" });
    expect(container.getAttribute("dir")).toBe("rtl");

    await e.setLocale("en");
    // With no content, locale governs
    expect(container.getAttribute("dir")).toBe("ltr");
  });
});
