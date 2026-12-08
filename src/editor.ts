import { createBlokAdapter } from "./adapter/blok-adapter.js";
import { resolveDirection } from "./rtl.js";
import { createEditorStore } from "./store.js";
import { createSyncManager } from "./sync.js";
import { hasBlockDefinition, registerBlock } from "./registry.js";
import { BUILTIN_DEFINITIONS, getBuiltinToolsMap } from "./blocks/index.js";
import type { EditorOptions, NawatEditor, DocumentModel } from "./types.js";

/**
 * Extract the plain text of the first block in the document (if any).
 * Used to resolve the initial text direction from content, not just locale.
 */
function getFirstBlockText(data?: DocumentModel): string | undefined {
  if (!data || data.rootBlockIds.length === 0) return undefined;
  const firstId = data.rootBlockIds[0];
  const block = data.blocks[firstId!];
  if (!block) return undefined;

  const text = block.data.text;
  if (typeof text === "string") return text;
  if (Array.isArray(text)) {
    return text.map((n: any) => n.text ?? "").join("");
  }
  return undefined;
}

export function createEditor(options: EditorOptions): NawatEditor {
  const {
    container,
    locale,
    data,
    onChange,
    onSave,
    onReady,
    theme,
    slashMenu = true,
  } = options;

  // 1. Register built-in blocks (idempotent)
  for (const def of BUILTIN_DEFINITIONS) {
    if (!hasBlockDefinition(def.type)) {
      registerBlock(def);
    }
  }

  // 2. Resolve initial direction from locale + first block's content
  const initialDirection = resolveDirection(locale, getFirstBlockText(data));
  container.setAttribute("dir", initialDirection);

  container.classList.add("nawat-editor");
  if (theme) {
    for (const [key, value] of Object.entries(theme)) {
      container.style.setProperty(key, value);
    }
  }

  // 3. Initialize state and engine
  const store = createEditorStore(data, locale);
  // Ensure the store's direction matches the resolved one
  store.getState().setDirection(initialDirection);

  const adapter = createBlokAdapter({
    container,
    locale,
    data,
    tools: getBuiltinToolsMap(),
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
      // Re-evaluate direction based on new content
      const newDir = resolveDirection(
        store.getState().locale,
        getFirstBlockText(nextData),
      );
      container.setAttribute("dir", newDir);
      store.getState().setDirection(newDir);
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
      // Re-evaluate direction: locale + current content
      const currentText = getFirstBlockText(store.getState().getDocument());
      const newDir = resolveDirection(nextLocale, currentText);
      container.setAttribute("dir", newDir);
      store.getState().setDirection(newDir);
      await adapter.setLocale(nextLocale);
    },

    toggleSlashMenu(forceState) {
      adapter.toggleSlashMenu(forceState);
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
