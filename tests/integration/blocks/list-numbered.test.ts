import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { List } from "@bloklabs/core/tools";
import { createBlokAdapter } from "../../../src/adapter/blok-adapter.js";
import { listNumberedDefinition } from "../../../src/blocks/list-numbered.js";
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

describe("listNumberedDefinition (T-04-04)", () => {
  it("has the correct Nawat metadata", () => {
    expect(listNumberedDefinition.type).toBe("list-numbered");
    expect(listNumberedDefinition.label.ar).toBe("قائمة مرقمة");
    expect(typeof listNumberedDefinition.defaultData).toBe("function");
    expect((listNumberedDefinition.tool as any).class).toBe(List);
    expect((listNumberedDefinition.tool as any).defaultStyle).toBe("ordered");
  });

  it("defaultData returns a valid ordered ListData payload", () => {
    const data = listNumberedDefinition.defaultData();
    expect(data.style).toBe("ordered"); // يختلف عن النقطية
    expect(data.text).toEqual([{ text: "" }]);
  });

  it("render produces an <li> with the extracted text", () => {
    const liString = listNumberedDefinition.render!(
      {
        id: "l1",
        type: "list-numbered",
        data: { text: "عنصر", style: "ordered" },
      },
      {} as never,
    );
    expect(liString.tagName).toBe("LI");
    expect(liString.textContent).toBe("عنصر");
  });

  it("registers as a Blok tool and round-trips as a numbered list", async () => {
    adapter = createBlokAdapter({
      container,
      locale: "ar",
      tools: {
        "list-ordered": { class: List, defaultStyle: "ordered" },
      },
    });
    await vi.waitFor(
      () => {
        expect(container.children.length).toBeGreaterThan(0);
      },
      { timeout: 2000 },
    );

    const id = await adapter.insertBlock("list-numbered", {
      text: [{ text: "الخطوة الأولى" }],
      style: "ordered",
    });

    const doc = await adapter.save();
    expect(doc.rootBlockIds).toContain(id);

    const block = doc.blocks[id];
    // يجب أن تُترجم data.style="ordered" إلى list-numbered
    expect(block?.type).toBe("list-numbered");
    expect(block?.data.style).toBe("ordered");

    const text = Array.isArray(block?.data.text)
      ? (block?.data.text as any[]).map((n) => n.text).join("")
      : block?.data.text;
    expect(text).toBe("الخطوة الأولى");
  });
});
