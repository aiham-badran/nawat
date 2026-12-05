/**
 * Nawat — Arabic Block Editor Core
 * Bidirectional sync between the Zustand store and a BlokAdapter.
 *
 * Design:
 * - `syncing` flag prevents feedback loops (store → adapter → store → …).
 * - Store → Adapter: subscribe to the whole document; on change, push
 *   to adapter.render() unless the change originated from the adapter.
 * - Adapter → Store: adapter's onChange pushes into store.setDocument()
 *   unless the change originated from the store.
 * - Sync is microtask-debounced to coalesce rapid keystrokes.
 */

import type { BlokAdapter } from "./adapter/blok-adapter.js";
import type { EditorStore } from "./store.js";
import type { DocumentModel } from "./types.js";

export interface SyncManager {
  /** Stop listening and release subscriptions. */
  destroy: () => void;
}

export interface CreateSyncManagerOptions {
  store: EditorStore;
  adapter: BlokAdapter;
  /** Optional hook fired after a successful sync (either direction). */
  onSynced?: (doc: DocumentModel) => void;
}

export function createSyncManager(
  options: CreateSyncManagerOptions,
): SyncManager {
  const { store, adapter, onSynced } = options;

  let syncing = false;
  let scheduled = false;
  let destroyed = false;

  // ── Adapter → Store ──────────────────────────────────────
  adapter.setOnChange(async (doc) => {
    if (destroyed || syncing) return;
    syncing = true;
    try {
      store.getState().setDocument(doc);
      onSynced?.(doc);
    } finally {
      syncing = false;
    }
  });

  // ── Adapter → Store (Initial seed) ───────────────────────
  async function pullFromAdapter(): Promise<void> {
    if (destroyed || syncing) return;
    syncing = true;
    try {
      const doc = await adapter.save();
      if (destroyed) return;
      store.getState().setDocument(doc);
      onSynced?.(doc);
    } catch {
      // Adapter in read-only or transient state; skip this tick.
    } finally {
      syncing = false;
    }
  }

  void adapter.ready.then(() => pullFromAdapter());

  // ── Store → Adapter ──────────────────────────────────────
  const unsubscribe = store.subscribe((state, prev) => {
    if (destroyed) return;
    if (state.document === prev.document) return;
    if (syncing) return;
    if (scheduled) return;

    scheduled = true;
    setTimeout(async () => {
      scheduled = false;
      if (destroyed || syncing) return;

      syncing = true;
      try {
        await adapter.render(store.getState().getDocument());
        if (destroyed) return;
        onSynced?.(store.getState().getDocument());
      } catch {
        // Ignore render failure (e.g. read-only)
      } finally {
        syncing = false;
      }
    }, 0);
  });

  return {
    destroy() {
      destroyed = true;
      adapter.setOnChange(null);
      unsubscribe();
    },
  };
}
