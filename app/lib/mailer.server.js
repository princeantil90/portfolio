/**
 * Lead emails sent by the site itself, for when WordPress (which normally sends them) is not
 * connected. Any SMTP service works: Hostinger Mail, Brevo, Resend, Postmark, Amazon SES.
 * Node hosting only: the SMTP library is loaded on first use, so other runtimes never import it.
 */

const TIMEOUTS = { connectionTimeout: 5_000, greetingTimeout: 5_000, socketTimeout: 10_000 };

/** SMTP settings from the environment, or null when email is not set up. */
export function mailConfig(env = {}) {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) return null;
  const port = Number(env.SMTP_PORT) || 465;
  return {
    host: env.SMTP_HOST,
    port,
    secure: port === 465, // 465 = TLS from the start; 587 = STARTTLS (required below)
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    from: env.MAIL_FROM || env.SMTP_USER,
    notifyTo: env.LEAD_NOTIFY_EMAIL || '',
    autoreply: env.LEAD_AUTOREPLY === '1',
  };
}

export async function createTransport(config) {
  const { default: nodemailer } = await import('nodemailer');
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    requireTLS: !config.secure,
    auth: config.auth,
    ...TIMEOUTS,
  });
}

const escapeHtml = value =>
  String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const oneLine = value => String(value ?? '').replace(/[\r\n]+/g, ' ').trim();

const LABELS = [
  ['name', 'Name'],
  ['email', 'Email'],
  ['company', 'Company'],
  ['website', 'Website'],
  ['platform', 'Platform'],
  ['budget', 'Budget'],
  ['timeline', 'Timeline'],
  ['projectTypes', 'Project types'],
  ['source', 'Sent from'],
  ['quiz', 'AI readiness result'],
  ['country', 'Country'],
];

export const ATTRIBUTION_KEYS = ['source', 'medium', 'campaign', 'term', 'content'];

function rows(lead) {
  const out = [];
  for (const [key, label] of LABELS) {
    const value = Array.isArray(lead[key]) ? lead[key].join(', ') : oneLine(lead[key]);
    if (value) out.push([label, value]);
  }
  for (const [key, value] of Object.entries(lead.utm || {})) {
    // The browser saves bare keys (source, medium…); older leads may use utm_ prefixes.
    const name = key.replace(/^utm_/, '');
    if (ATTRIBUTION_KEYS.includes(name) && value) out.push([`utm_${name}`, oneLine(String(value)).slice(0, 120)]);
  }
  return out;
}

/** Shared shell: table layout (still the reliable option in Outlook), hidden from screen readers. */
function layout({ title, preheader, body, footer }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;">
<div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:8px;">
<tr><td style="padding:32px 28px;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.6;color:#18181b;">
${body}
</td></tr>
</table>
<p style="max-width:600px;margin:16px auto 0;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.5;color:#52525b;">${footer}</p>
</td></tr>
</table>
</body>
</html>`;
}

/** The owner's copy of an enquiry. Reply-To is the visitor, so pressing Reply answers them. */
export function leadNotification({ lead, site, to, from }) {
  const name = oneLine(lead.name) || lead.email;
  const details = rows(lead);
  const message = String(lead.message || '');
  const text = [
    `New project enquiry from ${name}`,
    '',
    ...details.map(([label, value]) => `${label}: ${value}`),
    '',
    'Message:',
    message,
    '',
    'Reply to this email to answer them directly.',
  ].join('\n');
  const table = details
    .map(
      ([label, value]) =>
        `<tr><th scope="row" align="left" style="padding:6px 12px 6px 0;vertical-align:top;font-weight:600;white-space:nowrap;">${escapeHtml(label)}</th><td style="padding:6px 0;">${escapeHtml(value)}</td></tr>`
    )
    .join('\n');
  const html = layout({
    title: `New project enquiry: ${name}`,
    preheader: message.slice(0, 120),
    body: `<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;">New project enquiry from ${escapeHtml(name)}</h1>
<table style="border-collapse:collapse;margin:0 0 20px;font-size:15px;">
<caption style="text-align:left;font-weight:600;padding-bottom:8px;">Their answers</caption>
${table}
</table>
<h2 style="margin:0 0 8px;font-size:17px;">Message</h2>
<p style="margin:0;white-space:pre-wrap;">${escapeHtml(message)}</p>`,
    footer: `Sent by the contact form on ${escapeHtml(site?.seo?.siteUrl || 'your website')}. Reply to this email to answer ${escapeHtml(name)} directly.`,
  });
  return {
    from,
    to,
    replyTo: { name: oneLine(lead.name), address: lead.email },
    subject: `New project enquiry: ${name}`.slice(0, 150),
    text,
    html,
  };
}

/**
 * The visitor's confirmation. It never repeats what they typed: anyone can enter a stranger's
 * address, and the form must not become a way to send that stranger a message.
 */
export function leadAutoreply({ lead, site, from }) {
  const owner = site?.identity?.name || '';
  const title = site?.leads?.successTitle || 'Thanks for getting in touch';
  const body = site?.leads?.successBody || 'Thanks for your message. I will reply shortly.';
  const siteUrl = site?.seo?.siteUrl || '';
  const notice = `This is a one-off reply because this address was used on the contact form${siteUrl ? ` at ${siteUrl}` : ''}. You are not on a mailing list. If you did not send a message, you can ignore this email.`;
  // A fixed greeting: the typed name could carry a link or a message to a stranger.
  const text = [`Hi there,`, '', body, '', owner ? `— ${owner}` : '', '', notice].join('\n');
  const html = layout({
    title,
    preheader: body.slice(0, 120),
    body: `<p style="margin:0 0 16px;">Hi there,</p>
<p style="margin:0 0 16px;">${escapeHtml(body)}</p>
${owner ? `<p style="margin:0;">— ${escapeHtml(owner)}</p>` : ''}`,
    footer: escapeHtml(notice),
  });
  return { from, to: lead.email, subject: title, text, html };
}
