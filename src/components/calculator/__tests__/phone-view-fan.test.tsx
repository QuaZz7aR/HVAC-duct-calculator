import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { uk as dict } from "@/lib/i18n/uk";
import { PhoneActions } from "../PhoneActions";
import type { CardView } from "../useCardView";

const view: CardView = {
  sketchOpen: () => true, isFolded: () => false, allSketchesOpen: true, allFolded: false,
  toggleSketch: () => {}, toggleFolded: () => {}, setFoldedMany: () => {}, setAllSketches: () => {}, setAllFolded: () => {},
  allMedium: false, setAllMedium: () => {}, viewMode: "full",
};

// ADR 0129: one «Вигляд» button above "+", its fan closed and inert until tapped
describe("phone view fan", () => {
  it("puts the view choices behind one closed button", () => {
    const html = renderToStaticMarkup(<PhoneActions view={view} hasRows count={() => 0} onAdd={() => {}} />);
    expect(html).toContain(`aria-label="${dict.palette.viewTitle}"`);
    expect(html).toContain('inert=""');
    for (const label of [dict.medium.allFull, dict.medium.all, dict.palette.collapseCards, dict.hideAllSketches]) expect(html).toContain(label);
    expect(html).toMatch(/aria-pressed="true"[^>]*aria-label|aria-label="[^"]*"[^>]*aria-pressed="true"/);
  });

  it("has no view button without rows", () => {
    expect(renderToStaticMarkup(<PhoneActions view={view} hasRows={false} count={() => 0} onAdd={() => {}} />)).not.toContain(`aria-label="${dict.palette.viewTitle}"`);
  });
});
