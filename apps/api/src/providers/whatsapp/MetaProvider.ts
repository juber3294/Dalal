import { env } from "../../config/env.js";

export type SendWhatsAppInput = {
  phoneNumberId: string;
  accessToken: string;
  to: string;
  message: string;
};

export type InteractiveButton = { id: string; title: string };

export type SendInteractiveButtonsInput = {
  phoneNumberId: string;
  accessToken: string;
  to: string;
  bodyText: string;
  buttons: InteractiveButton[];
};

export type WhatsAppProviderResult = {
  providerMessageId: string;
  status: "SENT" | "FAILED";
  raw?: unknown;
};

async function postToGraphApi(phoneNumberId: string, accessToken: string, body: unknown): Promise<WhatsAppProviderResult> {
  const response = await fetch(`${env.META_WHATSAPP_API_URL}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });
  const payload = await response.json();
  if (!response.ok) return { providerMessageId: "", status: "FAILED", raw: payload };
  return { providerMessageId: payload.messages?.[0]?.id ?? `meta_${Date.now()}`, status: "SENT", raw: payload };
}

export const metaWhatsAppProvider = {
  async sendText(input: SendWhatsAppInput): Promise<WhatsAppProviderResult> {
    if (!input.accessToken || input.accessToken === "local") {
      return { providerMessageId: `local_${Date.now()}`, status: "SENT", raw: { mode: "local" } };
    }

    return postToGraphApi(input.phoneNumberId, input.accessToken, {
      messaging_product: "whatsapp",
      to: input.to,
      type: "text",
      text: { body: input.message }
    });
  },

  /** Meta caps interactive reply-button messages at 3 buttons per message. */
  async sendInteractiveButtons(input: SendInteractiveButtonsInput): Promise<WhatsAppProviderResult> {
    if (!input.accessToken || input.accessToken === "local") {
      return { providerMessageId: `local_${Date.now()}`, status: "SENT", raw: { mode: "local", buttons: input.buttons } };
    }

    return postToGraphApi(input.phoneNumberId, input.accessToken, {
      messaging_product: "whatsapp",
      to: input.to,
      type: "interactive",
      interactive: {
        type: "button",
        body: { text: input.bodyText },
        action: {
          buttons: input.buttons.slice(0, 3).map((button) => ({ type: "reply", reply: { id: button.id, title: button.title } }))
        }
      }
    });
  }
};
