import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { List } from "@bloklabs/core/tools";
import { createBlokAdapter } from "../../../src/adapter/blok-adapter.js";
import { listBulletDefinition } from "../../../src/blocks/list-bullet.js";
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

describe("listBulletDefinition (T-04-03)", () => {
  it("has the correct Nawat metadata", () => {
    expect(listBulletDefinition.type).toBe("list-bullet");
    expect(listBulletDefinition.label.ar).toBe("قائمة نقطية");
    expect(typeof listBulletDefinition.defaultData).toBe("function");
    expect(listBulletDefinition.tool).toBe(List);
  });

  it("defaultData returns a valid unordered ListData payload", () => {
    const data = listBulletDefinition.defaultData();
    expect(data.style).toBe("unordered");
    expect(data.text).toEqual([{ text: "" }]);
  });

  it("render produces an <li> with the extracted text", () => {
    const liString = listBulletDefinition.render!(
      { id: "l1", type: "list-bullet", data: { text: "نص عادي", style: "unordered" } },
      {} as never,
    );
    expect(liString.tagName).toBe("LI");
    expect(liString.textContent).toBe("نص عادي");

    const liArray = listBulletDefinition.render!(
      { id: "l2", type: "list-bullet", data: { text: [{ text: "نص مقسم" }], style: "unordered" } },
      {} as never,
    );
    expect(liArray.textContent).toBe("نص مقسم");
  });

  it("registers as a Blok tool and round-trips as a bulleted list", async () => {
    adapter = createBlokAdapter({
      container,
      locale: "ar",
      tools: { list: List },
    });
    await vi.waitFor(() => {
      expect(container.children.length).toBeGreaterThan(0);
    }, { timeout: 2000 });

    // Insert a bullet list item via Nawat's mapping
    const id = await adapter.insertBlock("list-bullet", {
      text: [{ text: "العنصر الأول" }],
      style: "unordered",
    });
    
    const doc = await adapter.save();
    expect(doc.rootBlockIds).toContain(id);
    const block = doc.blocks[id];
    
    // Should map back to Nawat's list-bullet type
    expect(block?.type).toBe("list-bullet");
    expect(block?.data.style).toBe("unordered");
    
    const text = Array.isArray(block?.data.text) 
      ? (block?.data.text as any[]).map((n) => n.text).join("") 
      : block?.data.text;
    expect(text).toBe("العنصر الأول");
  });
});
