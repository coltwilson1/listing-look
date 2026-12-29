import nodemailer from "nodemailer";

const escapeHtml = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function mailAccount() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) throw new Error("GMAIL_USER / GMAIL_APP_PASSWORD are not configured");
  return { user, transporter: nodemailer.createTransport({ service: "gmail", auth: { user, pass } }) };
}

export async function sendPasswordResetEmail({ to, username, link }) {
  const { user, transporter } = mailAccount();
  const account = username ? `the account "${username}"` : "your account";
  await transporter.sendMail({
    from: `"Elevate Marketing Co." <${user}>`,
    to,
    subject: "Reset your Elevate Marketing Co. password",
    text: `We received a request to reset the password for ${account}.\n\nChoose a new password: ${link}\n\nThis link works once and expires soon. If you didn't ask for this, you can ignore this email.`,
    html: `<div style="font-family:sans-serif;font-size:15px;color:#14243A;line-height:1.6">
<p>We received a request to reset the password for ${escapeHtml(account)}.</p>
<p><a href="${escapeHtml(link)}" style="display:inline-block;background:#14243A;color:#fff;padding:12px 24px;border-radius:999px;text-decoration:none">Choose a new password</a></p>
<p style="color:#555E6D">This link works once and expires soon. If you didn't ask for this, you can ignore this email.</p>
</div>`,
  });
}

// Emails a set of [label, value] rows to the site inbox via Google Workspace SMTP.
export async function sendFormEmail({ subject, heading, fields, replyName, replyEmail }) {
  const { user, transporter } = mailAccount();

  await transporter.sendMail({
    from: `"Elevate Website" <${user}>`,
    to: process.env.CONTACT_TO_EMAIL || user,
    replyTo: replyEmail ? `"${String(replyName || "").replace(/"/g, "")}" <${replyEmail}>` : undefined,
    subject,
    text: fields.map(([k, v]) => `${k}: ${v || "—"}`).join("\n"),
    html: `<h2 style="font-family:sans-serif">${escapeHtml(heading)}</h2>
<table style="font-family:sans-serif;font-size:14px;border-collapse:collapse">
${fields
  .map(
    ([k, v]) =>
      `<tr><td style="padding:6px 16px 6px 0;font-weight:bold;vertical-align:top">${escapeHtml(k)}</td><td style="padding:6px 0;white-space:pre-wrap">${escapeHtml(v) || "—"}</td></tr>`
  )
  .join("\n")}
</table>`,
  });
}
