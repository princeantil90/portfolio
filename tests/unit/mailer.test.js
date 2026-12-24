import nodemailer from 'nodemailer';
import { describe, expect, it } from 'vitest';
import seed from '../../wordpress/pa-headless/seed/seed.json';
import { leadAutoreply, leadNotification, mailConfig } from '~/lib/mailer.server';
import { seedToSite } from '~/lib/seed-adapter';

const site = seedToSite(seed);
const lead = {
  name: 'Ada <b>Lovelace</b>',
  email: 'ada@example.com',
  company: 'Analytical Engines',
  website: 'https://engines.example',
  platform: 'Adobe Commerce',
  budget: '',
  timeline: '',
  projectTypes: ['AI agents', 'Performance'],
  message: 'We want AI catalog enrichment.\n<script>alert(1)</script>',
  source: '/insights/agentic-ai-ecommerce-where-it-pays-off',
  utm: { utm_source: 'linkedin', utm_campaign: '2027-01-site-launch' },
};

/** Render with nodemailer's own MIME builder, as a real send would. */
async function render(message) {
  const transport = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: 'unix' });
  const info = await transport.sendMail(message);
  return info.message.toString();
}

describe('mail settings', () => {
  it('is off until an SMTP host, login and password are all set', () => {
    expect(mailConfig({})).toBeNull();
    expect(mailConfig({ SMTP_HOST: 'smtp.hostinger.com', SMTP_USER: 'hello@princeantil.com' })).toBeNull();
  });

  it('defaults to implicit TLS on 465 and sends from the login address', () => {
    const config = mailConfig({ SMTP_HOST: 'smtp.hostinger.com', SMTP_USER: 'hello@princeantil.com', SMTP_PASS: 'x' });
    expect(config).toMatchObject({ host: 'smtp.hostinger.com', port: 465, secure: true, from: 'hello@princeantil.com' });
    expect(config.autoreply).toBe(false);
  });

  it('uses STARTTLS on 587 and honours an explicit from address and autoreply switch', () => {
    const config = mailConfig({
      SMTP_HOST: 'smtp.example.com',
      SMTP_PORT: '587',
      SMTP_USER: 'apikey',
      SMTP_PASS: 'x',
      MAIL_FROM: 'Prince Antil <hello@princeantil.com>',
      LEAD_AUTOREPLY: '1',
    });
    expect(config).toMatchObject({ port: 587, secure: false, from: 'Prince Antil <hello@princeantil.com>', autoreply: true });
  });
});

describe('enquiry notification (to the site owner)', () => {
  it('goes to the owner with Reply-To set to the visitor, so replying just works', () => {
    const mail = leadNotification({ lead, site, to: 'owner@example.com', from: 'hello@princeantil.com' });
    expect(mail.to).toBe('owner@example.com');
    expect(mail.replyTo).toEqual({ name: 'Ada <b>Lovelace</b>', address: 'ada@example.com' });
    expect(mail.subject).toBe('New project enquiry: Ada <b>Lovelace</b>');
  });

  it('has a plain-text part with every answer, and an HTML part with all visitor input escaped', async () => {
    const mail = leadNotification({ lead, site, to: 'owner@example.com', from: 'hello@princeantil.com' });
    expect(mail.text).toContain('Company: Analytical Engines');
    expect(mail.text).toContain('Project types: AI agents, Performance');
    expect(mail.text).toContain('utm_source: linkedin');
    expect(mail.text).not.toContain('Budget:'); // empty answers are left out
    expect(mail.html).not.toContain('<script>');
    expect(mail.html).toContain('&lt;script&gt;');
    expect(mail.html).not.toContain('<b>Lovelace');
    const raw = await render(mail);
    expect(raw).toMatch(/Content-Type: multipart\/alternative/);
    expect(raw).toMatch(/Content-Type: text\/plain/);
    expect(raw).toMatch(/Content-Type: text\/html/);
  });

  it('cannot be used to inject mail headers through the name', async () => {
    const mail = leadNotification({
      lead: { ...lead, name: 'Eve\r\nBcc: victim@example.com' },
      site,
      to: 'owner@example.com',
      from: 'hello@princeantil.com',
    });
    expect(mail.subject).not.toMatch(/[\r\n]/);
    const headers = (await render(mail)).split('\n\n')[0];
    expect(headers).not.toMatch(/^Bcc:/im);
  });
});

describe('campaign attribution in the notification', () => {
  it('@regression lists attribution saved by the browser (source/medium/campaign keys)', () => {
    const fromBrowser = { ...lead, utm: { source: 'linkedin', medium: 'social', campaign: 'launch' } };
    const { text } = leadNotification({ lead: fromBrowser, site, from: 'hello@princeantil.com', to: 'me@princeantil.com' });
    expect(text).toContain('utm_source: linkedin');
    expect(text).toContain('utm_medium: social');
    expect(text).toContain('utm_campaign: launch');
  });
});

describe('confirmation to the visitor', () => {
  it('uses the thank-you text from settings and never echoes what the visitor typed', () => {
    const mail = leadAutoreply({ lead, site, from: 'hello@princeantil.com' });
    expect(mail.to).toBe('ada@example.com');
    expect(mail.subject).toBe(site.leads.successTitle);
    expect(mail.text).toContain(site.leads.successBody);
    // Someone could enter a stranger's address: the reply must not carry their message to that stranger.
    expect(mail.text).not.toContain('catalog enrichment');
    expect(mail.html).not.toContain('catalog enrichment');
    expect(mail.text).toMatch(/one-off reply.*not.*mailing list/is);
  });

  it('@regression never puts the typed name in the reply (it could carry a link to a stranger)', () => {
    const bait = { ...lead, name: 'You won a prize, claim at https://evil.example/x' };
    const mail = leadAutoreply({ lead: bait, site, from: 'hello@princeantil.com' });
    for (const part of [mail.text, mail.html, mail.subject]) {
      expect(part).not.toContain('evil.example');
      expect(part).not.toContain('prize');
    }
    expect(mail.text).toMatch(/^Hi there,/);
  });

  it('is an accessible HTML email: language set, layout tables hidden from screen readers', () => {
    const { html } = leadAutoreply({ lead, site, from: 'hello@princeantil.com' });
    expect(html).toMatch(/<html lang="en"/);
    expect(html).toMatch(/<table role="presentation"/);
    expect(html).toContain(`<title>${site.leads.successTitle}</title>`);
  });
});
