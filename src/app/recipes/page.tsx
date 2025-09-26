"use client";
import { useState } from "react";

export default function RecipesPage() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [imported, setImported] = useState<any>(null);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Recettes</h1>
      <div className="flex gap-2">
        <input value={url} onChange={e=>setUrl(e.target.value)} placeholder="URL d'une recette" className="border px-3 py-2 rounded w-full"/>
        <button className="border px-3 py-2 rounded" onClick={async()=>{
          setLoading(true);
          const res = await fetch('/api/recipes/import', { method:'POST', body: JSON.stringify({ url, userId: 'demo-user' }) });
          setImported(await res.json());
          setLoading(false);
        }}>{loading? 'Import…':'Importer'}</button>
      </div>
      {imported && (
        <pre className="bg-neutral-100 p-3 rounded overflow-auto text-xs">{JSON.stringify(imported, null, 2)}</pre>
      )}
      {/* TODO: liste/CRUD recettes */}
    </div>
  );
}

