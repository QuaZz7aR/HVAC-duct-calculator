import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { isoDrawing } from "../iso-sketch";
import { sketchOptions } from "../FittingSketch";
import { FittingCard } from "../FittingCard";
import { uk as dict } from "@/lib/i18n/uk";
import type { FormRow } from "@/lib/form/fields";

const box = (ends: string, openFaces: string): FormRow => ({ id: 1, kind: "rectBox", values: { width: "600", height: "300", length: "500", ends, openFaces }, quantity: "1", flow: "", zeta: "" });
const plates = (ends: 0 | 1 | 2, openFace = false) =>
  isoDrawing("rectBox", { ends, openFace }).items.filter((i) => i.type === "face" && i.tone === "plate").length;
const openings = (ends: 0 | 1 | 2, openFace: boolean) =>
  isoDrawing("rectBox", { ends, openFace }).items.filter((i) => i.type === "face" && i.tone === "opening").length;
const noop = () => {};

describe("adapter / box ends and open face (ADR 0140)", () => {
  it("draws one end plate per closed end and the open face as an opening", () => {
    expect(plates(0)).toBe(0);
    expect(plates(1)).toBeGreaterThan(0);
    expect(plates(2)).toBeGreaterThan(plates(1));
    expect(openings(2, true)).toBe(openings(2, false) + 1);
  });

  it("reads the drawing options from the row; anything off the list is the closed box", () => {
    expect(sketchOptions(box("1", "1"))).toMatchObject({ ends: 1, openFace: true });
    expect(sketchOptions(box("0", "0"))).toMatchObject({ ends: 0, openFace: false });
    expect(sketchOptions(box("", "x"))).toMatchObject({ ends: 2, openFace: false });
  });

  it("offers the closed ends and the open face as selects, a value off the list stays shown", () => {
    const render = (row: FormRow) =>
      renderToStaticMarkup(
        <FittingCard row={row} index={0} position="1" first last onMove={noop} onDragStart={noop} onDragEnd={noop} onDragOverHere={noop} onTouchDrag={noop}
          justAdded={false} showSketch={false} collapsed={false} onToggleSketch={noop} onToggleCollapsed={noop} outcome={undefined}
          onKindChange={noop} onValueChange={noop} onReset={noop} onPatch={noop} onClone={noop} onRemove={noop} />,
      );
    const html = render(box("1", "1"));
    for (const text of [dict.fieldOptions.ends[2], dict.fieldOptions.ends[1], dict.fieldOptions.ends[0], dict.fieldOptions.openFaces[0], dict.fieldOptions.openFaces[1]]) {
      expect(html).toContain(`>${text}</option>`);
    }
    expect(render(box("3", "0"))).toContain('<option value="3" disabled=""');
  });
});
