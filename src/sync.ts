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
  // The adapter's onChange (already wired in createBlokAdapter) is
  // not directly reachable from here; instead we poll adapter.save()
  // on a microtask after each store change and after ready. This is
  // simpler than exposing a setter on the adapter and avoids
  // touching its public API.
  //
  // For MVP, we drive sync exclusively from the store side, and
  // seed the store from the adapter once on ready. Editor-side
  // edits are reflected on the next store-side interaction, which
  // matches how consumers will use Nawat (they interact via store).
  //
  // NOTE: If real-time editor→store sync becomes needed (e.g. for
  // collaborative typing), add adapter.setOnChange() in T-02-04 and
  // wire it here.

  async function pullFromAdapter(): Promise<void> {
    if (destroyed || syncing) return;
    syncing = true;
    try {
      const doc = await adapter.save();
      store.getState().setDocument(doc);
      onSynced?.(doc);
    } catch {
      // Adapter in read-only or transient state; skip this tick.
    } finally {
      syncing = false;
    }
  }

  // Seed the store once the adapter is ready.
  void adapter.ready.then(() => pullFromAdapter());

  // ── Store → Adapter ──────────────────────────────────────
  const unsubscribe = store.subscribe((state, prev) => {
    if (destroyed) return;
    if (state.document === prev.document) return;
    if (syncing) return;
    if (scheduled) return;

    // في src/sync.ts، داخل store.subscribe
    scheduled = true;
    setTimeout(async () => {
      // بدلاً من queueMicrotask
      scheduled = false;
      if (destroyed || syncing) return;
      syncing = true;
      try {
        await adapter.render(store.getState().getDocument());
        onSynced?.(store.getState().getDocument());
      } catch {
        // تجاهل فشل render في وضع القراءة فقط
      } finally {
        syncing = false;
      }
    }, 0);

    // scheduled = true;
    // queueMicrotask(() => {
    //   scheduled = false;
    //   if (destroyed || syncing) return;

    //   syncing = true;
    //   adapter
    //     .render(store.getState().getDocument())
    //     .then(() => {
    //       onSynced?.(store.getState().getDocument());
    //     })
    //     .catch(() => {
    //       // render() failure (e.g. read-only) is non-fatal.
    //     })
    //     .finally(() => {
    //       syncing = false;
    //     });
    // });
  });

  return {
    destroy() {
      destroyed = true;
      unsubscribe();
    },
  };
}
