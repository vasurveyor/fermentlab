"use client";
import { useState } from "react";
import cards from "@/data/csb-recipes.json";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isVolumeUnit, UNITS, type BrewingStage } from "@/lib/brewing";
import { type IngredientPreset } from "@/lib/catalog";
import { sourceLines, validImportLine, type ImportReview, type CsbCard, type Recipe } from "@/lib/recipes";

type Review = ImportReview;
const units = [...new Set([...UNITS.us, ...UNITS.metric])];
const blank = (): Review => ({ choice: "", amount: "", unit: "lb", stage: "", customName: "", ppg: "", sugar: "" });

export default function CsbImport({ ingredients, yeasts, onImport }: { ingredients: IngredientPreset[]; yeasts: string[]; onImport: (r: Recipe) => void }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [selected, setSelected] = useState<CsbCard | null>(null);
  const [review, setReview] = useState<Record<string, Review>>({});
  const [volume, setVolume] = useState("");
  const [fg, setFg] = useState("1.000");
  const [yeast, setYeast] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const select = (card: CsbCard) => { setSelected(card); setReview({}); setVolume(""); setFg("1.000"); setYeast(""); setConfirmed(false); setError(""); };
  const rows = selected ? sourceLines(selected).filter(i => !i.stage_heading) : [];
  const update = (id: string, patch: Partial<Review>) => { setReview(r => ({ ...r, [id]: { ...(r[id] ?? blank()), ...patch } })); setConfirmed(false); };
  const rowValid = (r: Review | undefined) => validImportLine(r, ingredients.map(i => i.name));
  const valid = selected && rows.length > 0 && rows.every(i => rowValid(review[i.id])) && rows.some(i => review[i.id]?.choice !== "skip") && Number(volume) > 0 && Number.isFinite(Number(volume)) && Number(fg) >= .980 && Number(fg) <= 1.100 && yeasts.includes(yeast) && confirmed;
  const importRecipe = () => {
    if (!valid || !selected) { setError("Review every source line and confirm the batch settings before importing."); return; }
    const mapped = rows.filter(i => review[i.id].choice !== "skip").map(i => {
      const r = review[i.id];
      const preset = ingredients.find(p => p.name === r.choice);
      return { id: crypto.randomUUID(), name: preset?.name ?? r.customName.trim(), amount: Number(r.amount), unit: r.unit, stage: r.stage as BrewingStage, ppg: preset?.ppg ?? Number(r.ppg), sugar: preset?.sugar ?? Number(r.sugar), category: preset?.category ?? "Custom", density: preset?.density, basis: (isVolumeUnit(preset?.unit ?? r.unit) ? "gal" : "lb") as "gal" | "lb", custom: !preset, note: `CSB source: ${i.original}. ${preset?.note ?? "User-entered gravity values; verify measured OG."}` };
    });
    onImport({ id: crypto.randomUUID(), name: `${selected.title} — My adaptation`, style: selected.category === "wine" ? "Fruit wine" : selected.category === "cider" ? "Cider" : "Mead", volume: Number(volume), fg: Number(fg), yeast, ingredients: mapped,
      source: { id: selected.id, url: selected.url, title: selected.title, evidence: "recipe-card", notes: selected.ingredients.map((i, index) => `${i.original}${i.stage_heading ? "" : review[`${selected.id}-${index}`]?.choice === "skip" ? " [kept as reference; excluded from calculations]" : " [mapped by user]"}`) } });
  };
  if (selected) return <section className="card csb-review">
    <button className="outline-action" onClick={() => setSelected(null)}>← Back to CSB recipes</button><em>REVIEW BEFORE IMPORT</em><h2>{selected.title}</h2>
    <p><a href={selected.url} target="_blank" rel="noreferrer">Watch original CSB video</a> · Recipe-card source; not transcript verified.</p>
    <p>Map each source line to an ingredient, enter its quantity and stage, or keep it as reference only. Use one measurement system per addition to avoid counting US/metric duplicates twice. Water, yeast doses, process instructions, and omitted additions stay in source notes.</p>
    <p>Source readings: OG {selected.gravity.original ?? "not recorded"}; fermentation FG {selected.gravity.fermentation_final ?? "not recorded"}; after backsweetening {selected.gravity.after_backsweetening ?? "not recorded"}; reported ABV {selected.reportedAbv ?? "not recorded"}.</p>
    <div className="fields two"><label className="field"><span>Final batch volume (US gal)</span><Input type="number" min=".01" step="any" value={volume} onChange={e => { setVolume(e.target.value); setConfirmed(false); }}/></label>
      <label className="field"><span>Planning target FG (editable, not source FG)</span><Input type="number" min=".980" max="1.100" step=".001" value={fg} onChange={e => { setFg(e.target.value); setConfirmed(false); }}/></label>
      <label className="field"><span>Yeast for your adaptation</span><select value={yeast} onChange={e => { setYeast(e.target.value); setConfirmed(false); }}><option value="">Choose yeast</option>{yeasts.map(y => <option key={y}>{y}</option>)}</select></label></div>
    {sourceLines(selected).map(line => line.stage_heading ? <h3 key={line.id}>{line.original}</h3> : <div className="import-row" key={line.id}>
      <b>{line.original}</b><div className="import-controls">
        <label className="field"><span>How to use this line</span><select value={review[line.id]?.choice ?? ""} onChange={e => { const preset = ingredients.find(p => p.name === e.target.value); update(line.id, { choice: e.target.value, ...(preset ? { unit: preset.unit } : {}) }); }}><option value="">Needs review</option><option value="skip">Reference only / duplicate / process</option><option value="custom">Custom ingredient</option>{ingredients.map(i => <option key={i.name}>{i.name}</option>)}</select></label>
        {review[line.id]?.choice && review[line.id].choice !== "skip" && <>
          {review[line.id].choice === "custom" && <><label className="field"><span>Custom name</span><Input value={review[line.id].customName} onChange={e => update(line.id, { customName: e.target.value })}/></label><label className="field"><span>PPG per lb (or per gal for volume)</span><Input type="number" min="0" max="46" value={review[line.id].ppg} onChange={e => update(line.id, { ppg: e.target.value })}/></label><label className="field"><span>Sugar %</span><Input type="number" min="0" max="100" value={review[line.id].sugar} onChange={e => update(line.id, { sugar: e.target.value })}/></label></>}
          <label className="field"><span>Amount</span><Input type="number" min=".001" step="any" value={review[line.id].amount} onChange={e => update(line.id, { amount: e.target.value })}/></label>
          <label className="field"><span>Unit</span><select value={review[line.id].unit} onChange={e => update(line.id, { unit: e.target.value })}>{units.map(u => <option key={u}>{u}</option>)}</select></label>
          <label className="field"><span>Stage</span><select value={review[line.id].stage} onChange={e => update(line.id, { stage: e.target.value })}><option value="">Confirm stage</option><option value="primary">Primary</option><option value="secondary">Secondary</option><option value="finish">Finish / backsweeten</option></select></label>
        </>}
      </div>
    </div>)}
    <label className="review-confirm"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)}/>I reviewed quantities, stages, duplicate measurements, and reference-only lines. This is my adaptation; ingredient values and fermentation results are estimates.</label>
    <p aria-live="polite">{rows.filter(i => rowValid(review[i.id])).length} / {rows.length} lines reviewed. {error}</p><Button disabled={!valid} onClick={importRecipe}>Import into recipe builder & save</Button>
  </section>;
  const filtered = cards.filter(c => (category === "all" || c.category === category) && `${c.title} ${c.ingredients.map(i => i.original).join(" ")}`.toLowerCase().includes(search.toLowerCase()));
  return <section className="card"><em>CSB RECIPE COLLECTION</em><h2>Start with a source, make it yours</h2><p>{cards.length} mead, wine, and cider recipe cards. Original source lines are preserved. Imported recipes are labeled as adaptations; a card alone does not establish that a recipe was tested successfully.</p>
    <div className="fields two"><label className="field"><span>Search recipes or ingredients</span><Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Honey, elderflower, cider…"/></label><label className="field"><span>Style</span><select value={category} onChange={e => setCategory(e.target.value)}><option value="all">All styles</option><option value="mead">Mead</option><option value="wine">Wine</option><option value="cider">Cider</option></select></label></div>
    <p aria-live="polite">{filtered.length} recipes found</p><div className="csb-cards">{filtered.map(card => <article className="match-card" key={card.id}><small>{card.category} · recipe-card evidence</small><h3>{card.title}</h3><p>{card.ingredients.filter(i => !i.stage_heading).length} source lines</p><Button onClick={() => select(card)}>Review & import</Button></article>)}</div>
  </section>;
}
