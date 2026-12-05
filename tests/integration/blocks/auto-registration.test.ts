import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createEditor } from "../../../src/editor.js";
import {
  hasBlockDefinition,
  getAllBlockDefinitions,
  _resetBlockRegistry,
} from "../../../src/registry.js";
import type { NawatEditor } from "../../../src/types.js";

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

describe("Built-in Blocks Auto-Registration (T-04-06)", () => {
  it("registers all 5 built-in blocks when createEditor is called", async () => {
    // نمسح السجل لضمان أن createEditor هي التي سجلت الكتل
    _resetBlockRegistry();
    
    editor = createEditor({ container, locale: "ar" });
    await vi.waitFor(() => {
      expect(container.children.length).toBeGreaterThan(0);
    }, { timeout: 2000 });

    expect(hasBlockDefinition("paragraph")).toBe(true);
    expect(hasBlockDefinition("heading")).toBe(true);
    expect(hasBlockDefinition("list-bullet")).toBe(true);
    expect(hasBlockDefinition("list-numbered")).toBe(true);
    expect(hasBlockDefinition("quote")).toBe(true);

    const defs = getAllBlockDefinitions();
    expect(defs.length).toBeGreaterThanOrEqual(5);
  });

  it("is idempotent: calling createEditor multiple times does not throw", async () => {
    // إذا لم نحمي registerBlock بـ hasBlockDefinition، سيحدث خطأ "already registered"
    _resetBlockRegistry();
    
    editor = createEditor({ container, locale: "ar" });
    await vi.waitFor(() => {
      expect(container.children.length).toBeGreaterThan(0);
    }, { timeout: 2000 });

    const container2 = document.createElement("div");
    document.body.appendChild(container2);
    
    // المحرر الثاني يجب ألا يرمي خطأ
    const editor2 = createEditor({ container: container2, locale: "ar" });
    await vi.waitFor(() => {
      expect(container2.children.length).toBeGreaterThan(0);
    }, { timeout: 2000 });

    editor2.destroy();
    container2.remove();
  });
});
