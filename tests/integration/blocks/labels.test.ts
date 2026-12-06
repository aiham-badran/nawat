import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { createEditor } from "../../../src/editor.js";
import {
  getAllBlockDefinitions,
  _resetBlockRegistry,
  registerBlock,
} from "../../../src/registry.js";
import type { NawatEditor } from "../../../src/types.js";

let container: HTMLElement;
let editor: NawatEditor | null = null;

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  _resetBlockRegistry(); // نبدأ بسجل نظيف
});

afterEach(() => {
  editor?.destroy();
  editor = null;
  container.remove();
});

describe("Bilingual Labels (T-07-02)", () => {
  it("all built-in blocks provide both ar and en labels", async () => {
    // استدعاء createEditor يقوم بتسجيل الكتل المدمجة
    editor = createEditor({ container, locale: "ar" });

    const defs = getAllBlockDefinitions();
    expect(defs.length).toBeGreaterThanOrEqual(5);

    for (const def of defs) {
      expect(def.label.ar).toBeDefined();
      expect(typeof def.label.ar).toBe("string");
      expect(def.label.ar.length).toBeGreaterThan(0);

      expect(def.label.en).toBeDefined();
      expect(typeof def.label.en).toBe("string");
      expect(def.label.en!.length).toBeGreaterThan(0);
    }
  });

  it("provides the correct English translations for built-in blocks", async () => {
    editor = createEditor({ container, locale: "ar" });
    const defs = getAllBlockDefinitions();

    const paragraph = defs.find((d) => d.type === "paragraph");
    expect(paragraph?.label.en).toBe("Paragraph");

    const heading = defs.find((d) => d.type === "heading");
    expect(heading?.label.en).toBe("Heading");

    const bullet = defs.find((d) => d.type === "list-bullet");
    expect(bullet?.label.en).toBe("Bulleted List");

    const numbered = defs.find((d) => d.type === "list-numbered");
    expect(numbered?.label.en).toBe("Numbered List");

    const quote = defs.find((d) => d.type === "quote");
    expect(quote?.label.en).toBe("Quote");
  });

  it("does not affect the editor if an optional en label is missing (custom block)", () => {
    // التأكد من أن السجل لا يزال يقبل كتلة بدون en
    expect(() => {
      registerBlock({
        type: "custom-no-en",
        label: { ar: "مخصص" }, // بدون en
        defaultData: () => ({}),
        render: () => document.createElement("div"),
      });
    }).not.toThrow();
  });
});
