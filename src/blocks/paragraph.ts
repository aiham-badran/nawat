/**
 * Nawat — Arabic Block Editor Core
 * Built-in paragraph block definition (T-04-01).
 */

import { Paragraph } from "@bloklabs/core/tools";
import type { BlockDefinition } from "../types.js";

export const paragraphDefinition: BlockDefinition = {
  type: "paragraph",
  label: { ar: "فقرة", en: "Paragraph" },
  defaultData: () => ({ text: "" }),
  tool: Paragraph,
  // `render` is required by the BlockDefinition contract. For built-in
  // Blok tools, the engine handles rendering; this function is a safe
  // fallback for consumers that introspect definitions without Blok.
  render: (block) => {
    const p = document.createElement("p");
    const text = block.data.text;
    p.textContent = typeof text === "string" ? text : "";
    return p;
  },
};
