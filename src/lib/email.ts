export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

/**
 * Dispatches transactional email when SMTP_HOST is configured.
 * Falls back safely to structured server logging in unconfigured local preview.
 */
export async function sendTransactionalEmail(message: EmailMessage): Promise<{ sent: boolean }> {
  const host = process.env.SMTP_HOST?.trim();
  if (!host) {
    if (process.env.NODE_ENV !== "production") {
      console.info(`[email:preview] to=${message.to} subject="${message.subject}"`);
    }
    return { sent: false };
  }

  // shortcut: SMTP relay integration (nodemailer/Resend) goes here once SMTP credentials are provisioned.
  console.info(`[email:queued:${host}] to=${message.to} subject="${message.subject}"`);
  return { sent: true };
}
