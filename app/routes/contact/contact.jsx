import { serializeJsonLd } from '~/lib/seo';
import { useEffect, useId, useRef, useState } from 'react';
import { Form, useActionData, useLoaderData, useNavigation, useRouteLoaderData } from 'react-router';
import { getAttribution, track } from '~/components/analytics';
import { Button } from '~/components/button';
import { Heading } from '~/components/heading';
import { Icon } from '~/components/icon';
import { Section } from '~/components/section';
import { Text } from '~/components/text';
import { LIMITS, MIN_MESSAGE, validateLead } from '~/lib/lead-validation';
import { Turnstile } from './turnstile';
import styles from './contact.module.css';

function Field({ label, error, hint, children, id, optional }) {
  return (
    <div className={styles.field} data-error={Boolean(error)}>
      <label className={styles.label} htmlFor={id}>
        {label}
        {optional && <span className={styles.optional}>Optional</span>}
      </label>
      {children}
      {hint && !error && <p className={styles.hint}>{hint}</p>}
      {error && (
        <p className={styles.error} id={`${id}-error`} role="alert">
          <Icon icon="error" size={16} /> {error}
        </p>
      )}
    </div>
  );
}

function ChoiceGroup({ legend, name, options, type = 'radio', defaultValue = [], error }) {
  const id = useId();
  return (
    <fieldset className={styles.fieldset} data-error={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined}>
      <legend className={styles.label}>{legend}</legend>
      <div className={styles.choices}>
        {options.map(option => (
          <label key={option} className={styles.choice}>
            <input
              type={type}
              name={name}
              value={option}
              defaultChecked={defaultValue.includes(option)}
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
      {error && (
        <p className={styles.error} id={`${id}-error`} role="alert">
          <Icon icon="error" size={16} /> {error}
        </p>
      )}
    </fieldset>
  );
}

export function Contact() {
  const { leads, identity, token, prefill, jsonLd } = useLoaderData();
  const root = useRouteLoaderData('root');
  const actionData = useActionData();
  const navigation = useNavigation();
  const formRef = useRef();
  const started = useRef(false);
  const [clientErrors, setClientErrors] = useState({});
  const [utm, setUtm] = useState('{}');
  const [source, setSource] = useState('');
  const sending = navigation.state === 'submitting' && navigation.formAction?.startsWith('/contact');
  const errors = { ...(actionData?.errors ?? {}), ...clientErrors };
  const success = actionData?.ok === true;
  const id = useId();

  const preselectedType = leads.projectTypes.find(type =>
    prefill.type ? type.toLowerCase().includes(prefill.type.toLowerCase().split(' ')[0]) : false
  );

  useEffect(() => {
    setUtm(JSON.stringify(getAttribution()));
    setSource(document.referrer ? new URL(document.referrer).pathname : '');
  }, []);

  useEffect(() => {
    if (success) {
      track('generate_lead', { form: 'contact' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [success]);

  useEffect(() => {
    if (actionData?.errors) {
      const first = formRef.current?.querySelector('[data-error="true"] input, [data-error="true"] textarea, [data-error="true"] select');
      first?.focus();
    }
  }, [actionData]);

  const handleSubmit = event => {
    const formData = new FormData(event.currentTarget);
    const { errors: found } = validateLead(
      {
        name: formData.get('name'),
        email: formData.get('email'),
        website: formData.get('website'),
        message: formData.get('message'),
        consent: formData.get('consent'),
      },
      {}
    );
    setClientErrors(found);
    if (Object.keys(found).length) {
      event.preventDefault();
      const firstKey = Object.keys(found)[0];
      formRef.current?.querySelector(`[name="${firstKey}"]`)?.focus();
    }
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
      <Section className={styles.contact}>
        <div className={styles.aside}>
          <p className={styles.eyebrow}>Start a project</p>
          <Heading level={1} as="h1" className={styles.title}>
            {leads.title}
          </Heading>
          <Text as="p" size="l" className={styles.intro}>
            {leads.intro}
          </Text>

          <ul className={styles.promises}>
            {leads.responseTime && (
              <li>
                <Icon icon="clock" /> {leads.responseTime}
              </li>
            )}
            <li>
              <Icon icon="shield" /> Your details stay private and are never shared
            </li>
            <li>
              <Icon icon="award" /> Certified on Adobe Commerce & BigCommerce
            </li>
          </ul>

          <div className={styles.channels}>
            {leads.bookingUrl && (
              <a className={styles.channel} href={leads.bookingUrl} target="_blank" rel="noopener noreferrer" data-track="booking_click">
                <Icon icon="calendar" />
                <span>
                  <strong>Book a call</strong>
                  <small>Pick a time that suits you</small>
                </span>
              </a>
            )}
            {identity.whatsapp && (
              <a
                className={styles.channel}
                href={`https://wa.me/${identity.whatsapp}?text=${encodeURIComponent('Hi Prince, I would like to discuss a project.')}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon icon="whatsapp" />
                <span>
                  <strong>WhatsApp</strong>
                  <small>Fastest for quick questions</small>
                </span>
              </a>
            )}
            {identity.email && (
              <a className={styles.channel} href={`mailto:${identity.email}`}>
                <Icon icon="mail" />
                <span>
                  <strong>Email</strong>
                  <small>{identity.email}</small>
                </span>
              </a>
            )}
          </div>
        </div>

        <div className={styles.card}>
          {success ? (
            <div className={styles.success} role="status" aria-live="polite">
              <span className={styles.successIcon}>
                <Icon icon="check" size={32} />
              </span>
              <Heading level={3} as="h2">
                {leads.successTitle}
              </Heading>
              <Text as="p" size="l" className={styles.intro}>
                {leads.successBody}
              </Text>
              <div className={styles.successActions}>
                {leads.bookingUrl && (
                  <Button href={leads.bookingUrl} icon="calendar" data-track="booking_click_after_lead">
                    Book a call now
                  </Button>
                )}
                <Button ghost href="/#work">
                  Browse case studies
                </Button>
              </div>
            </div>
          ) : (
            <Form
              method="post"
              className={styles.form}
              ref={formRef}
              onSubmit={handleSubmit}
              onInput={() => {
                if (started.current) return;
                started.current = true;
                track('form_start', { form: 'contact' });
              }}
              noValidate
            >
              {/* Honeypot: hidden from people and assistive tech, irresistible to bots. */}
              <div className={styles.trap} aria-hidden="true">
                <label htmlFor={`${id}-fax`}>Fax</label>
                <input id={`${id}-fax`} type="text" name="fax" tabIndex={-1} autoComplete="off" />
              </div>
              <input type="hidden" name="t" value={token} />
              <input type="hidden" name="utm" value={utm} />
              <input type="hidden" name="source" value={source} />
              <input type="hidden" name="quiz" value={prefill.quiz} />

              <div className={styles.row}>
                <Field label="Your name" id={`${id}-name`} error={errors.name}>
                  <input
                    className={styles.input}
                    id={`${id}-name`}
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    maxLength={LIMITS.name}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? `${id}-name-error` : undefined}
                  />
                </Field>
                <Field label="Work email" id={`${id}-email`} error={errors.email}>
                  <input
                    className={styles.input}
                    id={`${id}-email`}
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    required
                    maxLength={LIMITS.email}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? `${id}-email-error` : undefined}
                  />
                </Field>
              </div>

              <div className={styles.row}>
                <Field label="Company" id={`${id}-company`} optional>
                  <input
                    className={styles.input}
                    id={`${id}-company`}
                    name="company"
                    type="text"
                    autoComplete="organization"
                    maxLength={LIMITS.company}
                  />
                </Field>
                <Field label="Store URL" id={`${id}-website`} error={errors.website} optional>
                  <input
                    className={styles.input}
                    id={`${id}-website`}
                    name="website"
                    // type="text", not "url": visitors type "yourstore.com" without https://.
                    type="text"
                    inputMode="url"
                    autoComplete="url"
                    placeholder="yourstore.com"
                    maxLength={LIMITS.website}
                    aria-invalid={Boolean(errors.website)}
                    aria-describedby={errors.website ? `${id}-website-error` : undefined}
                  />
                </Field>
              </div>

              {leads.projectTypes.length > 0 && (
                <ChoiceGroup
                  legend="What do you need?"
                  name="projectTypes"
                  type="checkbox"
                  options={leads.projectTypes}
                  defaultValue={preselectedType ? [preselectedType] : []}
                />
              )}

              <div className={styles.row}>
                {leads.platforms.length > 0 && (
                  <Field label="Platform" id={`${id}-platform`} optional>
                    <select className={styles.input} id={`${id}-platform`} name="platform" defaultValue="">
                      <option value="">Select a platform</option>
                      {leads.platforms.map(p => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </Field>
                )}
                {leads.timelines.length > 0 && (
                  <Field label="Timeline" id={`${id}-timeline`} optional>
                    <select className={styles.input} id={`${id}-timeline`} name="timeline" defaultValue="">
                      <option value="">Select a timeline</option>
                      {leads.timelines.map(t => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </Field>
                )}
              </div>

              {leads.budgets.length > 0 && <ChoiceGroup legend="Budget" name="budget" options={leads.budgets} />}

              <Field
                label="Tell me about your project"
                id={`${id}-message`}
                error={errors.message}
                hint={`Goals, current pain points, links. At least ${MIN_MESSAGE} characters.`}
              >
                <textarea
                  className={styles.input}
                  id={`${id}-message`}
                  name="message"
                  rows={6}
                  required
                  maxLength={LIMITS.message}
                  defaultValue={prefill.quiz ? `My AI readiness result: ${prefill.quiz}\n\n` : ''}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? `${id}-message-error` : undefined}
                />
              </Field>

              <div className={styles.consent} data-error={Boolean(errors.consent)}>
                <label className={styles.checkbox}>
                  <input type="checkbox" name="consent" value="on" required aria-invalid={Boolean(errors.consent)} />
                  <span>
                    I agree to be contacted about my enquiry. See the{' '}
                    <a href="/privacy" target="_blank" rel="noopener">
                      privacy policy
                    </a>
                    .
                  </span>
                </label>
                {errors.consent && (
                  <p className={styles.error} role="alert">
                    <Icon icon="error" size={16} /> {errors.consent}
                  </p>
                )}
              </div>

              <Turnstile siteKey={root?.turnstileSiteKey} />

              {actionData?.formError && (
                <p className={styles.formError} role="alert">
                  <Icon icon="error" /> {actionData.formError}
                </p>
              )}

              <Button
                className={styles.submit}
                type="submit"
                disabled={sending}
                loading={sending}
                loadingText="Sending…"
                iconEnd="send"
              >
                Send project details
              </Button>
            </Form>
          )}
        </div>
      </Section>
    </>
  );
}
