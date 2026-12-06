import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createEditor } from "../../src/editor.js";
import type { NawatEditor } from "../../src/types.js";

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
  editor = createEditor({ container, locale: "ar", slashMenu: true });
  await vi.waitFor(
    () => {
      expect(container.children.length).toBeGreaterThan(0);
    },
    { timeout: 2000 },
  );
  await new Promise((r) => setTimeout(r, 20));
  return editor;
}

describe("Slash Menu (T-07-01)", () => {
  it("toggles the slash menu safely without throwing", async () => {
    const e = await setup();
    expect(() => e.toggleSlashMenu(true)).not.toThrow();
    expect(() => e.toggleSlashMenu(false)).not.toThrow();
    expect(() => e.toggleSlashMenu()).not.toThrow(); // toggle (no argument)
  });

  it("keeps the editor functional after toggling the slash menu", async () => {
    const e = await setup();
    e.toggleSlashMenu(true);
    e.toggleSlashMenu(false);

    // نتحقق من أن المحرر ما زال يعمل (يمكن الحفظ)
    const doc = e.save();
    expect(doc).toHaveProperty("rootBlockIds");
    expect(doc).toHaveProperty("blocks");
  });
});
