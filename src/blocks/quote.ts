/**
 * Nawat — Arabic Block Editor Core
 * Built-in quote block definition (T-04-05).
 */

import { Quote } from "@bloklabs/core/tools";
import type { BlockDefinition } from "../types.js";

export const quoteDefinition: BlockDefinition = {
  type: "quote",
  label: { ar: "اقتباس", en: "Quote" },
  defaultData: () => ({ text: "", caption: "" }),
  tool: Quote,
  render: (block) => {
    const el = document.createElement("blockquote");
    const text = block.data.text;

    if (typeof text === "string") {
      el.textContent = text;
    } else if (Array.isArray(text)) {
      el.textContent = text.map((n: any) => n.text ?? "").join("");
    }

    return el;
  },
};
