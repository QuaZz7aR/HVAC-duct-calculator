import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { defaultConfig } from "@/lib/calc/config";
import { calculate, type RowOutcome } from "@/lib/form/calculate";
import { emptyPrices, pricing, type PriceText } from "@/lib/form/price";
import { buildConfig, defaultSettings, type SettingsText } from "@/lib/form/settings";
import { resetToAuto, setFieldValue, withKind } from "@/lib/form/auto-defaults";
import { insertIndex } from "@/lib/form/kind-groups";
import { moveBlock, moveBy, numberBySystems } from "@/lib/form/order";
import { defaultValues, presetRow } from "@/lib/form/defaults";
import { type FieldKey, type FittingKind, type FormRow } from "@/lib/form/fields";
import { toFormRows, type ImportRow } from "@/lib/import/mapping";
import { parseProject, projectKey, serializeProject } from "@/lib/form/project-store";
import { addEquipment, newEquipment, type EquipmentOutcome, type EquipmentRow } from "@/lib/form/equipment";

/**
 * The page shows areas only; pressure losses are hidden for now (docs/decisions.md). The core still needs a flow and
 * air to assemble a section, so these fixed inputs feed it. Metal area, thickness and the sheet list do not depend on them.
 */
const hiddenLossInputs = {
  flow: "1",
  zeta: "",
  air: {
    temperatureC: String(defaultConfig.air.airTemperatureC),
    pressurePa: String(defaultConfig.air.airPressurePa),
  },
};

const noSubscribe = () => () => {};

function readProject() {
  try {
    return parseProject(localStorage.getItem(projectKey));
  } catch {
    return undefined; // storage blocked: the page works, nothing is kept
  }
}

