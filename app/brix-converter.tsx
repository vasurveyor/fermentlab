"use client";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { MAX_CONVERSION_BRIX, brixToSpecificGravity, specificGravityToBrix } from "@/lib/brewing";

export default function BrixConverter() {
  const [input, setInput] = useState<{ scale: "brix" | "sg"; value: string }>({ scale: "brix", value: "20" });
  const empty = input.value.trim() === "";
  const value = empty ? NaN : Number(input.value);
  const sg = input.scale === "brix" ? brixToSpecificGravity(value) : specificGravityToBrix(value) === null ? null : value;
  const brix = input.scale === "sg" ? specificGravityToBrix(value) : brixToSpecificGravity(value) === null ? null : value;
  const invalid = !empty && (sg === null || brix === null);
  return <section aria-labelledby="brix-title" className="gravity-converter">
    <h3 id="brix-title">Brix ↔ specific gravity</h3>
    <p>Before fermentation: enter either value to convert the other. Estimates for sugar solutions, supported from 0–50 °Bx.</p>
    <div className="fields two">
      <label className="field"><span>Brix (°Bx)</span><Input type="number" min="0" max="50" step="0.1" aria-describedby="brix-help" value={input.scale === "brix" ? input.value : brix === null ? "" : brix.toFixed(2)} onChange={e => setInput({ scale: "brix", value: e.target.value })}/></label>
      <label className="field"><span>Specific gravity (SG)</span><Input type="number" min="1" step="0.001" aria-describedby="brix-help" value={input.scale === "sg" ? input.value : sg === null ? "" : sg.toFixed(4)} onChange={e => setInput({ scale: "sg", value: e.target.value })}/></label>
    </div>
    <p aria-live="polite">{invalid ? `Enter 0–50 °Bx or SG from 1.0000 to ${brixToSpecificGravity(MAX_CONVERSION_BRIX)!.toFixed(4)}.` : empty ? "Enter Brix or specific gravity." : `${brix?.toFixed(2)} °Bx ≈ ${sg?.toFixed(4)} SG`}</p>
    <p id="brix-help">After fermentation starts, a refractometer reading needs alcohol correction using the original reading. This converter does not perform that correction.</p>
  </section>;
}
