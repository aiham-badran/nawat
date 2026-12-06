import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

describe("Base CSS (T-06-03)", () => {
  const cssPath = join(__dirname, "../../src/style.css");
  let cssContent: string;

  try {
    cssContent = readFileSync(cssPath, "utf-8");
  } catch {
    cssContent = "";
  }

  it("exists and is readable", () => {
    expect(cssContent.length).toBeGreaterThan(0);
  });

  it("uses logical properties for direction-agnostic layout", () => {
    // يجب أن يستخدم start/end
    expect(cssContent).toContain("text-align: start");
    expect(cssContent).toContain("margin-inline-start");
    expect(cssContent).toContain("padding-inline-start");
    expect(cssContent).toContain("border-inline-start");
  });

  it("does not use physical left/right properties for core layout", () => {
    // يجب ألا يستخدم left/right في التخطيط الأساسي
    // (قد توجد في تعليقات، لذا نبحث عن الأنماط الفعلية)
    const physicalRegex =
      /(margin|padding|border|text-align)-(left|right)\s*:/g;
    const matches = cssContent.match(physicalRegex);

    // إذا وُجدت، يجب ألا تكون في التخطيط الأساسي
    // نسمح بها فقط في التعليقات أو المتغيرات (لكننا نمنعها هنا للصرامة)
    expect(matches).toBeNull();
  });

  it("provides direction-specific font recommendations", () => {
    expect(cssContent).toContain('[dir="rtl"]');
    expect(cssContent).toContain('[dir="ltr"]');
    expect(cssContent).toContain("font-family");
  });
});
