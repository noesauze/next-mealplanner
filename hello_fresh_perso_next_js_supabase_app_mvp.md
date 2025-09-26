# HelloFresh Perso – App MVP (Next.js + Supabase + Prisma + shadcn/ui)

Ce document te livre **une base de code complète** (fichiers clés) + les choix d’architecture pour transformer ton Excel en **appli web**. Tu peux copier-coller les fichiers dans un projet Next.js 14 (App Router).

> Stack : **Next.js 14**, **Supabase (Postgres)**, **Prisma**, **shadcn/ui**, **TypeScript**, **Zod**.
> Intégrations données produits : **Open Food Facts** (OFF) par défaut, **GS1** via un provider optionnel.

---

## 0) Quickstart (scaffold)

1. Crée le projet :
```bash
pnpm dlx create-next-app@latest hellofresh-perso --ts --eslint --app --src-dir --no-tailwind --import-alias "@/*"
cd hellofresh-perso
pnpm add @supabase/supabase-js @prisma/client prisma zod cheerio
pnpm add -D prisma typescript @types/node @types/cheerio
# Tailwind + shadcn
pnpm add tailwindcss postcss autoprefixer
pnpm dlx tailwindcss init -p
pnpm add class-variance-authority clsx tailwind-merge lucide-react
# (Optionnel) shadcn init (ou copie des composants minimalistes ci-dessous)
```
2. **Supabase** : crée un projet, récupère `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. **Prisma** : configure `DATABASE_URL` vers la base Postgres de Supabase.
4. `prisma migrate` + seed.
5. `pnpm dev`.

---

## 1) .env.local (exemple)
```env
DATABASE_URL="postgresql://postgres:postgres@db.host:5432/postgres?schema=public"
NEXT_PUBLIC_SUPABASE_URL="https://XXXX.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="ey..."
# Provider OFF (pas de clé requise)
OFF_BASE_URL="https://world.openfoodfacts.org"
# Provider GS1 (si contrat)
GS1_BASE_URL="https://api.gs1.org"
GS1_CLIENT_ID=""
GS1_CLIENT_SECRET=""
```

---

## 2) Prisma schema (domaines clés)

> Concepts : **Store** (enseigne), **Product** (générique), **StoreProduct** (SKU magasin + prix + pack), **Recipe**/**RecipeIngredient** (quantités par portion), **MealPlan**, **InventoryItem**, **UserPreference**. On calcule **basket** (panier) *à la volée* selon le **store cible** et on **arrondit** aux **formats vendus**.

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  // Utilise l'UUID de Supabase auth.users (id)
  id              String           @id
  createdAt       DateTime         @default(now())
  updatedAt       DateTime         @updatedAt
  profile         Profile?
  recipes         Recipe[]
  plans           MealPlan[]
  inventory       InventoryItem[]
  preferences     UserPreference?
}

model Profile {
  userId          String  @id
  user            User    @relation(fields: [userId], references: [id])
  displayName     String?
}

model Store {
  id              String   @id @default(cuid())
  name            String
  country         String   @default("FR")
  isActive        Boolean  @default(true)
  storeProducts   StoreProduct[]
}

model Product {
  id               String   @id @default(cuid())
  name             String
  defaultUnit      Unit
  substitutionKey  String?   // ex: "olive_oil", "onion" pour familles substituables
  shelfLifeDays    Int?      // conservation indicative
  notes            String?
  // mapping OFF/GS1 (optionnel)
  offCode          String?   // code OFF ou code-barres
  gs1Gtin          String?   // GTIN

  recipePrefs      RecipeIngredient[]
  storeVariants    StoreProduct[]
}

model StoreProduct {
  id           String  @id @default(cuid())
  storeId      String
  productId    String
  unit         Unit
  packageSize  Decimal // ex 500 g, 1 pcs, 1 000 ml
  priceCents   Int     // prix TTC paquet
  barcode      String? // EAN/GTIN
  isActive     Boolean @default(true)

  store        Store   @relation(fields: [storeId], references: [id])
  product      Product @relation(fields: [productId], references: [id])

  @@index([storeId])
  @@index([productId])
}

model Recipe {
  id             String   @id @default(cuid())
  userId         String
  name           String
  basePortions   Int      @default(2)
  prepTimeMin    Int?
  cookTimeMin    Int?
  tags           String[] @default([])
  url            String?
  imageUrl       String?

  user           User     @relation(fields: [userId], references: [id])
  ingredients    RecipeIngredient[]
  plans          MealPlan[]

  @@index([userId])
}

model RecipeIngredient {
  id               String  @id @default(cuid())
  recipeId         String
  name             String  // nom libre (lisible)
  unit             Unit
  qtyPerPortion    Decimal // quantité par portion (ex: 100 g)
  preferredProductId String? // si défini, prend ce produit de préférence

  recipe           Recipe  @relation(fields: [recipeId], references: [id])
  preferredProduct Product? @relation(fields: [preferredProductId], references: [id])

  @@index([recipeId])
}

model MealPlan {
  id         String   @id @default(cuid())
  userId     String
  date       DateTime
  meal       MealType @default(DINNER)
  recipeId   String
  portions   Int      @default(2)

  user       User     @relation(fields: [userId], references: [id])
  recipe     Recipe   @relation(fields: [recipeId], references: [id])

  @@index([userId, date])
}

model InventoryItem {
  id           String  @id @default(cuid())
  userId       String
  productId    String?
  name         String   // si pas de productId (libre)
  unit         Unit
  onHandQty    Decimal  // quantité en stock (unité de référence)
  asOfDate     DateTime @default(now())

  user         User     @relation(fields: [userId], references: [id])
  product      Product? @relation(fields: [productId], references: [id])

  @@index([userId])
}

model UserPreference {
  userId               String  @id
  user                 User    @relation(fields: [userId], references: [id])
  diet                 Diet    @default(OMNIVORE)
  budgetCentsPerPortion Int?   // plafond visé
  excludedIngredients   String[] @default([])
  favoriteStores        String[] @default([]) // storeIds ordonnés
}

enum Unit {
  g
  ml
  pcs
}

enum MealType {
  BREAKFAST
  LUNCH
  DINNER
}

enum Diet {
  OMNIVORE
  VEGETARIAN
  VEGAN
}
```

