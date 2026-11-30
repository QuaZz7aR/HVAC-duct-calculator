import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MediumCard, mediumFields } from "../MediumCard";
import { uk as dict } from "@/lib/i18n/uk";
import type { FormRow } from "@/lib/form/fields";

const row: FormRow = { id: 1, kind: "roundElbow", values: { diameter: "250", centerRadius: "250", angle: "90", allowance: "50" }, quantity: "2", flow: "", zeta: "" };
const noop = () => {};

describe("medium card (ADR 0128)", () => {
  it("shows the size fields of the sketch, not the allowance or the max piece", () => {
    expect(mediumFields("roundElbow").map((f) => f.key)).toEqual(["diameter", "centerRadius", "angle"]);
    expect(mediumFields("roundStraight").map((f) => f.key)).toEqual(["diameter", "length"]);
    expect(mediumFields("rectReducer").map((f) => f.key)).toEqual(["width", "height", "smallWidth", "smallHeight", "length"]);
  });

  it("renders editable inputs with the quantity and four buttons", () => {
    const html = renderToStaticMarkup(
      <MediumCard row={row} position="1" first last={false} outcome={undefined} handle={null} justAdded={false} dropTarget={{ onDragOver: noop }} onMove={noop} onClone={noop} onRemove={noop} onValueChange={noop} onQuantity={noop} />,
    );
    expect(html.match(/<input/g)).toHaveLength(4);
    expect(html).toContain('value="2"');
    expect(html).not.toContain(dict.fields.allowance);
    // the view changes for every card in the view bar, not per card (ADR 0128)
    expect(html).not.toContain(`aria-label="${dict.expandCard}"`);
    // the buttons appear twice (phone row and desktop rows), one set visible at a time
    expect(html.match(new RegExp(`aria-label="${dict.removeItem}"`, "g"))).toHaveLength(2);
  });
});
