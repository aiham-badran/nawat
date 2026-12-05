import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { Header } from "@bloklabs/core/tools";
import { createBlokAdapter } from "../../../src/adapter/blok-adapter.js";
import { headingDefinition } from "../../../src/blocks/heading.js";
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

describe("headingDefinition (T-04-02)", () => {
  it("has the correct Nawat metadata", () => {
    expect(headingDefinition.type).toBe("heading");
    expect(headingDefinition.label.ar).toBe("عنوان");
    expect(typeof headingDefinition.defaultData).toBe("function");
    expect(headingDefinition.tool).toBe(Header);
  });

  it("defaultData returns an empty text payload with level 1", () => {
    const data = headingDefinition.defaultData();
    expect(data).toEqual({ text: "", level: 1 });
  });

  it("render produces an <h1> or <h2> based on level", () => {
    const h1 = headingDefinition.render!(
      { id: "h1", type: "heading", data: { text: "عنوان 1", level: 1 } },
      {} as never,
    );
    expect(h1.tagName).toBe("H1");
    expect(h1.textContent).toBe("عنوان 1");

    const h2 = headingDefinition.render!(
      { id: "h2", type: "heading", data: { text: "عنوان 2", level: 2 } },
      {} as never,
    );
    expect(h2.tagName).toBe("H2");
  });

  it("clamps invalid levels to 1..6 in render", () => {
    const h9 = headingDefinition.render!(
      { id: "h9", type: "heading", data: { text: "x", level: 9 } },
      {} as never,
    );
    expect(h9.tagName).toBe("H6"); // clamped

    const h0 = headingDefinition.render!(
      { id: "h0", type: "heading", data: { text: "x", level: 0 } },
      {} as never,
    );
    expect(h0.tagName).toBe("H1"); // clamped
  });

  it("registers as a Blok tool and round-trips heading levels", async () => {
    adapter = createBlokAdapter({
      container,
      locale: "ar",
      tools: { header: Header },
    });
    await vi.waitFor(() => {
      expect(container.children.length).toBeGreaterThan(0);
    }, { timeout: 2000 });

    // إدراج عنوان من المستوى 2
    const id = await adapter.insertBlock("heading", {
      text: "عنوان تجريبي",
      level: 2,
    });
    const doc = await adapter.save();

    expect(doc.rootBlockIds).toContain(id);
    const block = doc.blocks[id];
    
    // يجب أن يعود النوع إلى "heading" (وليس "header") بفضل طبقة التحويل
    expect(block?.type).toBe("heading");
    expect(block?.data.level).toBe(2);
  });
});