---

## 3) lib Prisma & Supabase

```ts
// src/lib/db.ts
import { PrismaClient } from "@prisma/client";

const globalForPrisma = global as unknown as { prisma: PrismaClient };
export const prisma = globalForPrisma.prisma || new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
```

```ts
// src/lib/supabase-browser.ts
import { createClient } from "@supabase/supabase-js";
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);
```

---

## 4) Providers produits (OFF/GS1)

```ts
// src/lib/providers/types.ts
export type ProductSearchItem = {
  name: string;
  brand?: string;
  quantity?: string; // ex "500 g"
  gtin?: string;     // EAN/GTIN
  offCode?: string;  // id OFF
  imageUrl?: string;
  unitGuess?: "g" | "ml" | "pcs";
  packageSizeGuess?: number; // 500
};

export interface ProductProvider {
  search(query: string): Promise<ProductSearchItem[]>;
  byBarcode?(gtin: string): Promise<ProductSearchItem | null>;
}
```

```ts
// src/lib/providers/openfoodfacts.ts
import type { ProductProvider, ProductSearchItem } from "./types";

export const openFoodFactsProvider: ProductProvider = {
  async search(query: string): Promise<ProductSearchItem[]> {
    const base = process.env.OFF_BASE_URL || "https://world.openfoodfacts.org";
    const url = `${base}/api/v2/search?fields=product_name,brands,code,quantity,images&countries_tags=france&sort_by=popularity&categories_tags_en=` +
      `&page_size=10&search_terms=${encodeURIComponent(query)}`;
    const res = await fetch(url, { next: { revalidate: 60 * 60 } });
    if (!res.ok) return [];
    const data = await res.json();
    const products = (data.products || []) as any[];
    return products.map((p) => normalizeOFF(p)).filter(Boolean) as ProductSearchItem[];
  },
  async byBarcode(gtin: string) {
    const base = process.env.OFF_BASE_URL || "https://world.openfoodfacts.org";
    const res = await fetch(`${base}/api/v0/product/${gtin}.json`);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.product) return null;
    return normalizeOFF(data.product) as ProductSearchItem;
  },
};

function normalizeOFF(p: any): ProductSearchItem | null {
  const name = p.product_name || p.product_name_fr;
  if (!name) return null;
  const quantity = p.quantity as string | undefined; // e.g., "500 g"
  const { unitGuess, packageSizeGuess } = parseQuantity(quantity);
  return {
    name,
    brand: p.brands,
    quantity,
    gtin: p.code,
    offCode: p.code,
    imageUrl: p.image_url || p.image_front_url,
    unitGuess,
    packageSizeGuess,
  };
}

function parseQuantity(q?: string): { unitGuess?: "g" | "ml" | "pcs"; packageSizeGuess?: number } {
  if (!q) return {};
  const m = q.match(/([0-9]+(?:[.,][0-9]+)?)\s*(g|ml|cl|l|x|pcs)/i);
  if (!m) return {};
  let val = parseFloat(m[1].replace(",", "."));
  let unit = m[2].toLowerCase();
  if (unit === "cl") { val = val * 10; unit = "ml"; }
  if (unit === "l")  { val = val * 1000; unit = "ml"; }
  if (unit === "x" || unit === "pcs") unit = "pcs";
  return { unitGuess: unit as any, packageSizeGuess: val };
}
```

