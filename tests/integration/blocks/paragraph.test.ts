import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { Paragraph } from "@bloklabs/core/tools";
import { createBlokAdapter } from "../../../src/adapter/blok-adapter.js";
import { paragraphDefinition } from "../../../src/blocks/paragraph.js";
import type { BlokAdapter } from "../../../src/adapter/blok-adapter.js";
import type { BlockDefinition } from "../../../src/types.js";

let container: HTMLElement;
let adapter: BlokAdapter | null = null;

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
});

afterEach(() => {
  adapter?.destroy();
  adapter = null;
  container.remove();
});

describe("paragraphDefinition (T-04-01)", () => {
  it("has the correct Nawat metadata", () => {
    expect(paragraphDefinition.type).toBe("paragraph");
    expect(paragraphDefinition.label.ar).toBe("فقرة");
    expect(typeof paragraphDefinition.defaultData).toBe("function");
    expect(paragraphDefinition.tool).toBe(Paragraph);
  });

  it("defaultData returns an empty text payload", () => {
    const data = paragraphDefinition.defaultData();
    expect(data).toEqual({ text: "" });
  });

  it("render produces a <p> element with plain text", () => {
    const el = paragraphDefinition.render!(
      { id: "b1", type: "paragraph", data: { text: "مرحبا" } },
      {} as never,
    );
    expect(el.tagName).toBe("P");
    expect(el.textContent).toBe("مرحبا");
  });

  it("registers as a Blok tool and round-trips through save()", async () => {
    adapter = createBlokAdapter({
      container,
      locale: "ar",
      tools: { paragraph: Paragraph },
    });
    await vi.waitFor(
      () => {
        expect(container.children.length).toBeGreaterThan(0);
      },
      { timeout: 2000 },
    );

    // إدراج فقرة برمجيًا
    const id = await adapter.insertBlock("paragraph", { text: "نص تجريبي" });
    const doc = await adapter.save();

    expect(doc.rootBlockIds).toContain(id);
    const block = doc.blocks[id];
    expect(block?.type).toBe("paragraph");

    // استخراج النص العادي من RichText
    const rawText = block?.data.text;
    const plain = Array.isArray(rawText)
      ? rawText.map((n: any) => n.text ?? "").join("")
      : String(rawText ?? "");
    expect(plain).toBe("نص تجريبي");
  });
});
