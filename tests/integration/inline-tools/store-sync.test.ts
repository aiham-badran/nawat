import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { createEditorStore } from "../../../src/store.js";
import { createBlokAdapter } from "../../../src/adapter/blok-adapter.js";
import { createSyncManager } from "../../../src/sync.js";
import { getBuiltinToolsMap } from "../../../src/blocks/index.js";
import type { EditorStore } from "../../../src/store.js";
import type { BlokAdapter } from "../../../src/adapter/blok-adapter.js";
import type { SyncManager } from "../../../src/sync.js";

let container: HTMLElement;
let store: EditorStore;
let adapter: BlokAdapter | null = null;
let sync: SyncManager | null = null;

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  store = createEditorStore();
});

afterEach(() => {
  sync?.destroy();
  sync = null;
  adapter?.destroy();
  adapter = null;
  container.remove();
});

async function setup() {
  adapter = createBlokAdapter({
    container,
    locale: "ar",
    tools: getBuiltinToolsMap(), // يمرر Bold, Italic, Link
  });
  sync = createSyncManager({ store, adapter });
  await adapter.ready;
  await new Promise((r) => setTimeout(r, 10));
}

describe("Inline Tools → Store Sync (T-05-04)", () => {
  it("updates the store with bold marks applied via the adapter", async () => {
    await setup();

    // 1. إدراج كتلة عادية عبر المحرك
    const id = await adapter!.insertBlock("paragraph", { text: "عادي" });
    await new Promise((r) => setTimeout(r, 20));
    
    // التأكد من وصولها للمتجر
    expect(store.getState().getDocument().blocks[id]).toBeDefined();

    // 2. محاكاة تطبيق "عريض" (كما يحدث عند النقر في الواجهة)
    await adapter!.updateBlock(id, {
      text: [
        { text: "عادي " },
        { text: "عريض", marks: { bold: true } },
      ],
    });

    // 3. ننتظر المزامنة (microtask -> SyncManager)
    await new Promise((r) => setTimeout(r, 50));

    // 4. نتأكد من أن المتجر يعكس العلامة الجديدة
    const doc = store.getState().getDocument();
    const block = doc.blocks[id];
    const inline = block?.data.text as any[];
    
    expect(inline).toHaveLength(2);
    expect(inline[1].text).toBe("عريض");
    expect(inline[1].marks).toEqual({ bold: true });
  });

  it("updates the store with combined italic and link marks", async () => {
    await setup();
    const id = await adapter!.insertBlock("paragraph", { text: "نص" });
    await new Promise((r) => setTimeout(r, 20));

    // محاكاة تطبيق "مائل" + "رابط" معاً
    await adapter!.updateBlock(id, {
      text: [
        { text: "اضغط " },
        { 
          text: "هنا", 
          marks: { 
            italic: true, 
            link: { href: "https://example.com", target: "_blank", rel: "nofollow" } 
          } 
        },
      ],
    });

    await new Promise((r) => setTimeout(r, 50));

    const doc = store.getState().getDocument();
    const inline = doc.blocks[id]?.data.text as any[];

    expect(inline[1].marks.italic).toBe(true);
    expect(inline[1].marks.link.href).toBe("https://example.com");
  });
});