/** Form state (rows, settings) and the derived calculation; the components only render and call the actions. */
export function useCalculator() {
  // a new project starts empty (ADR 0110)
  const [rows, setRows] = useState<FormRow[]>([]);
  const [lastAddedId, setLastAddedId] = useState<number | null>(null);
  // the mark on a freshly added card fades after a moment, so a remount (card moved to a section) does not flash it again
  useEffect(() => {
    if (lastAddedId === null) return;
    const t = setTimeout(() => setLastAddedId(null), 1500);
    return () => clearTimeout(t);
  }, [lastAddedId]);
  const nextId = useRef(Math.max(0, ...rows.map((r) => r.id)) + 1);

  const [settings, setSettings] = useState<SettingsText>(() => defaultSettings());
  const built = useMemo(() => buildConfig(settings), [settings]);

  // equipment (ADR 0126): its own rows, insulation only; added to the insulation list and the total
  const [equipment, setEquipment] = useState<EquipmentRow[]>([]);
  const calc = useMemo(
    () => addEquipment(calculate(rows.map((r) => ({ ...r, flow: hiddenLossInputs.flow, zeta: hiddenLossInputs.zeta })), hiddenLossInputs.air, built.config), equipment, built.config),
    [rows, equipment, built.config],
  );
  // prices stay keyed by thickness / material, so a line that leaves the list and comes back keeps its price
  const [prices, setPrices] = useState<PriceText>(emptyPrices);
  const costs = useMemo(() => pricing(calc, prices), [calc, prices]);
  const setMetalPrice = (key: string, value: string) => setPrices((p) => ({ ...p, metal: { ...p.metal, [key]: value } }));
  const setCladdingPrice = (value: string) => setPrices((p) => ({ ...p, cladding: value }));
  const setInsulationPrice = (code: string, value: string) =>
    setPrices((p) => ({ ...p, insulation: { ...p.insulation, [code]: value } }));

  // the project lives in this browser (ADR 0101): the server and the first client render show an empty list; right after
  // hydration the saved project, if any, replaces it, then every change is written back
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [loaded, setLoaded] = useState(false);
  if (hydrated && !loaded) {
    setLoaded(true);
    const saved = readProject();
    if (saved) {
      setRows(saved.rows);
      setSettings(saved.settings);
      setPrices(saved.prices);
      setEquipment(saved.equipment ?? []);
    }
  }
  // the saved rows are on screen: lift the pre-paint hiding of the list (ADR 0112)
  useLayoutEffect(() => {
    if (loaded) document.documentElement.dataset.loaded = "";
  }, [loaded]);
  useEffect(() => {
    // ids stay unique after a load or an import
    nextId.current = Math.max(nextId.current, ...rows.map((r) => r.id + 1), ...equipment.map((e) => e.id + 1));
    if (!loaded) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(projectKey, serializeProject({ rows, settings, prices, equipment }));
      } catch {
        // storage blocked or full: the page keeps working without saving
      }
    }, 300);
    return () => clearTimeout(t);
  }, [loaded, rows, settings, prices, equipment]);

  const outcomes = useMemo(
    () => new Map<number, RowOutcome>(calc.rows.map((r) => [r.ok ? r.result.id : r.id, r])),
    [calc],
  );
  const outcome = (id: number) => outcomes.get(id);
  const equipmentOutcomes = useMemo(
    () => new Map<number, EquipmentOutcome>((calc.equipment ?? []).map((o) => [o.ok ? o.result.id : o.id, o])),
    [calc],
  );
  const equipmentOutcome = (id: number) => equipmentOutcomes.get(id);
  const addEquipmentRow = () => {
    const id = nextId.current++;
    setEquipment((es) => [...es, newEquipment(id)]);
  };
  const updateEquipment = (id: number, patch: Partial<EquipmentRow>) => setEquipment((es) => es.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  const removeEquipment = (id: number) => setEquipment((es) => es.filter((e) => e.id !== id));

  const update = (id: number, patch: Partial<FormRow>) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch, preset: false } : r)));
  const setKind = (id: number, kind: FittingKind) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...withKind(r, kind, defaultValues(kind), built.config), preset: true, sizeConflicts: undefined, noSizes: undefined, joinedLines: undefined, hoodByName: undefined } : r)));
  // size-dependent fields (elbow radius) follow the size until the user types over them
  const setValue = (id: number, key: FieldKey, value: string) =>
    setRows((rs) => rs.map((r) => (r.id === id ? setFieldValue(r, key, value, built.config) : r)));
  const resetValue = (id: number, key: FieldKey) =>
    setRows((rs) => rs.map((r) => (r.id === id ? resetToAuto(r, key, built.config) : r)));
  // a new row of `kind` goes after the last row of that kind, so it lands in its section; the list scrolls to it (`lastAddedId`)
  const addRow = (kind: FittingKind) => {
    const id = nextId.current++; // outside the updater, which React may run twice
    setRows((rs) => {
      const at = insertIndex(rs, kind);
      return [...rs.slice(0, at), presetRow(id, kind, built.config), ...rs.slice(at)];
    });
    setLastAddedId(id);
  };
  const countOf = (kind: FittingKind) => rows.filter((r) => r.kind === kind).length;
  // the copy goes right after the original, so it lands next to it (and in its kind section)
  const cloneRow = (id: number) => {
    const copyId = nextId.current++;
    setRows((rs) => {
      const at = rs.findIndex((r) => r.id === id);
      if (at < 0) return rs;
      const src = rs[at];
      const copy: FormRow = { ...src, id: copyId, position: undefined, values: { ...src.values }, manual: src.manual && [...src.manual] };
      return [...rs.slice(0, at + 1), copy, ...rs.slice(at + 1)];
    });
    setLastAddedId(copyId);
    return copyId;
  };
  // rows read from a spec table (ADR 0061), in file order: they replace the list or go after it
  const importRows = (imported: ImportRow[], replace: boolean) => {
    const added = toFormRows(imported, nextId.current, built.config);
    nextId.current += added.length;
    setRows((rs) => (replace ? added : [...rs, ...added]));
    if (added.length) setLastAddedId(added[0].id);
    return added.length;
  };
  const clearRows = () => setRows([]);
  // «Нумерація по системах» (ADR 0095): positions «система-№», order unchanged
  const numberRows = (system: string, scope: 'all' | 'empty') => setRows((rs) => numberBySystems(rs, system, scope));
  const removeRow = (id: number) => setRows((rs) => rs.filter((r) => r.id !== id));
  // manual order (ADR 0049): the list, the results and the numbers follow the rows array
  const moveRow = (id: number, step: number) => setRows((rs) => moveBy(rs, id, step));
  // a card or a whole section (its ids) takes the place of the target row
  const dropRows = (ids: number[], targetId: number) => setRows((rs) => moveBlock(rs, ids, targetId));

  return { equipment, equipmentOutcome, addEquipmentRow, updateEquipment, removeEquipment, loaded, rows, settings, setSettings, settingsIssues: built.issues, calc, outcome, update, setKind, setValue, resetValue, addRow, countOf, lastAddedId, cloneRow, importRows, clearRows, numberRows, removeRow, moveRow, dropRows, prices, costs, setMetalPrice, setInsulationPrice, setCladdingPrice };
}