```ts
// src/lib/providers/gs1.ts (squelette, nécessite contrat/clé)
import type { ProductProvider, ProductSearchItem } from "./types";

export const gs1Provider: ProductProvider = {
  async search(query: string): Promise<ProductSearchItem[]> {
    // TODO: appeler l'API GS1 FR CodeOnline (selon contrat) pour obtenir GTIN + libellés
    // Placeholder : renvoyer []
    return [];
  },
  async byBarcode(gtin: string): Promise<ProductSearchItem | null> {
    // TODO: API GS1 by GTIN
    return null;
  },
};
```

```ts
// src/lib/providers/index.ts
import { openFoodFactsProvider } from "./openfoodfacts";
import { gs1Provider } from "./gs1";
import type { ProductProvider } from "./types";

export function getProvider(kind: "OFF" | "GS1" = "OFF"): ProductProvider {
  if (kind === "GS1") return gs1Provider;
  return openFoodFactsProvider;
}
```

---

## 5) Algorithme panier (arrondi aux packs) & restes

```ts
// src/lib/compute/basket.ts
import { prisma, } from "../db";
import { Unit } from "@prisma/client";

export type BasketRequest = {
  userId: string;
  storeId: string;      // magasin cible
  from: Date;           // plage de planification
  to: Date;
};

export type BasketLine = {
  ingredient: string;
  unit: Unit;
  totalNeeded: number;
  onHand: number;
  netNeeded: number;
  productId: string;
  productName: string;
  packageSize: number;
  priceCents: number;
  packsNeeded: number;
  estCostCents: number;
  leftoverAfter: number;
};

export async function computeBasket(req: BasketRequest): Promise<{ lines: BasketLine[]; totals: { servings: number; costCents: number; costPerPortionCents: number; leftoverTotal: number } }> {
  // 1) Récupérer plans dans la plage
  const plans = await prisma.mealPlan.findMany({
    where: { userId: req.userId, date: { gte: req.from, lte: req.to } },
    include: { recipe: { include: { ingredients: true } } },
  });
  const totalServings = plans.reduce((s, p) => s + p.portions, 0);

  // 2) Agréger besoins par ingrédient
  const needMap = new Map<string, { unit: Unit; qty: number; preferredProductId?: string }>();
  for (const p of plans) {
    for (const ing of p.recipe.ingredients) {
      const key = ing.name.toLowerCase();
      const prev = needMap.get(key) || { unit: ing.unit, qty: 0, preferredProductId: ing.preferredProductId || undefined };
      prev.qty += Number(ing.qtyPerPortion) * p.portions;
      needMap.set(key, prev);
    }
  }

  // 3) Stock utilisateur
  const inventory = await prisma.inventoryItem.findMany({ where: { userId: req.userId } });
  const stockMap = new Map<string, number>();
  for (const item of inventory) {
    const key = (item.name || "").toLowerCase();
    if (!key) continue;
    stockMap.set(key, (stockMap.get(key) || 0) + Number(item.onHandQty));
  }

  // 4) Mapping ingrédient -> Product + StoreProduct
  const lines: BasketLine[] = [];
  for (const [name, { unit, qty, preferredProductId }] of needMap.entries()) {
    const onHand = stockMap.get(name) || 0;
    const net = Math.max(0, qty - onHand);
    if (net === 0) continue;

    // Trouver un Product
    let product = null as any;
    if (preferredProductId) {
      product = await prisma.product.findUnique({ where: { id: preferredProductId } });
    }
    if (!product) {
      // fallback: trouver par substitutionKey = nom normalisé
      product = await prisma.product.findFirst({ where: { name: { equals: name, mode: "insensitive" } } });
    }
    if (!product) {
      // Dernier recours: créer un produit minimal
      product = await prisma.product.create({ data: { name, defaultUnit: unit } });
    }

    // Choisir la meilleure variante du magasin (prix minimal / unité compatible)
    const variants = await prisma.storeProduct.findMany({ where: { storeId: req.storeId, productId: product.id, isActive: true } });
    if (variants.length === 0) {
      // Pas de SKU magasin: on crée une ligne "fantôme" (sans prix)
      lines.push({
        ingredient: name,
        unit, totalNeeded: qty, onHand, netNeeded: net,
        productId: product.id, productName: product.name,
        packageSize: 1, priceCents: 0, packsNeeded: 0, estCostCents: 0, leftoverAfter: 0,
      });
      continue;
    }
    const v = variants.sort((a,b) => a.priceCents - b.priceCents)[0];
    const packsNeeded = Math.ceil(net / Number(v.packageSize));
    const estCostCents = packsNeeded * v.priceCents;
    const leftoverAfter = packsNeeded * Number(v.packageSize) - net;

    lines.push({
      ingredient: name,
      unit, totalNeeded: qty, onHand, netNeeded: net,
      productId: product.id, productName: product.name,
      packageSize: Number(v.packageSize), priceCents: v.priceCents,
      packsNeeded, estCostCents, leftoverAfter,
    });
  }

  const costCents = lines.reduce((s, l) => s + l.estCostCents, 0);
  const leftoverTotal = lines.reduce((s, l) => s + l.leftoverAfter, 0);
  const costPerPortionCents = totalServings ? Math.round(costCents / totalServings) : 0;

  return { lines, totals: { servings: totalServings, costCents, costPerPortionCents, leftoverTotal } };
}
```

