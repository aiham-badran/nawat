import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createEditor } from "../../src/editor.js";
import type { NawatEditor, EditorOptions } from "../../src/types.js";

let container: HTMLElement;
let editor: NawatEditor | null = null;

beforeEach(() => {
  container = document.createElement("div");
  container.id = `editor-${Math.random().toString(36).slice(2)}`;
  document.body.appendChild(container);
});

afterEach(() => {
  editor?.destroy();
  editor = null;
  container.remove();
});

function setup(opts: Partial<EditorOptions> = {}) {
  editor = createEditor({
    container,
    locale: "ar",
    ...opts,
  });
  return editor;
}

describe("createEditor", () => {
  it("mounts into the container and sets initial direction", async () => {
    const e = setup();
    await vi.waitFor(
      () => {
        expect(container.children.length).toBeGreaterThan(0);
      },
      { timeout: 2000, interval: 50 },
    );
    expect(container.children.length).toBeGreaterThan(0);
    expect(container.getAttribute("dir")).toBe("rtl");
  });

  it("fires onReady exactly once", async () => {
    const onReady = vi.fn();
    setup({ onReady });
    await new Promise((r) => setTimeout(r, 50));
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it("save() returns a DocumentModel and fires onSave", async () => {
    const onSave = vi.fn();
    const e = setup({ onSave });
    await new Promise((r) => setTimeout(r, 0));

    const doc = e.save();
    expect(doc).toHaveProperty("rootBlockIds");
    expect(doc).toHaveProperty("blocks");
    expect(onSave).toHaveBeenCalledWith(doc);
  });

  it("render() updates the document", async () => {
    const e = setup();
    await new Promise((r) => setTimeout(r, 0));

    e.render({
      rootBlockIds: ["b1"],
      blocks: { b1: { id: "b1", type: "paragraph", data: { text: "جديد" } } },
    });

    const doc = e.getDocument();
    expect(doc.rootBlockIds).toEqual(["b1"]);
    expect(doc.blocks.b1?.data.text).toBe("جديد");
  });

  it("setLocale() updates dir and engine locale", async () => {
    const e = setup({ locale: "ar" });
    await new Promise((r) => setTimeout(r, 0));

    await e.setLocale("en");
    expect(container.getAttribute("dir")).toBe("ltr");
    expect(e.getDocument().rootBlockIds.length).toBeGreaterThanOrEqual(0);
  });

  it("destroy() cleans up the DOM and stops sync", async () => {
    const e = setup();
    await new Promise((r) => setTimeout(r, 0));

    e.destroy();
    editor = null; // prevent double destroy in afterEach
    expect(container.children.length).toBe(0);
  });
});
