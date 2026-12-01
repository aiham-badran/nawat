import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createEditorStore, type EditorStore } from "../../src/store.js";
import {
  createBlokAdapter,
  type BlokAdapter,
} from "../../src/adapter/blok-adapter.js";
import { createSyncManager, type SyncManager } from "../../src/sync.js";

let container: HTMLElement;
let store: EditorStore;
let adapter: BlokAdapter | null = null;
let sync: SyncManager | null = null;

beforeEach(() => {
  container = document.createElement("div");
  container.id = `editor-${Math.random().toString(36).slice(2)}`;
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

async function setup(): Promise<void> {
  adapter = createBlokAdapter({ container, locale: "ar" });
  sync = createSyncManager({ store, adapter });
  await adapter.ready;
  // Allow the initial pullFromAdapter microtask to run.
  await new Promise((r) => setTimeout(r, 0));
}

describe("createSyncManager", () => {
  it("seeds the store from the adapter on ready", async () => {
    await setup();
    const doc = store.getState().getDocument();
    expect(doc).toHaveProperty("rootBlockIds");
    expect(doc).toHaveProperty("blocks");
  });

  it("pushes store changes to the adapter (render)", async () => {
    await setup();

    store.getState().addBlock("paragraph", { text: [{ text: "من المتجر" }] });
    // Allow scheduled microtask + adapter.render() to complete.
    await new Promise((r) => setTimeout(r, 10));

    await vi.waitFor(
      async () => {
        const doc = await adapter!.save();
        expect(doc.rootBlockIds.length).toBeGreaterThan(0);
      },
      { timeout: 1000 },
    );
  });

  it("does not loop when store changes propagate to adapter", async () => {
    await setup();

    let renders = 0;
    const originalRender = adapter!.render.bind(adapter!);
    adapter!.render = async (doc) => {
      renders++;
      return originalRender(doc);
    };

    store.getState().addBlock("paragraph", { text: [{ text: "س" }] });
    await new Promise((r) => setTimeout(r, 20));

    // Exactly one render per store change (microtask-debounced, no loop).
    expect(renders).toBe(1);
  });

  it("fires onSynced after a successful sync", async () => {
    let syncedCount = 0;
    adapter = createBlokAdapter({ container, locale: "ar" });
    sync = createSyncManager({
      store,
      adapter,
      onSynced: () => {
        syncedCount++;
      },
    });
    await adapter.ready;
    await new Promise((r) => setTimeout(r, 0));

    // Initial seed counts as one sync.
    expect(syncedCount).toBeGreaterThanOrEqual(1);
  });

  it("destroy() stops listening to the store", async () => {
    await setup();
    sync!.destroy();
    sync = null;

    let renders = 0;
    const originalRender = adapter!.render.bind(adapter!);
    adapter!.render = async (doc) => {
      renders++;
      return originalRender(doc);
    };

    store.getState().addBlock("paragraph");
    await new Promise((r) => setTimeout(r, 20));
    expect(renders).toBe(0);
  });

  it("is idempotent: destroy() twice is safe", async () => {
    await setup();
    const s = sync!;
    s.destroy();
    expect(() => s.destroy()).not.toThrow();
    sync = null;
  });

  it("syncs adapter changes back to the store via setOnChange", async () => {
    await setup();

    // Performing a programmatic change within the input (simulating user input)
    const newId = await adapter!.insertBlock("paragraph", {
      text: [{ text: "كتبت داخل المحرر" }],
    });

    // We're waiting until it's complete+notifyChange (microtask + async)
    await vi.waitFor(
      () => {
        const doc = store.getState().getDocument();
        expect(doc.rootBlockIds).toContain(newId);
      },
      { timeout: 1000 },
    );

    const block = store.getState().getDocument().blocks[newId];
    expect(block?.type).toBe("paragraph");
  });

  it("does not loop when adapter changes propagate to the store", async () => {
    await setup();

    let renders = 0;
    const originalRender = adapter!.render.bind(adapter!);
    adapter!.render = async (doc) => {
      renders++;
      return originalRender(doc);
    };

    // Switch from Converter -> Store -> Converter
    await adapter!.insertBlock("paragraph", { text: [{ text: "س" }] });

    // We’ll wait a bit to see if the loop will occur
    await new Promise((r) => setTimeout(r, 50));

    // A render must occur at most once (or zero times, if syncing successfully prevents it).
    expect(renders).toBeLessThanOrEqual(1);
  });
});
