import { intentService, type AssistantIntent } from "./ai/IntentService.js";

export type ParsedVoiceCommand = {
  intent: AssistantIntent;
  farmer?: string;
  farmerName?: string;
  village?: string;
  product?: string;
  productKey?: string;
  quantity?: number;
  unit?: string;
  confidence: number;
  language: "gu-IN";
  data: ReturnType<typeof intentService.detect>["data"];
};

export const gujaratiParserService = {
  parse(rawText: string): ParsedVoiceCommand {
    const result = intentService.detect(rawText);
    return {
      intent: result.intent,
      farmer: result.data.farmerName,
      farmerName: result.data.farmerName,
      village: result.data.village,
      product: result.data.product,
      productKey: result.data.productKey,
      quantity: result.data.quantity,
      unit: result.data.unit,
      confidence: result.confidence,
      language: result.language,
      data: result.data
    };
  }
};