---

## 6) Suggestions recettes pour écouler les restes

```ts
// src/lib/compute/suggest.ts
import { prisma } from "../db";
import { Unit } from "@prisma/client";

type Leftover = { name: string; unit: Unit; qty: number };

type Suggestion = {
  recipeId: string;
  name: string;
  score: number;            // 0..1 couverture des restes
  missingCount: number;     // nb d'ingrédients manquants
  estimatedCostCents?: number; // si on a des StoreProduct
};

export async function suggestRecipesUsingLeftovers(userId: string, leftovers: Leftover[], diet?: "VEGETARIAN" | "VEGAN", budgetCentsPerPortion?: number) {
  const recipes = await prisma.recipe.findMany({ where: { userId }, include: { ingredients: true } });
  const leftMap = new Map(leftovers.map(l => [l.name.toLowerCase(), l]));

  const suggestions: Suggestion[] = [];
  for (const r of recipes) {
    // Filtrage diet par tags
    if (diet === "VEGAN" && !r.tags.includes("vegan")) continue;
    if (diet === "VEGETARIAN" && !(r.tags.includes("vegetarian") || r.tags.includes("veggie"))) continue;

    let covered = 0; let needed = 0; let missing = 0;
    for (const ing of r.ingredients) {
      needed += Number(ing.qtyPerPortion);
      const l = leftMap.get(ing.name.toLowerCase());
      if (!l) { missing++; continue; }
      const cover = Math.min(Number(ing.qtyPerPortion), l.qty);
      covered += cover;
    }
    const score = needed ? covered / needed : 0;
    if (score < 0.2) continue; // seuil minimal

    suggestions.push({ recipeId: r.id, name: r.name, score, missingCount: missing });
  }

  // Tri: max score, puis moins de manquants
  suggestions.sort((a,b) => b.score - a.score || a.missingCount - b.missingCount);
  return suggestions.slice(0, 10);
}
```

