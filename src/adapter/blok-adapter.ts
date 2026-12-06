/**
 * Nawat — Arabic Block Editor Core
 * Blok Adapter (PRD §7.1 / NFR-05).
 *
 * This is the ONLY file in Nawat that imports from @bloklabs/core.
 * Everything above this layer talks to the BlokAdapter interface,
 * never to Blok directly. Replacing the engine later means
 * rewriting this file only.
 */

import { Blok } from "@bloklabs/core";
import { Header, List, Paragraph, Quote } from "@bloklabs/core/tools";
import type {
  Block,
  BlockType,
  Direction,
  DocumentModel,
  Locale,
} from "../types.js";

/**
 * Extract Blok's configuration object from the constructor's union type
 * (string | BlokConfig | undefined) before indexing into it.
 */
type BlokConfigType = Extract<ConstructorParameters<typeof Blok>[0], object>;

/** Exact type of the tools map expected by Blok's constructor. */
export type BlokToolsMap = NonNullable<BlokConfigType["tools"]>;

// ─────────────────────────────────────────────────────────────
// Public adapter interface
// ─────────────────────────────────────────────────────────────

export interface BlokAdapter {
  /** Resolves when Blok is fully mounted and ready. */
  readonly ready: Promise<void>;
  /** Serialize current content to Nawat's DocumentModel. */
  save: () => Promise<DocumentModel>;
  /** Replace the document with the given one. */
  render: (data: DocumentModel) => Promise<void>;
  /** Insert a block at a given index (or append if omitted). */
  insertBlock: (
    type: BlockType,
    data?: Record<string, unknown>,
    index?: number,
  ) => Promise<string>;
  /** Remove a block by id. */
  removeBlock: (id: string) => Promise<void>;
  /** Move a block from one index to another. */
  moveBlock: (id: string, toIndex: number) => Promise<void>;
  /** Update a block's data in place. */
  updateBlock: (id: string, data: Record<string, unknown>) => Promise<void>;
  /** Toggle read-only mode. */
  setReadOnly: (value: boolean) => void;
  /** Change the document direction (RTL/LTR). */
  setDirection: (direction: Direction) => Promise<void>;
  /** Change locale (i18n). */
  setLocale: (locale: Locale) => Promise<void>;
  /** Unmount and release resources. */
  destroy: () => void;
  /** Register a callback to be notified on every editor change. */
  setOnChange: (cb: ((doc: DocumentModel) => void) | null) => void;
  /** Check if the editor is currently in read-only mode. */
  isReadOnly: () => boolean;
  /** Toggle the slash menu (toolbox). */
  toggleSlashMenu: (forceState?: boolean) => void;
}

export interface CreateBlokAdapterOptions {
  /** DOM element to mount into (Blok accepts id or element). */
  container: HTMLElement;
  /** Primary locale. */
  locale: Locale;
  /** Initial document (optional). */
  data?: DocumentModel;
  /** Callback fired on every content change. */
  onChange?: (doc: DocumentModel) => void;
  /**
   * Blok tools map (type -> tool class or config).
   * Defaults to BUILTIN_TOOL_MAP if omitted.
   */
  tools?: BlokToolsMap;
}

// ─────────────────────────────────────────────────────────────
// Built-in tools (Nawat's core block set)
// ─────────────────────────────────────────────────────────────

/**
 * The block tools Nawat registers by default.
 * Exported so upper layers can introspect available types
 * without importing @bloklabs/core themselves.
 */
export const BUILTIN_TOOL_MAP = {
  paragraph: Paragraph,
  header: Header,
  list: List,
  "list-ordered": { class: List, defaultStyle: "ordered" },
  quote: Quote,
} as const;

/** Types of built-in blocks Nawat ships with. */
export const BUILTIN_BLOCK_TYPES: readonly BlockType[] = [
  "paragraph",
  "header",
  "list",
  "quote",
] as const;

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

