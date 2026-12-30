import nodemailer from "nodemailer";

const escapeHtml = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function mailAccount() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) throw new Error("GMAIL_USER / GMAIL_APP_PASSWORD are not configured");
  return { user, transporter: nodemailer.createTransport({ service: "gmail", auth: { user, pass }, connectionTimeout: 10_000 }) };
}

// Checks that the sending account accepts our login. Sends nothing.
export async function checkEmailConnection() {
  try {
    const { user, transporter } = mailAccount();
    await transporter.verify();
    return { ok: true, from: user };
  } catch (err) {
    console.error("Email check failed:", err);
    if (/not configured/.test(err.message)) {
      return { ok: false, problem: "GMAIL_USER or GMAIL_APP_PASSWORD is missing from your Vercel settings." };
    }
    if (err.code === "EAUTH") {
      return { ok: false, problem: "Google rejected the email login. Create a new app password and save it as GMAIL_APP_PASSWORD in Vercel." };
    }
    return { ok: false, problem: "Couldn't connect to Google's email service. Try again in a few minutes." };
  }
}

// Returns whether the email was accepted for delivery.
export async function sendPasswordEmail({ to, username, link, welcome = false }) {
  const intro = welcome
    ? `Your Elevate Marketing Co. client portal is ready.${username ? ` Your username is ${username}.` : ""}`
    : `We received a request to reset the password for ${username ? `the account "${username}"` : "your account"}.`;
  const action = welcome ? "Choose your password" : "Choose a new password";
  const note = welcome
    ? "This link works once and expires soon. If it stops working, use \"Forgot password?\" on the login page to get a new one."
    : "This link works once and expires soon. If you didn't ask for this, you can ignore this email.";

  try {
    const { user, transporter } = mailAccount();
    await transporter.sendMail({
      from: `"Elevate Marketing Co." <${user}>`,
      to,
      subject: welcome ? "Welcome to your Elevate Marketing Co. portal" : "Reset your Elevate Marketing Co. password",
      text: `${intro}\n\n${action}: ${link}\n\n${note}`,
      html: `<div style="font-family:sans-serif;font-size:15px;color:#14243A;line-height:1.6">
<p>${escapeHtml(intro)}</p>
<p><a href="${escapeHtml(link)}" style="display:inline-block;background:#14243A;color:#fff;padding:12px 24px;border-radius:999px;text-decoration:none">${action}</a></p>
<p style="color:#555E6D">${escapeHtml(note)}</p>
</div>`,
    });
    return true;
  } catch (err) {
    console.error("Password email failed:", err);
    return false;
  }
}

// A short message to a client with one button. Returns whether it was accepted for delivery.
async function sendClientEmail({ to, subject, lines, action, link }) {
  const note = "Questions? Just reply to this email.";
  try {
    const { user, transporter } = mailAccount();
    await transporter.sendMail({
      from: `"Elevate Marketing Co." <${user}>`,
      to,
      subject,
      text: `${lines.join("\n\n")}\n\n${action}: ${link}\n\n${note}`,
      html: `<div style="font-family:sans-serif;font-size:15px;color:#14243A;line-height:1.6">
${lines.map((l) => `<p>${escapeHtml(l)}</p>`).join("\n")}
<p><a href="${escapeHtml(link)}" style="display:inline-block;background:#14243A;color:#fff;padding:12px 24px;border-radius:999px;text-decoration:none">${escapeHtml(action)}</a></p>
<p style="color:#555E6D">${escapeHtml(note)}</p>
</div>`,
    });
    return true;
  } catch (err) {
    console.error("Client email failed:", err);
    return false;
  }
}

const hello = (name) => `Hi${name ? ` ${name}` : ""},`;

// Asks a client whether they'd like another month.
export const sendLastCallEmail = ({ to, name, month, link }) => sendClientEmail({
  to,
  link,
  subject: `Would you like to continue for ${month.name}? Last call is ${month.lastCall}`,
  action: `Continue for ${month.name}`,
  lines: [
    hello(name),
    `A friendly reminder: ${month.name} is coming up! Would you like to continue with another month of content? The last call for ${month.label} is ${month.lastCall}.`,
    `To continue, use the button below to log in to your account. You can keep your plan or choose a different one, then pay with Venmo.`,
    `There are no subscriptions and no contracts. It's month to month, so you only continue if you want to.`,
  ],
});

export const sendDiscoveryEmail = ({ to, name, link }) => sendClientEmail({
  to,
  link,
  subject: "Let's define your brand",
  action: "Start Brand Discovery",
  lines: [
    hello(name),
    "We'd love to learn more about your brand. This short questionnaire covers your style, colors, fonts and audience, so every graphic, caption and post looks and sounds like you.",
    "It takes about 10 minutes, and your progress saves as you go on the same device. When you're done, we'll put together brand directions made for you.",
    "This link is just for you, so please don't share it.",
  ],
});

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