---

## 7) Import de recette via URL (schema.org/Recipe)

```ts
// src/app/api/recipes/import/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import * as cheerio from "cheerio";
import { z } from "zod";

const Body = z.object({ url: z.string().url(), userId: z.string() });

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { url, userId } = Body.parse(body);

  const html = await fetch(url).then(r => r.text());
  const $ = cheerio.load(html);
  // Extraire JSON-LD schema.org/Recipe
  const jsonld = $('script[type="application/ld+json"]').toArray().map(s => $(s).contents().text()).join("\n");
  const blocks = safeParseJSONLD(jsonld).filter((b) => b['@type']?.toLowerCase().includes("recipe"));
  const recipe = blocks[0] as any;

  const name = recipe?.name || $('meta[property="og:title"]').attr('content') || $('title').text().trim();
  const image = Array.isArray(recipe?.image) ? recipe.image[0] : recipe?.image;
  const prep = parseInt(recipe?.prepTime?.match(/PT(\d+)M/)?.[1] || "0", 10);
  const cook = parseInt(recipe?.cookTime?.match(/PT(\d+)M/)?.[1] || "0", 10);
  const portions = parseInt(recipe?.recipeYield?.toString().match(/\d+/)?.[0] || "2", 10);

  const ingredients: { name: string; unit: "g"|"ml"|"pcs"; qtyPerPortion: number }[] = [];
  const lines: string[] = recipe?.recipeIngredient || [];
  for (const line of lines) {
    const parsed = parseIngredientLine(line);
    if (parsed) ingredients.push(parsed);
  }

  const r = await prisma.recipe.create({
    data: {
      userId,
      name,
      basePortions: portions,
      prepTimeMin: prep,
      cookTimeMin: cook,
      imageUrl: image,
      url,
      tags: [],
      ingredients: {
        create: ingredients.map(i => ({ name: i.name, unit: i.unit, qtyPerPortion: i.qtyPerPortion }))
      }
    },
    include: { ingredients: true }
  });

  return NextResponse.json({ recipe: r });
}

function safeParseJSONLD(text: string): any[] {
  const arr: any[] = [];
  const chunks = text.split(/\n/).filter(Boolean);
  for (const c of chunks) {
    try {
      const j = JSON.parse(c);
      if (Array.isArray(j)) arr.push(...j); else arr.push(j);
    } catch {}
  }
  return arr;
}

function parseIngredientLine(line: string) {
  // Très simple : détecter quantité + unité + nom
  // ex: "100 g spaghetti" / "1 oignon" / "2 c. à s. d'huile d'olive"
  const l = line.toLowerCase().replace(/,/g, ' ');
  const m = l.match(/(\d+[\/,\.]?\d*)\s*(g|grammes?|ml|l|cl|pcs?|oignon?s?|gousses?)?\s*(.*)/);
  let qty = 1, unit: any = 'pcs', name = l;
  if (m) {
    qty = evalFraction(m[1]);
    const u = (m[2]||'').trim();
    const rest = (m[3]||'').trim();
    if (/g|gram/.test(u)) unit = 'g';
    else if (u === 'ml' || u === 'cl' || u === 'l') unit = 'ml';
    else unit = 'pcs';
    name = rest || l;
  }
  // Par portion : on normalise sur basePortions plus loin si besoin
  return { name: name.trim(), unit, qtyPerPortion: qty };
}

function evalFraction(s: string) {
  if (s.includes('/')) { const [a,b] = s.split('/').map(Number); return a/b; }
  return parseFloat(s.replace(',', '.'));
}
```

