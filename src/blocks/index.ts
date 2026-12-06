import {
  Paragraph,
  Header,
  List,
  Quote,
  Bold,
  Italic,
  Link,
} from "@bloklabs/core/tools";
import type { BlockDefinition } from "../types.js";

import { paragraphDefinition } from "./paragraph.js";
import { headingDefinition } from "./heading.js";
import { listBulletDefinition } from "./list-bullet.js";
import { listNumberedDefinition } from "./list-numbered.js";
import { quoteDefinition } from "./quote.js";

export const BUILTIN_DEFINITIONS: readonly BlockDefinition[] = [
  paragraphDefinition,
  headingDefinition,
  listBulletDefinition,
  listNumberedDefinition,
  quoteDefinition,
] as const;

export function getBuiltinToolsMap() {
  return {
    paragraph: Paragraph,
    header: Header,
    list: List,
    "list-ordered": { class: List, defaultStyle: "ordered" },
    quote: Quote,
    bold: Bold,
    italic: Italic,
    link: Link,
  };
}
