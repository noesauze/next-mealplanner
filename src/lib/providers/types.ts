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