---

## 8) API panier & suggestions

```ts
// src/app/api/basket/route.ts
import { NextRequest, NextResponse } from "next/server";
import { computeBasket } from "@/lib/compute/basket";
import { z } from "zod";

const Q = z.object({ userId: z.string(), storeId: z.string(), from: z.string(), to: z.string() });

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const parsed = Q.parse({
    userId: searchParams.get('userId'),
    storeId: searchParams.get('storeId'),
    from: searchParams.get('from'),
    to: searchParams.get('to'),
  });
  const res = await computeBasket({ userId: parsed.userId, storeId: parsed.storeId, from: new Date(parsed.from), to: new Date(parsed.to) });
  return NextResponse.json(res);
}
```

```ts
// src/app/api/suggest/route.ts
import { NextRequest, NextResponse } from "next/server";
import { suggestRecipesUsingLeftovers } from "@/lib/compute/suggest";
import { z } from "zod";

const Q = z.object({ userId: z.string() });

export async function POST(req: NextRequest) {
  const { userId, leftovers, diet, budgetCentsPerPortion } = await req.json();
  Q.parse({ userId });
  const res = await suggestRecipesUsingLeftovers(userId, leftovers || [], diet, budgetCentsPerPortion);
  return NextResponse.json({ suggestions: res });
}
```

---

## 9) UI (pages principales)

> Pages: **/recipes** (CRUD + import URL), **/planner** (planifier recettes/portions), **/basket** (panier calculé, export Drive/Notes/clipboard), **/inventory**, **/settings** (préférences: véggie, budget, magasins favoris).

```tsx
// src/app/layout.tsx
import "@/styles/globals.css";
import Link from "next/link";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-screen bg-neutral-50">
        <nav className="sticky top-0 z-10 border-b bg-white">
          <div className="mx-auto max-w-5xl flex gap-4 p-3 text-sm">
            <Link href="/recipes">Recettes</Link>
            <Link href="/planner">Planning</Link>
            <Link href="/basket">Panier</Link>
            <Link href="/inventory">Stock</Link>
            <Link href="/settings">Préférences</Link>
          </div>
        </nav>
        <main className="mx-auto max-w-5xl p-4">{children}</main>
      </body>
    </html>
  );
}
```

```tsx
// src/app/recipes/page.tsx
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
```

```tsx
// src/app/basket/page.tsx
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
```

*(Ajoute /planner, /inventory, /settings sur le même modèle — formulaires CRUD simples.)*

---

## 10) Export Notes/Drive

- **Copie presse-papier** (implémenté) → collable dans Apple Notes, Google Keep, etc.
- **Téléchargement .txt** : `URL.createObjectURL(new Blob([txt]))` + `<a download>`.
- **Web Share API** : `navigator.share({ text: txt })` (mobile).

---

## 11) Seed de base (optionnel)

