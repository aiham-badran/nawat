// Nawat — Arabic Block Editor Core
// Public surface.

export type {
  Block,
  BlockApi,
  BlockDefinition,
  BlockType,
  Direction,
  DocumentModel,
  EditorOptions,
  Locale,
  NawatEditor,
} from "./types.js";

export {
  createBlockRegistry,
  getAllBlockDefinitions,
  getBlockDefinition,
  hasBlockDefinition,
  registerBlock,
} from "./registry.js";
export type { BlockRegistry } from "./registry.js";

export { resolveDirection } from "./rtl.js";

export { createBlokAdapter, BUILTIN_BLOCK_TYPES } from "./adapter/blok-adapter.js";
export type { BlokAdapter } from "./adapter/blok-adapter.js";

export { createEditorStore } from "./store.js";
export type { EditorStore, EditorStoreState } from "./store.js";

export { createSyncManager } from "./sync.js";
export type { SyncManager } from "./sync.js";

// The main public API
export { createEditor } from "./editor.js";
