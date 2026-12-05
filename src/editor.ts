import { createBlokAdapter } from "./adapter/blok-adapter.js";
import { resolveDirection } from "./rtl.js";
import { createEditorStore } from "./store.js";
import { createSyncManager } from "./sync.js";
import { hasBlockDefinition, registerBlock } from "./registry.js";
import { BUILTIN_DEFINITIONS, getBuiltinToolsMap } from "./blocks/index.js";
import type { EditorOptions, NawatEditor } from "./types.js";

export function createEditor(options: EditorOptions): NawatEditor {
  const { container, locale, data, onChange, onSave, onReady } = options;

  // 1. Register built-in blocks (idempotent)
  for (const def of BUILTIN_DEFINITIONS) {
    if (!hasBlockDefinition(def.type)) {
      registerBlock(def);
    }
  }

  // 2. Set initial direction based on locale
  container.setAttribute("dir", resolveDirection(locale));

  // 3. Initialize state and engine
  const store = createEditorStore(data, locale);

  const adapter = createBlokAdapter({
    container,
    locale,
    data,
    tools: getBuiltinToolsMap(), // تمرير الأدوات المبنية
  });

  // 4. Connect them bidirectionally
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

  // 5. Signal readiness
  void adapter.ready.then(() => {
    if (!isDestroyed && onReady) onReady();
  });

  return {
    save() {
      const doc = store.getState().getDocument();
      if (onSave) onSave(doc);
      return doc;
    },

    render(nextData) {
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
      store.getState().setLocale(nextLocale);
      container.setAttribute("dir", resolveDirection(nextLocale));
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
