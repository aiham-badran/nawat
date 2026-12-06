/**
 * Nawat — Arabic Block Editor Core
 * Built-in bulleted list block definition (T-04-03).
 */

import { List } from "@bloklabs/core/tools";
import type { BlockDefinition } from "../types.js";

export const listBulletDefinition: BlockDefinition = {
  type: "list-bullet",
  label: { ar: "قائمة نقطية", en: "Bulleted List" },
  defaultData: () => ({
    text: [{ text: "" }],
    style: "unordered",
  }),
  tool: List,
  render: (block) => {
    const li = document.createElement("li");
    const text = block.data.text;
    // Blok returns RichText as an array of segments, but fallback safely.
    if (typeof text === "string") {
      li.textContent = text;
    } else if (Array.isArray(text)) {
      li.textContent = text.map((n: any) => n.text ?? "").join("");
    }
    return li;
  },
};