/** Convert Blok's OutputData into Nawat's DocumentModel (flat map). */
function toDocumentModel(output: {
  blocks: Array<{ id?: string; type: string; data?: unknown }>;
}): DocumentModel {
  const rootBlockIds: string[] = [];
  const blocks: DocumentModel["blocks"] = {};

  for (const b of output.blocks) {
    const id = b.id ?? crypto.randomUUID();
    blocks[id] = {
      id,
      type: toNawatType(b.type, b.data as Record<string, unknown>),
      data: (b.data as Record<string, unknown>) ?? {},
    };
    rootBlockIds.push(id);
  }

  return { rootBlockIds, blocks };
}

/** Convert Nawat's DocumentModel into the shape Blok's render() accepts. */
function toBlokOutput(data: DocumentModel): {
  blocks: Array<{ id: string; type: string; data: Record<string, unknown> }>;
} {
  return {
    blocks: data.rootBlockIds
      .map((id) => data.blocks[id])
      .filter((b): b is NonNullable<typeof b> => b !== undefined)
      .map((b) => ({ id: b.id, type: toBlokType(b.type), data: b.data })),
  };
}

// ─────────────────────────────────────────────────────────────
// Type mapping (Blok ↔ Nawat)
// ─────────────────────────────────────────────────────────────

/** Blok tool name → Nawat block type. */
const BLOK_TO_NAWAT_TYPE: Record<string, BlockType> = {
  paragraph: "paragraph",
  header: "heading",
  list: "list-bullet",
  quote: "quote",
};

/** Nawat block type → Blok tool name. */
const NAWAT_TO_BLOK_TYPE: Record<BlockType, string> = {
  paragraph: "paragraph",
  heading: "header",
  "list-bullet": "list",
  "list-numbered": "list-ordered", // Blok uses one 'list' tool; style lives in data
  quote: "quote",
};

function toNawatType(
  blokType: string,
  data?: Record<string, unknown>,
): BlockType {
  if (blokType === "list-ordered") return "list-numbered";
  if (blokType === "list") {
    // Blok uses a single 'list' tool; distinguish via data.style
    return data?.style === "ordered" ? "list-numbered" : "list-bullet";
  }
  return BLOK_TO_NAWAT_TYPE[blokType] ?? blokType;
}

function toBlokType(nawatType: BlockType): string {
  return NAWAT_TO_BLOK_TYPE[nawatType] ?? nawatType;
}

// ─────────────────────────────────────────────────────────────
// Default data per block type (Blok requires valid `data` to save)
// ─────────────────────────────────────────────────────────────

const DEFAULT_DATA: Record<BlockType, Record<string, unknown>> = {
  paragraph: { text: "\u00A0" }, // non-breaking space: non-empty, invisible
  heading: { text: "\u00A0", level: 1 },
  "list-bullet": { items: [] },
  "list-numbered": { items: [] },
  quote: { text: "\u00A0", caption: "" },
};

// ─────────────────────────────────────────────────────────────
// Factory
// ─────────────────────────────────────────────────────────────

