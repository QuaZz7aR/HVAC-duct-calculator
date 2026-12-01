import { useState } from "react";
import type { FormRow } from "@/lib/form/fields";
import { scrollToList } from "./scrollToTop";
import { sketchesOpenByDefault } from "@/lib/form/sample-rows";

/** How a card shows: the full card, a medium tile with the main inputs (ADR 0128), or a small tile. */
export type CardMode = "full" | "medium" | "tile";

export interface CardView {
  sketchOpen: (id: number) => boolean;
  /** folded to a medium or a small tile */
  isFolded: (id: number) => boolean;
  allSketchesOpen: boolean;
  allFolded: boolean;
  toggleSketch: (id: number) => void;
  /** a folded card (tile or medium) opens to the full card; an opened card folds back to the view it was opened from */
  toggleFolded: (id: number) => void;
  /** folds to small tiles or opens */
  setFoldedMany: (ids: number[], value: boolean) => void;
  setAllSketches: (open: boolean) => void;
  setAllFolded: (value: boolean) => void;
  /** the medium view (ADR 0128); optional, so a plain view without it still works */
  mode?: (id: number) => CardMode;
  setModeMany?: (ids: number[], mode: CardMode) => void;
  allMedium?: boolean;
  setAllMedium?: (value: boolean) => void;
  /** the view a full card was opened from, so its one fold button can return it there */
  openedFrom?: (id: number) => CardMode | undefined;
  /** the view last chosen for all cards; single cards opened from it do not change it */
  viewMode?: CardMode;
}

/** A card's view: the one set for it, else the view last chosen for all cards, so a new card follows it (ADR 0132). */
export const cardModeOf = (modes: Record<number, CardMode>, viewMode: CardMode, id: number): CardMode => modes[id] ?? viewMode;

/** View state only: per card, whether its sketches are open and how it shows; new rows follow the defaults. */
export function useCardView(rows: FormRow[]): CardView {
  const [sketches, setSketches] = useState<Record<number, boolean>>({});
  const [modes, setModes] = useState<Record<number, CardMode>>({});
  const [viewMode, setViewMode] = useState<CardMode>("full");
  const [from, setFrom] = useState<Record<number, CardMode>>({});
  const [sketchDefault, setSketchDefault] = useState(sketchesOpenByDefault);
  const sketchOpen = (id: number) => sketches[id] ?? sketchDefault;
  const mode = (id: number): CardMode => cardModeOf(modes, viewMode, id);
  const isFolded = (id: number) => mode(id) !== "full";
  const setModeMany = (ids: number[], m: CardMode) => setModes((s) => ({ ...s, ...Object.fromEntries(ids.map((id) => [id, m])) }));

  return {
    sketchOpen,
    isFolded,
    mode,
    allSketchesOpen: rows.every((r) => sketchOpen(r.id)),
    allFolded: rows.length > 0 && rows.every((r) => isFolded(r.id)),
    allMedium: rows.length > 0 && rows.every((r) => mode(r.id) === "medium"),
    toggleSketch: (id: number) => setSketches((s) => ({ ...s, [id]: !sketchOpen(id) })),
    viewMode,
    openedFrom: (id: number) => (mode(id) === "full" ? from[id] : undefined),
    toggleFolded: (id: number) => {
      if (isFolded(id)) {
        setFrom((f) => ({ ...f, [id]: mode(id) }));
        setModeMany([id], "full");
      } else setModeMany([id], from[id] ?? "tile");
    },
    setFoldedMany: (ids: number[], value: boolean) => setModeMany(ids, value ? "tile" : "full"),
    setModeMany,
    setAllSketches: (open: boolean) => {
      setSketchDefault(open);
      setSketches(Object.fromEntries(rows.map((r) => [r.id, open])));
    },
    setAllFolded: (value: boolean) => {
      setFrom({});
      setViewMode(value ? "tile" : "full");
      setModes(Object.fromEntries(rows.map((r) => [r.id, value ? "tile" : "full"])));
      if (value) scrollToList();
    },
    setAllMedium: (value: boolean) => {
      setFrom({});
      setViewMode(value ? "medium" : "full");
      setModes(Object.fromEntries(rows.map((r) => [r.id, value ? "medium" : "full"])));
      if (value) scrollToList();
    },
  };
}
