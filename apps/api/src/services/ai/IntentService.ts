import { entityExtractor } from "./EntityExtractor.js";

export type AssistantIntent = "ARRIVAL_CREATE" | "PAYMENT_QUERY" | "PRICE_QUERY" | "SALE_QUERY" | "FARMER_SEARCH" | "ADVANCE_QUERY" | "UNKNOWN";

export type IntentResult = {
  intent: AssistantIntent;
  confidence: number;
  language: "gu-IN";
  data: {
    farmerName?: string;
    village?: string;
    product?: string;
    productKey?: string;
    quantity?: number;
    unit?: string;
    quality?: "GRADE_A" | "GRADE_B" | "GRADE_C";
  };
};

export const intentService = {
  detect(input: string): IntentResult {
    const normalized = input.trim().toLowerCase();
    const data = entityExtractor.extract(input);

    if (containsAny(normalized, ["udhar", "ઉધાર", "aagodu", "aagodu", "advance", "aavak aapo"])) {
      return { intent: "ADVANCE_QUERY", confidence: data.farmerName ? 0.9 : 0.72, language: "gu-IN", data };
    }

    if (containsAny(normalized, ["hisab", "hisaab", "હિસાબ", "baki", "બાકી", "paisa", "પૈસા"])) {
      return { intent: "PAYMENT_QUERY", confidence: data.farmerName ? 0.9 : 0.72, language: "gu-IN", data };
    }

    if (containsAny(normalized, ["ketla", "કેટલા", "bhav", "ભાવ", "gai", "ગઈ", "rate", "price"])) {
      return { intent: "PRICE_QUERY", confidence: data.product ? 0.88 : 0.7, language: "gu-IN", data };
    }

    if (containsAny(normalized, ["vechan", "વેચાણ", "vechayo", "વેચાયો", "sale", "sales", "batavo", "બતાવો"])) {
      return { intent: "SALE_QUERY", confidence: data.product || data.farmerName ? 0.84 : 0.66, language: "gu-IN", data };
    }

    if (data.product && data.quantity) {
      return { intent: "ARRIVAL_CREATE", confidence: Math.min(0.97, data.unit ? 0.94 : 0.88), language: "gu-IN", data: { ...data, unit: data.unit ?? "BAG" } };
    }

    if (data.farmerName) return { intent: "FARMER_SEARCH", confidence: 0.62, language: "gu-IN", data };
    return { intent: "UNKNOWN", confidence: 0.2, language: "gu-IN", data };
  }
};

function containsAny(text: string, terms: string[]) {
  return terms.some((term) => text.includes(term));
}
