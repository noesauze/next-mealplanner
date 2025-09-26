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

