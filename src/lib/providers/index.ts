import { openFoodFactsProvider } from "./openfoodfacts";
import { gs1Provider } from "./gs1";
import type { ProductProvider } from "./types";

export function getProvider(kind: "OFF" | "GS1" = "OFF"): ProductProvider {
  if (kind === "GS1") return gs1Provider;
  return openFoodFactsProvider;
}

