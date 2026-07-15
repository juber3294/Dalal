import { prisma } from "../../config/prisma.js";

export type TemplateVariables = Record<string, string | number | null | undefined>;

export const templateService = {
  async resolve(name: string, language: string, variables: TemplateVariables) {
    const template = await prisma.whatsAppTemplate.findFirst({
      where: { name, language, status: "APPROVED", deletedAt: null }
    });
    const body = template?.body ?? fallbackTemplates[name] ?? "";
    return applyVariables(body, variables);
  }
};

const fallbackTemplates: Record<string, string> = {
  SALE_COMPLETED:
    "Hello {{farmerName}},\n\nYour {{productName}} sale completed.\n\nQuantity: {{quantity}}\nRate: Rs {{rate}}\nFinal Amount: Rs {{finalAmount}}",
  PAYMENT_RECEIVED: "Payment of Rs {{amount}} has been recorded for {{productName}}.",
  ARRIVAL_CREATED: "Your lot {{arrivalNumber}} for {{productName}} has been recorded at APMC.",
  MARKET_PRICE_QUERY: "Today's rates:\n{{rates}}"
};

function applyVariables(template: string, variables: TemplateVariables) {
  return Object.entries(variables).reduce(
    (text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value ?? "")),
    template
  );
}
