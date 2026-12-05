import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { Quote } from "@bloklabs/core/tools";
import { createBlokAdapter } from "../../../src/adapter/blok-adapter.js";
import { quoteDefinition } from "../../../src/blocks/quote.js";
import type { BlokAdapter } from "../../../src/adapter/blok-adapter.js";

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

describe("quoteDefinition (T-04-05)", () => {
  it("has the correct Nawat metadata", () => {
    expect(quoteDefinition.type).toBe("quote");
    expect(quoteDefinition.label.ar).toBe("اقتباس");
    expect(typeof quoteDefinition.defaultData).toBe("function");
    expect(quoteDefinition.tool).toBe(Quote);
  });

  it("defaultData returns an empty text and caption", () => {
    const data = quoteDefinition.defaultData();
    expect(data).toEqual({ text: "", caption: "" });
  });

  it("render produces a <blockquote> with the extracted text", () => {
    const bqString = quoteDefinition.render!(
      { id: "q1", type: "quote", data: { text: "حكمة اليوم", caption: "مجهول" } },
      {} as never,
    );
    expect(bqString.tagName).toBe("BLOCKQUOTE");
    expect(bqString.textContent).toBe("حكمة اليوم");

    const bqArray = quoteDefinition.render!(
      { id: "q2", type: "quote", data: { text: [{ text: "نص مقسم" }], caption: "" } },
      {} as never,
    );
    expect(bqArray.textContent).toBe("نص مقسم");
  });

  it("registers as a Blok tool and round-trips successfully", async () => {
    adapter = createBlokAdapter({
      container,
      locale: "ar",
      tools: { quote: Quote },
    });
    
    await vi.waitFor(() => {
      expect(container.children.length).toBeGreaterThan(0);
    }, { timeout: 2000 });

    const id = await adapter.insertBlock("quote", {
      text: "اقتباس تجريبي",
      caption: "المصدر",
    });
    
    const doc = await adapter.save();
    expect(doc.rootBlockIds).toContain(id);
    
    const block = doc.blocks[id];
    // يجب أن يعود النوع كما هو (quote -> quote)
    expect(block?.type).toBe("quote");
    
    // استخراج النص للتحقق
    const rawText = block?.data.text;
    const plain = Array.isArray(rawText)
      ? rawText.map((n: any) => n.text ?? "").join("")
      : String(rawText ?? "");
      
    expect(plain).toBe("اقتباس تجريبي");
  });
});
