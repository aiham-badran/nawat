/**
 * Nawat — Arabic Block Editor Core
 * Built-in numbered list block definition (T-04-04).
 */

import { List } from "@bloklabs/core/tools";
import type { BlockDefinition } from "../types.js";

export const listNumberedDefinition: BlockDefinition = {
  type: "list-numbered",
  label: { ar: "قائمة مرقمة", en: "Numbered List" },
  defaultData: () => ({
    text: [{ text: "" }],
    style: "ordered",
  }),
  tool: { class: List, defaultStyle: "ordered" },
  render: (block) => {
    const li = document.createElement("li");
    const text = block.data.text;
    if (typeof text === "string") {
      li.textContent = text;
    } else if (Array.isArray(text)) {
      li.textContent = text.map((n: any) => n.text ?? "").join("");
    }
    return li;
  },
};
