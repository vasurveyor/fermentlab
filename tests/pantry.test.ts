import test from "node:test";
import assert from "node:assert/strict";
import { matchPantry, sourceLines, type Recipe, type PantryItem, type CsbCard } from "../lib/recipes.ts";

const recipe = (amount = 3): Recipe => ({ id: "r", name: "Test mead", style: "Mead", volume: 1, fg: 1, yeast: "Lalvin D-47", ingredients: [{ id: "i", name: "Wildflower Honey", amount, unit: "lb", stage: "primary", ppg: 35, sugar: 82 }] });
const stock = (amount: number, unit = "lb", name = "Wildflower Honey"): PantryItem => ({ id: "p", name, amount, unit });

test("pantry combines lots and repeated additions including backsweetening", () => {
  const r = recipe();
  r.ingredients.push({ ...r.ingredients[0], id: "finish", amount: 1, stage: "finish" });
  const result = matchPantry(r, [stock(2), stock(16, "oz")]);
  assert.equal(result.needs.length, 1);
  assert.equal(result.needs[0].amount, 4);
  assert.equal(result.needs[0].missing, 1);
  assert.equal(result.ready, false);
});
test("pantry converts compatible metric and US stock without consuming it", () => {
  const items = [stock(1.360776, "kg")];
  assert.equal(matchPantry(recipe(), items).ready, true);
  assert.equal(items[0].amount, 1.360776);
});
test("ingredient varieties and mass versus volume are not assumed interchangeable", () => {
  assert.equal(matchPantry(recipe(), [stock(9, "lb", "Clover Honey")]).ready, false);
  const result = matchPantry(recipe(), [stock(1, "gal")]);
  assert.equal(result.ready, false);
  assert.equal(result.needs[0].incompatible, true);
});
test("zero stock and empty recipes cannot produce a ready-to-brew claim", () => {
  assert.equal(matchPantry(recipe(), [stock(0)]).ready, false);
  assert.equal(matchPantry({ ...recipe(), ingredients: [] }, [stock(3)]).ready, false);
});
test("each counts are aggregated and fractional quantities retained", () => {
  const r = recipe();
  r.ingredients = [{ ...r.ingredients[0], name: "Cinnamon Stick", amount: 2, unit: "each", ppg: 0, sugar: 0 }];
  assert.equal(matchPantry(r, [stock(1, "each", "Cinnamon Stick")]).missing[0].missing, 1);
});
test("CSB import source review retains stage headings and US/metric duplicates", () => {
  const card: CsbCard = { id: "csb", title: "Mead", url: "https://www.youtube.com/watch?v=csb", category: "mead", reportedAbv: null, gravity: { original: null, fermentation_final: null, after_backsweetening: null }, ingredients: [{ original: "US", stage_heading: true }, { original: "3 lb honey", stage_heading: false }, { original: "1.36 kg honey", stage_heading: false }] };
  const lines = sourceLines(card);
  assert.equal(lines.length, 3);
  assert.equal(lines[0].stage_heading, true);
  assert.equal(lines[2].original, "1.36 kg honey");
  assert.equal(new Set(lines.map(l => l.id)).size, 3);
});

test("import blocks missing quantities, unresolved stages, and invalid custom gravity", async () => {
  const { validImportLine } = await import("../lib/recipes.ts");
  const row = { choice: "Wildflower Honey", amount: "3", unit: "lb", stage: "primary", customName: "", ppg: "", sugar: "" };
  assert.equal(validImportLine(row, [row.choice]), true);
  assert.equal(validImportLine({ ...row, amount: "" }, [row.choice]), false);
  assert.equal(validImportLine({ ...row, amount: "Infinity" }, [row.choice]), false);
  assert.equal(validImportLine({ ...row, stage: "" }, [row.choice]), false);
  assert.equal(validImportLine({ ...row, choice: "unknown" }, [row.choice]), false);
  assert.equal(validImportLine({ ...row, choice: "skip", amount: "" }, []), true);
  const custom = { ...row, choice: "custom", customName: "Apple butter", ppg: "20", sugar: "45" };
  assert.equal(validImportLine(custom, []), true);
  assert.equal(validImportLine({ ...custom, ppg: "100" }, []), false);
  assert.equal(validImportLine({ ...custom, unit: "each" }, []), false);
});
