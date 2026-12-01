import { ingredientGallons, ingredientPounds, isVolumeUnit, isWeightUnit, type BrewingStage } from "./brewing.ts";

export type RecipeIngredient = {
  id: string; name: string; amount: number; unit: string; ppg: number; sugar: number;
  stage: BrewingStage; category?: string; note?: string; custom?: boolean;
  density?: number; basis?: "lb" | "gal";
};
export type RecipeSource = { id: string; url: string; title: string; evidence: "recipe-card"; notes: string[] };
export type Recipe = {
  id: string; name: string; style: string; volume: number; fg: number; yeast: string;
  targetAbv?: number; ingredients: RecipeIngredient[]; source?: RecipeSource;
};
export type PantryItem = { id: string; name: string; amount: number; unit: string; note?: string };
export type CsbCard = {
  id: string; title: string; url: string; category: string;
  ingredients: { original: string; stage_heading: boolean }[];
  gravity: { original: string | null; fermentation_final: string | null; after_backsweetening: string | null };
  reportedAbv: string | null;
};

// Keep varieties distinct. Only spelling/format aliases are exact ingredient matches.
export const ingredientKey = (name: string) => name.trim().toLowerCase().replace(/[’']/g, "").replace(/\s+/g, " ");
export type Need = { name: string; amount: number; unit: string; available: number; missing: number; incompatible: boolean };

/** Group repeated additions before comparing stock. Never assume mass = volume. */
export function matchPantry(recipe: Recipe, pantry: PantryItem[]) {
  const groups = new Map<string, Need>();
  for (const i of recipe.ingredients) {
    if (!Number.isFinite(i.amount) || i.amount <= 0) continue;
    const kind = isWeightUnit(i.unit) ? "lb" : isVolumeUnit(i.unit) ? "gal" : i.unit;
    const key = `${ingredientKey(i.name)}:${kind}`;
    const amount = kind === "lb" ? ingredientPounds(i) : kind === "gal" ? ingredientGallons(i) : i.amount;
    const previous = groups.get(key);
    if (previous) previous.amount += amount;
    else groups.set(key, { name: i.name, amount, unit: kind, available: 0, missing: 0, incompatible: false });
  }
  for (const need of groups.values()) {
    for (const item of pantry.filter(p => ingredientKey(p.name) === ingredientKey(need.name))) {
      if (!Number.isFinite(item.amount) || item.amount <= 0) continue;
      const stub = { ...item, ppg: 0, sugar: 0, stage: "primary" as const };
      if (need.unit === "lb" && isWeightUnit(item.unit)) need.available += ingredientPounds(stub);
      else if (need.unit === "gal" && isVolumeUnit(item.unit)) need.available += ingredientGallons(stub);
      else if (need.unit === item.unit) need.available += item.amount;
      else need.incompatible = true;
    }
    need.missing = Math.max(0, need.amount - need.available);
    if (need.missing < 1e-5) need.missing = 0;
  }
  const needs = [...groups.values()];
  const missing = needs.filter(n => n.missing > 0);
  return { needs, missing, ready: needs.length > 0 && missing.length === 0, coverage: needs.length ? (needs.length - missing.length) / needs.length : 0 };
}

/** Retain every source line for review, including metric duplicates and stage headings. */
export function sourceLines(card: CsbCard) {
  return card.ingredients.map((i, index) => ({ ...i, id: `${card.id}-${index}` }));
}

export type ImportReview = { choice: string; amount: string; unit: string; stage: string; customName: string; ppg: string; sugar: string };
export function validImportLine(r: ImportReview | undefined, catalogNames: string[]) {
  if (!r) return false;
  if (r.choice === "skip") return true;
  if (!r.amount.trim() || !Number.isFinite(Number(r.amount)) || Number(r.amount) <= 0 ||
    !["primary", "secondary", "finish"].includes(r.stage) ||
    !(isWeightUnit(r.unit) || isVolumeUnit(r.unit) || r.unit === "each")) return false;
  if (catalogNames.includes(r.choice)) return true;
  if (r.choice !== "custom" || !r.customName.trim() || !r.ppg.trim() || !r.sugar.trim()) return false;
  const ppg = Number(r.ppg), sugar = Number(r.sugar);
  return Number.isFinite(ppg) && Number.isFinite(sugar) && ppg >= 0 &&
    ppg <= (isVolumeUnit(r.unit) ? 400 : 46) && sugar >= 0 && sugar <= 100 &&
    (r.unit !== "each" || (ppg === 0 && sugar === 0));
}
