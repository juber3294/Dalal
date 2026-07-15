import { env } from "../../config/env.js";
export const metaWhatsAppProvider = {
    async sendText(input) {
        if (!input.accessToken || input.accessToken === "local") {
            return { providerMessageId: `local_${Date.now()}`, status: "SENT", raw: { mode: "local" } };
        }
        const response = await fetch(`${env.META_WHATSAPP_API_URL}/${input.phoneNumberId}/messages`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${input.accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                messaging_product: "whatsapp",
                to: input.to,
                type: "text",
                text: { body: input.message }
            })
        });
        const payload = await response.json();
        if (!response.ok)
            return { providerMessageId: "", status: "FAILED", raw: payload };
        return { providerMessageId: payload.messages?.[0]?.id ?? `meta_${Date.now()}`, status: "SENT", raw: payload };
    }
};
