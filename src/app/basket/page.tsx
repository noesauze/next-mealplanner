"use client";
import { useEffect, useState } from "react";

export default function BasketPage() {
  const [data, setData] = useState<any>(null);
  const [from, setFrom] = useState<string>(new Date().toISOString().slice(0,10));
  const [to, setTo] = useState<string>(new Date(Date.now()+7*864e5).toISOString().slice(0,10));

  useEffect(() => { (async()=>{
    const res = await fetch(`/api/basket?userId=demo-user&storeId=demo-store&from=${from}&to=${to}`);
    setData(await res.json());
  })(); }, [from,to]);

  const copyList = () => {
    if (!data) return;
    const lines = data.lines.map((l:any)=>`- ${l.packsNeeded}× ${l.productName} (${l.packageSize} ${l.unit}) — ${(l.estCostCents/100).toFixed(2)}€`).join('\n');
    const txt = `Panier du ${from} au ${to}\n${lines}\nTotal: ${(data.totals.costCents/100).toFixed(2)}€`;
    navigator.clipboard.writeText(txt);
    alert('Liste copiée (colle dans Notes / Drive / Keep)');
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Panier</h1>
      <div className="flex gap-2 items-center">
        <label>Du</label>
        <input type="date" value={from} onChange={e=>setFrom(e.target.value)} className="border px-2 py-1 rounded"/>
        <label>au</label>
        <input type="date" value={to} onChange={e=>setTo(e.target.value)} className="border px-2 py-1 rounded"/>
        <button className="border px-3 py-2 rounded" onClick={copyList}>Copier la liste</button>
      </div>
      {!data ? <p>Chargement…</p> : (
        <div className="space-y-2">
          <div className="text-sm">{data.totals.servings} portions · {(data.totals.costCents/100).toFixed(2)}€ · {(data.totals.costPerPortionCents/100).toFixed(2)}€/portion</div>
          <table className="w-full text-sm">
            <thead><tr className="text-left"><th>Ingrédient</th><th>Besoin</th><th>Stock</th><th>Net</th><th>Produit</th><th>Pack</th><th>Prix</th><th>Restes</th></tr></thead>
            <tbody>
              {data.lines.map((l:any,i:number)=> (
                <tr key={i} className="border-b">
                  <td>{l.ingredient}</td>
                  <td>{l.totalNeeded} {l.unit}</td>
                  <td>{l.onHand} {l.unit}</td>
                  <td>{l.netNeeded} {l.unit}</td>
                  <td>{l.productName}</td>
                  <td>{l.packsNeeded}× {l.packageSize} {l.unit}</td>
                  <td>{(l.estCostCents/100).toFixed(2)}€</td>
                  <td>{l.leftoverAfter} {l.unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

