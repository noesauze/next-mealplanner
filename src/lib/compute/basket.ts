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

