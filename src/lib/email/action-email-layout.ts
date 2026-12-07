import { escapeHtml } from "./escape-html";

type ActionEmail = {
  /** Shown above the button. Plain text; escaped here. */
  greetingName: string;
  intro: string;
  actionLabel: string;
  actionUrl: string;
  /** Lifetime and "ignore this" note under the button. */
  footnote: string;
};

/**
 * Simple single-button email shared by account messages. Inline styles only,
 * because most email clients drop stylesheets.
 */
export function renderActionEmail(email: ActionEmail) {
  const name = escapeHtml(email.greetingName);
  const url = escapeHtml(email.actionUrl);

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#faf6f4;font-family:Arial,Helvetica,sans-serif;color:#2b2024;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px;">
      <tr><td>
        <p style="margin:0 0 24px;font-size:20px;font-weight:bold;">Make My Marriage</p>
        <p style="margin:0 0 16px;font-size:16px;">Hi ${name},</p>
        <p style="margin:0 0 24px;font-size:16px;line-height:1.5;">${escapeHtml(email.intro)}</p>
        <p style="margin:0 0 24px;">
          <a href="${url}" style="display:inline-block;background:#9d4b5f;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-size:16px;">${escapeHtml(email.actionLabel)}</a>
        </p>
        <p style="margin:0 0 8px;font-size:14px;line-height:1.5;color:#6b5a60;">${escapeHtml(email.footnote)}</p>
        <p style="margin:0;font-size:12px;line-height:1.5;color:#6b5a60;word-break:break-all;">If the button doesn't work, copy this link into your browser: ${url}</p>
      </td></tr>
    </table>
  </body>
</html>`;

  const text = [
    `Hi ${email.greetingName},`,
    "",
    email.intro,
    "",
    `${email.actionLabel}: ${email.actionUrl}`,
    "",
    email.footnote,
    "",
    "Make My Marriage",
  ].join("\n");

  return { html, text };
}
