"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UNITS } from "@/lib/brewing";
import { ingredientKey, matchPantry, type PantryItem, type Recipe } from "@/lib/recipes";

export default function Pantry({ items, onChange, names, recipes, onOpen }: {
  items: PantryItem[]; onChange: (items: PantryItem[]) => void; names: string[];
  recipes: Recipe[]; onOpen: (r: Recipe) => void;
}) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [unit, setUnit] = useState("lb");
  const [note, setNote] = useState("");
  const [filter, setFilter] = useState("all");
  const valid = name.trim() && Number.isFinite(Number(amount)) && Number(amount) > 0;
  const matches = recipes.map(recipe => ({ recipe, ...matchPantry(recipe, items) }))
    .sort((a, b) => b.coverage - a.coverage || a.missing.length - b.missing.length);
  const add = () => {
    if (!valid) return;
    onChange([...items, { id: crypto.randomUUID(), name: name.trim(), amount: Number(amount), unit, note: note.trim() }]);
    setName(""); setAmount(""); setNote("");
  };
  const units = [...new Set([...UNITS.us, ...UNITS.metric])];
  return <div className="pantry-workspace">
    <section className="card"><em>YOUR PANTRY</em><h2>What’s on your brewing shelf?</h2>
      <p>Track ingredients, yeast, and quantities. Separate lots are added together when checking recipes. Stock stays unchanged when you open a recipe.</p>
      <form className="pantry-form" onSubmit={e => { e.preventDefault(); add(); }}>
        <label className="field"><span>Ingredient or yeast</span><Input list="pantry-names" value={name} onChange={e => setName(e.target.value)} placeholder="Choose or type an ingredient" required/></label>
        <datalist id="pantry-names">{names.map(n => <option key={n} value={n}/>)}</datalist>
        <label className="field"><span>Quantity</span><Input type="number" min="0.001" step="any" value={amount} onChange={e => setAmount(e.target.value)} required/></label>
        <label className="field"><span>Unit</span><select value={unit} onChange={e => setUnit(e.target.value)}>{units.map(u => <option key={u}>{u}</option>)}</select></label>
        <label className="field"><span>Notes / lot</span><Input value={note} onChange={e => setNote(e.target.value)} placeholder="Toast level, variety, opened…"/></label>
        <Button type="submit" disabled={!valid}>Add to pantry</Button>
      </form>
      {!items.length && <p className="empty">Your pantry is empty. Add what you have to start matching.</p>}
      <div className="pantry-items">{items.map(item => <div key={item.id} className="pantry-item"><div><b>{item.name}</b><small>{item.note}</small></div>
        <label className="field"><span className="sr-only">Quantity of {item.name}</span><Input type="number" min="0" step="any" value={item.amount} onChange={e => { const value = e.target.valueAsNumber; if (Number.isFinite(value) && value >= 0) onChange(items.map(i => i.id === item.id ? { ...i, amount: value } : i)); }}/></label>
        <span>{item.unit}</span><button className="outline-action" aria-label={`Remove ${item.name} from pantry`} onClick={() => onChange(items.filter(i => i.id !== item.id))}>Remove</button></div>)}</div>
    </section>
    <section className="card"><div className="cardhead"><div><em>WHAT CAN I BREW?</em><h2>Match your saved recipes</h2></div><label className="field"><span>Show</span><select value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All recipes</option><option value="covered">Ingredients covered</option><option value="close">Close — up to 2 shortages</option></select></label></div>
      <p>Matches use exact ingredient names and quantities, including finishing additions. Mass and volume are compared separately. CSB cards appear here after review and import. Check yeast dose, water, equipment, and process separately.</p>
      {!recipes.length && <p>Save a recipe or import a CSB card to see suggestions.</p>}
      {matches.filter(m => filter === "all" || (filter === "covered" ? m.ready : !m.ready && m.missing.length <= 2)).map(m => <article className="match-card" key={m.recipe.id}>
        <div className="cardhead"><div><h3>{m.recipe.name}</h3><span className="status-pill">{m.ready ? "Ingredients covered" : `${m.missing.length} ingredient shortages`}</span></div><Button onClick={() => onOpen(m.recipe)}>Open recipe</Button></div>
        <p>{m.recipe.source ? "CSB adaptation · recipe-card source" : "Your recipe · experimental unless separately tested"} · {m.recipe.volume} gal</p>
        <p>Yeast: {m.recipe.yeast} — {items.some(i => ingredientKey(i.name) === ingredientKey(m.recipe.yeast) && i.amount > 0) ? "on hand; confirm required dose" : "not recorded in pantry"}</p>
        {m.missing.length > 0 && <ul>{m.missing.map(n => <li key={`${n.name}-${n.unit}`}>{n.name}: need {n.amount.toFixed(3)} {n.unit}, have {n.available.toFixed(3)}; short {n.missing.toFixed(3)} {n.unit}{n.incompatible && " (other stock uses a different measurement type)"}</li>)}</ul>}
      </article>)}
    </section>
  </div>;
}
