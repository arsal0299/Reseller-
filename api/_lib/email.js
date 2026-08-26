// Minimal pluggable email sender.
//
// If RESEND_API_KEY is set, sends via Resend (https://resend.com).
// Swap this for SendGrid/Postmark/SES/etc if you prefer - only this
// file needs to change, callers just call sendEmail(...).
//
// If no provider is configured, it logs the email to the server console
// instead of sending it (useful in local dev so you can copy the reset
// link without hooking up a real mail provider yet).
export async function sendEmail({ to, subject, html }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "no-reply@example.com";

  if (!apiKey) {
    console.log(`[email:dev-mode] To: ${to} | Subject: ${subject}\n${html}`);
    return { simulated: true };
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to, subject, html }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Email send failed: ${res.status} ${body}`);
  }
  return { simulated: false };
}
