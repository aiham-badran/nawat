/**
 * Nawat — Arabic Block Editor Core
 * Public API factory: createEditor() (PRD §7.2 / FR-01, FR-08).
 *
 * This module orchestrates the store, the Blok adapter, and the sync
 * manager to provide a single, consumer-friendly interface.
 */

import { createBlokAdapter } from "./adapter/blok-adapter.js";
import { resolveDirection } from "./rtl.js";
import { createEditorStore } from "./store.js";
import { createSyncManager } from "./sync.js";
import type { EditorOptions, NawatEditor } from "./types.js";

export function createEditor(options: EditorOptions): NawatEditor {
  const { container, locale, data, onChange, onSave, onReady } = options;

  // 1. Set initial direction based on locale
  container.setAttribute("dir", resolveDirection(locale));

  // 2. Initialize state and engine
  const store = createEditorStore(data, locale);

  const adapter = createBlokAdapter({
    container,
    locale,
    data,
  });

  // 3. Connect them bidirectionally
  let isInitialized = false;

  const sync = createSyncManager({
    store,
    adapter,
    onSynced: (doc) => {
      if (!isInitialized) {
        isInitialized = true;
        return;
      }
      if (onChange) onChange(doc);
    },
  });
  let isDestroyed = false;

  // 4. Signal readiness (after engine mounts)
  void adapter.ready.then(() => {
    if (onReady) onReady();
  });

  // 5. Return the public API
  return {
    save() {
      const doc = store.getState().getDocument();
      if (onSave) onSave(doc);
      return doc;
    },

    render(nextData) {
      // Updating the store triggers the sync manager,
      // which pushes the new data to the adapter.
      store.getState().setDocument(nextData);
    },

    getDocument() {
      return store.getState().getDocument();
    },

    setReadOnly(value) {
      adapter.setReadOnly(value);
    },

    isReadOnly() {
      return adapter.isReadOnly();
    },

    async setLocale(nextLocale) {
      // Update store (which updates direction via resolveDirection)
      store.getState().setLocale(nextLocale);

      // Update DOM attribute for immediate visual feedback
      container.setAttribute("dir", resolveDirection(nextLocale));

      // Update engine (translates internal Blok UI)
      await adapter.setLocale(nextLocale);
    },

    destroy() {
      if (isDestroyed) return;
      isDestroyed = true;
      sync.destroy();
      adapter.destroy();
      container.innerHTML = "";
    },
  };
}
