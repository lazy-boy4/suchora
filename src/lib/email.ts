export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

const DEFAULT_RESEND_FROM = "Suchora Parfums <onboarding@resend.dev>";

/**
 * Dispatches transactional email via Resend REST API when RESEND_API_KEY is configured.
 * Falls back safely to preview logging when unconfigured locally.
 */
export async function sendTransactionalEmail(
  message: EmailMessage
): Promise<{ sent: boolean }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    if (process.env.NODE_ENV !== "production") {
      console.info(
        `[email:preview] to=${message.to} subject="${message.subject}"`
      );
    }
    return { sent: false };
  }

  const from =
    process.env.EMAIL_FROM?.trim() ||
    process.env.SMTP_FROM?.trim() ||
    DEFAULT_RESEND_FROM;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [message.to],
        subject: message.subject,
        text: message.text,
        ...(message.html ? { html: message.html } : {}),
      }),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error(
        `Resend email failed (${res.status}):`,
        detail.slice(0, 300)
      );
      return { sent: false };
    }

    return { sent: true };
  } catch (error) {
    console.error("Resend email request failed:", error);
    return { sent: false };
  }
}
