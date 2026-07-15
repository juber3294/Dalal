import { intentService } from "./ai/IntentService.js";
export const gujaratiParserService = {
    parse(rawText) {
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