export function createBlokAdapter(
  options: CreateBlokAdapterOptions,
): BlokAdapter {
  const { container, locale, data } = options;

  let onChangeHandler: ((doc: DocumentModel) => void) | null =
    options.onChange ?? null;
  let isNotifying = false;

  const notifyChange = async () => {
    if (!onChangeHandler || isNotifying) return;
    isNotifying = true;
    try {
      const saved = await editor.save();
      onChangeHandler(toDocumentModel(saved));
    } catch {
      // تجاهل أخطاء الحفظ (مثلاً في وضع القراءة فقط)
    } finally {
      isNotifying = false;
    }
  };

  const editor = new Blok({
    holder: container,
    tools: (options.tools ?? BUILTIN_TOOL_MAP) as BlokToolsMap,
    data: data ? toBlokOutput(data) : undefined,
    i18n: { locale },
    onChange: () => {
      queueMicrotask(notifyChange);
    },
  });

  // Local mirror of the document. Updated on every CRUD op so save()
  // works reliably in happy-dom (where Blok's internal reconciliation
  // after delete/move doesn't flush before save()).
  let mirror: DocumentModel | null = null;
  let destroyed = false;

  async function refreshMirror(): Promise<DocumentModel> {
    if (destroyed) return mirror ?? { rootBlockIds: [], blocks: {} };
    const out = await editor.save();
    mirror = toDocumentModel(out);
    return mirror;
  }

  return {
    ready: editor.isReady
      .then(async () => {
        if (destroyed) return;
        try {
          const out = await editor.save();
          if (destroyed) return;
          mirror = toDocumentModel(out);
        } catch {}
      })
      .catch(() => {}),

    setOnChange(cb) {
      onChangeHandler = cb;
    },

    async save() {
      if (destroyed) return mirror ?? { rootBlockIds: [], blocks: {} };
      if (mirror) return structuredClone(mirror);
      return refreshMirror();
    },

    async render(next) {
      await editor.render(toBlokOutput(next));
      // Seed the mirror from the caller's input (not editor.save(),
      // which may drop invalid blocks in happy-dom).
      mirror = structuredClone(next);
    },

    async insertBlock(type, data, index) {
      const blokType = toBlokType(type);
      const payload = data ?? DEFAULT_DATA[type] ?? {};
      const inserted = editor.blocks.insert(
        blokType,
        payload,
        undefined,
        index,
        false,
      );

      // Update mirror: insert into the right position.
      if (mirror) {
        const id = inserted.id;
        const block: Block = {
          id,
          type: toNawatType(blokType),
          data: payload,
        };
        const rootBlockIds = [...mirror.rootBlockIds];
        const at = index ?? rootBlockIds.length;
        rootBlockIds.splice(at, 0, id);
        mirror = {
          rootBlockIds,
          blocks: { ...mirror.blocks, [id]: block },
        };
      } else {
        await refreshMirror();
      }

      queueMicrotask(notifyChange);
      return inserted.id;
    },

    async removeBlock(id) {
      const block = editor.blocks.getById(id);
      if (!block) {
        throw new Error(`removeBlock: block "${id}" not found`);
      }
      const index = editor.blocks.getBlockIndex(id);
      if (index === undefined) {
        throw new Error(`removeBlock: index not found for "${id}"`);
      }
      await editor.blocks.delete(index, false);

      // Update mirror: remove the block.
      if (mirror) {
        const rootBlockIds = mirror.rootBlockIds.filter((b) => b !== id);
        const blocks = { ...mirror.blocks };
        delete blocks[id];
        mirror = { rootBlockIds, blocks };
      } else {
        await refreshMirror();
      }

      queueMicrotask(notifyChange);
    },

    async moveBlock(id, toIndex) {
      const fromIndex = editor.blocks.getBlockIndex(id);
      if (fromIndex === undefined) {
        throw new Error(`moveBlock: block "${id}" not found`);
      }
      const adjusted = toIndex > fromIndex ? toIndex - 1 : toIndex;
      editor.blocks.move(adjusted, fromIndex);

      // Update mirror: reorder rootBlockIds.
      if (mirror) {
        const rootBlockIds = [...mirror.rootBlockIds];
        const actualFrom = rootBlockIds.indexOf(id);
        if (actualFrom !== -1) {
          rootBlockIds.splice(actualFrom, 1);
          rootBlockIds.splice(toIndex, 0, id);
        }
        mirror = { ...mirror, rootBlockIds };
      } else {
        await refreshMirror();
      }

      queueMicrotask(notifyChange);
    },

    async updateBlock(id, data) {
      await editor.blocks.update(id, data);

      if (mirror) {
        const existing = mirror.blocks[id];
        if (existing) {
          mirror = {
            ...mirror,
            blocks: {
              ...mirror.blocks,
              [id]: { ...existing, data: { ...data } },
            },
          };
        }
      } else {
        await refreshMirror();
      }

      queueMicrotask(notifyChange);
    },

    setReadOnly(value) {
      editor.readOnly.set(value);
    },

    isReadOnly() {
      return editor.readOnly.isEnabled;
    },

    async setDirection(direction) {
      container.setAttribute("dir", direction);
      await editor.i18n.update({ direction });
    },

    setLocale(next) {
      return editor.i18n.update({ locale: next });
    },

    toggleSlashMenu(forceState) {
      editor.toolbar.toggleToolbox(forceState);
    },

    destroy() {
      destroyed = true;
      editor.destroy();
    },
  };
}
