/**
 * Nawat — Arabic Block Editor Core
 * Built-in heading block definition (T-04-02).
 */

import { Header } from "@bloklabs/core/tools";
import type { BlockDefinition } from "../types.js";

export const headingDefinition: BlockDefinition = {
  type: "heading",
  label: { ar: "عنوان", en: "Heading" },
  defaultData: () => ({ text: "", level: 1 }),
  tool: Header,
  render: (block) => {
    // Fallback renderer for non-Blok contexts (e.g. previews, tests).
    const level = Number(block.data.level) || 1;
    const safeLevel = Math.min(Math.max(level, 1), 6);
    const el = document.createElement(`h${safeLevel}`);
    const text = block.data.text;
    el.textContent = typeof text === "string" ? text : "";
    return el;
  },
};
