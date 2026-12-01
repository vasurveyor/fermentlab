import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { FERMENTABLES } from "../lib/catalog.ts";
import { CSB_BOTANICALS } from "../lib/csb-botanicals.ts";
import { gravityPoints } from "../lib/brewing.ts";

test("CSB botanicals have distinct recipe evidence and no duplicate catalog names", () => {
  const evidence = JSON.parse(readFileSync(new URL("../docs/csb-botanical-evidence.json", import.meta.url), "utf8"));
  assert.equal(new Set(FERMENTABLES.map(i => i.name.toLowerCase())).size, FERMENTABLES.length);
  for (const item of CSB_BOTANICALS) {
    const record = evidence.ingredients.find((r: { ingredient: string }) => r.ingredient === item.name);
    assert.ok(record, item.name);
    assert.ok(record.distinct_recipe_videos >= 2);
    assert.equal(new Set(record.matches.map((r: { video_id: string }) => r.video_id)).size, record.distinct_recipe_videos);
  }
});

test("requested brewing additives and toasted oak do not add fermentable gravity", () => {
  for (const name of ["Wine Tannin", "Pectic Enzyme", "Acid Blend", "Fermaid O", "Toasted Oak Cubes"]) {
    const item = FERMENTABLES.find(i => i.name === name);
    assert.ok(item, name);
    assert.equal(gravityPoints({ ...item, amount: 1, stage: "secondary" }), 0);
  }
  const bochet = FERMENTABLES.find(i => i.name === "Caramelized Honey (Bochet)");
  assert.ok(bochet);
  assert.match(bochet.note, /Planning estimate only/);
});
