import { gujaratiParser } from "./GujaratiParser.js";

const ignoredFarmerTokens = new Set(["no", "na", "ni", "nu", "bhai", "ભાઈ", "ben", "બેન", "hisab", "hisaab", "ભાવ", "bhav", "ketla", "aaje", "kal", "vechan", "batavo", "aavi", "aavya", "gaya", "gyu"]);
const relationTokens = new Set(["no", "na", "ni", "nu", "bhai", "ભાઈ", "ben", "બેન"]);

export type ExtractedEntities = {
  farmerName?: string;
  village?: string;
  product?: string;
  productKey?: string;
  quantity?: number;
  unit?: string;
  quality?: "GRADE_A" | "GRADE_B" | "GRADE_C";
};

export const entityExtractor = {
  extract(input: string): ExtractedEntities {
    const tokens = gujaratiParser.tokens(input);
    const product = gujaratiParser.findProduct(input);
    const quantity = gujaratiParser.findQuantity(tokens);
    const unit = gujaratiParser.findUnit(tokens);
    const quality = gujaratiParser.findQuality(tokens);
    const farmerName = firstUsefulToken(tokens, product?.displayName);
    const village = farmerName && !quantity ? firstUsefulToken(tokens.slice(1), product?.displayName) : undefined;

    return {
      farmerName,
      village: village && !isEntityToken(village, product?.displayName) ? village : undefined,
      product: product?.displayName,
      productKey: product?.key,
      quantity,
      unit,
      quality: quality?.grade
    };
  }
};

function firstUsefulToken(tokens: string[], product?: string) {
  return titleCase(tokens.find((token) => !ignoredFarmerTokens.has(token) && !relationTokens.has(token) && !isEntityToken(token, product)) ?? "");
}

function isEntityToken(value: string, product?: string) {
  return product?.toLowerCase() === value.toLowerCase() || /^\d+(\.\d+)?$/.test(value);
}

function titleCase(value: string) {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : undefined;
}
