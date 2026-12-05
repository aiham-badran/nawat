/**
 * Nawat — Arabic Block Editor Core
 * Built-in block definitions index (T-04-06).
 */

import { Paragraph, Header, List, Quote } from "@bloklabs/core/tools";
import type { BlockDefinition } from "../types.js";

import { paragraphDefinition } from "./paragraph.js";
import { headingDefinition } from "./heading.js";
import { listBulletDefinition } from "./list-bullet.js";
import { listNumberedDefinition } from "./list-numbered.js";
import { quoteDefinition } from "./quote.js";

/** All 5 built-in block definitions, in display order. */
export const BUILTIN_DEFINITIONS: readonly BlockDefinition[] = [
  paragraphDefinition,
  headingDefinition,
  listBulletDefinition,
  listNumberedDefinition,
  quoteDefinition,
] as const;

/**
 * Returns the Blok tools map required to power the built-in blocks.
 * This is passed to createBlokAdapter() so the engine knows how
 * to render and edit each built-in type.
 */
export function getBuiltinToolsMap() {
  return {
    paragraph: Paragraph,
    header: Header,
    list: List,
    "list-ordered": { class: List, defaultStyle: "ordered" },
    quote: Quote,
  };
}
