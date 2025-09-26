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