```ts
// prisma/seed.ts
import { PrismaClient, Unit } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  const userId = "demo-user"; // = supabase auth user id
  const store = await prisma.store.upsert({ where:{ id:"demo-store" }, update:{}, create:{ id:"demo-store", name:"Carrefour (démo)" } });

  const products = await prisma.$transaction([
    prisma.product.upsert({ where:{ id:"SPAG500" }, update:{}, create:{ id:"SPAG500", name:"Spaghetti (sec)", defaultUnit: Unit.g } }),
    prisma.product.upsert({ where:{ id:"TOMC400" }, update:{}, create:{ id:"TOMC400", name:"Tomates concassées", defaultUnit: Unit.g } }),
    prisma.product.upsert({ where:{ id:"GAR001" }, update:{}, create:{ id:"GAR001", name:"Ail", defaultUnit: Unit.pcs } }),
    prisma.product.upsert({ where:{ id:"OLIV1L" }, update:{}, create:{ id:"OLIV1L", name:"Huile d'olive", defaultUnit: Unit.ml } }),
    prisma.product.upsert({ where:{ id:"ONI1KG" }, update:{}, create:{ id:"ONI1KG", name:"Oignon", defaultUnit: Unit.g } }),
  ]);

  await prisma.storeProduct.createMany({ data: [
    { id:"SPAG500-CARF", storeId: store.id, productId:"SPAG500", unit:Unit.g, packageSize: new prisma.Prisma.Decimal(500), priceCents:120 },
    { id:"TOMC400-CARF", storeId: store.id, productId:"TOMC400", unit:Unit.g, packageSize: new prisma.Prisma.Decimal(400), priceCents:90 },
    { id:"GAR001-CARF", storeId: store.id, productId:"GAR001", unit:Unit.pcs, packageSize: new prisma.Prisma.Decimal(1), priceCents:50 },
    { id:"OLIV1L-CARF", storeId: store.id, productId:"OLIV1L", unit:Unit.ml, packageSize: new prisma.Prisma.Decimal(1000), priceCents:600 },
    { id:"ONI1KG-CARF", storeId: store.id, productId:"ONI1KG", unit:Unit.g, packageSize: new prisma.Prisma.Decimal(1000), priceCents:150 },
  ]});

  const r = await prisma.recipe.create({ data: {
    userId,
    name:"Pasta al Pomodoro",
    basePortions:2,
    tags:["pasta","quick"],
    ingredients:{ create:[
      { name:"Spaghetti", unit:Unit.g, qtyPerPortion:100, preferredProductId:"SPAG500" },
      { name:"Tomates concassées", unit:Unit.g, qtyPerPortion:150, preferredProductId:"TOMC400" },
      { name:"Ail", unit:Unit.pcs, qtyPerPortion:0.25, preferredProductId:"GAR001" },
      { name:"Huile d'olive", unit:Unit.ml, qtyPerPortion:10, preferredProductId:"OLIV1L" },
      { name:"Oignon", unit:Unit.g, qtyPerPortion:40, preferredProductId:"ONI1KG" },
    ]}
  }});

  await prisma.mealPlan.createMany({ data:[
    { userId, date: new Date(), meal:"DINNER", recipeId: r.id, portions:2 },
    { userId, date: new Date(Date.now()+2*864e5), meal:"DINNER", recipeId: r.id, portions:2 },
  ]});
}

main().finally(()=>prisma.$disconnect());
```

---

## 12) Sécurité & multi-tenant (Supabase RLS)

- Associe chaque ligne au `userId` (UUID Supabase).
- Active **RLS** et politiques du type : "l’utilisateur ne voit que ses données".
- Avec Prisma, connecte-toi avec un **service role** côté server (API routes seulement).

---

## 13) Roadmap courte

- ✅ MVP : Recettes (CRUD + import), Planning, Panier (arrondi packs), Stock, Préférences.
- 🔜 Améliorer l’import (parsing unités, fractions, c.à.s/c.à.c), tags diet auto.
- 🔜 Suggestions restes + contraintes budget/veggie (pondération coût/portion).
- 🔜 Multi-magasins : choix d’ordre de préférence + bascule magasin.
- 🔜 Liens profonds vers pages produits drive (si mappage SKU créé).
- 🔜 Provider GS1 si contrat (fiabilité GTIN).

---

## 14) Notes d’implémentation

- **Unités** : garde `g/ml/pcs` simples pour commencer ; ajoute une table `UnitConversion` si tu veux gérer tasse/càs/càc.
- **Prix** : toujours en `priceCents` (entier).
- **Arrondis** : `packs = ceil(net / packageSize)` ; **restes** = `packs*packageSize - net`.
- **Coût/portion** : `totalCost / totalServings` calculé côté server puis affiché.
- **Import recette** : priorité au JSON-LD `schema.org/Recipe`, fallback au parsing texte.
- **OFF** : pas de prix → utilise **StoreProduct** pour les prix réels (saisie ou scraping privé si tu assumes le risque CGU).
- **GS1** : data "source marque" ; intègre via le provider stub si accès.

---

**Fin du blueprint.** Tu peux démarrer avec ces fichiers, et on itère ensuite sur l’UX (shadcn), l’algorithme de suggestions et le mapping multi-magasins.

