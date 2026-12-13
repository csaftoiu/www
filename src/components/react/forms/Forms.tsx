import FormShell from './FormShell';
import { track } from '../../../lib/forms';

interface Common {
  endpoint?: string;
  turnstileSiteKey?: string;
  source?: string;
}

export function SignupForm({
  compact = false,
  tone = 'light',
  forumUrl,
  ...p
}: Common & { compact?: boolean; tone?: 'light' | 'dark'; /** Set once the forum is open, to suggest joining it next. */ forumUrl?: string }) {
  const next = forumUrl && (
    <div className="form-done__next">
      <p>Join the conversation on our community forum.</p>
      <a className={`btn ${tone === 'dark' ? 'btn--light' : ''}`} href={forumUrl} onClick={() => track('forum_join', { source: p.source ?? 'signup' })}>
        Visit the forum <span aria-hidden="true">→</span>
      </a>
    </div>
  );
  return (
    <FormShell kind="signup" submitLabel="Get policy updates" tone={tone} className={compact ? 'osai-form--compact' : ''} next={next} {...p}>
      <div className="osai-form__row">
        <div className="field">
          <label htmlFor={`su-email-${p.source}`}>Email address</label>
          <input id={`su-email-${p.source}`} type="email" name="email" autoComplete="email" required placeholder="you@example.com" />
        </div>
        <div className="field field--zip">
          <label htmlFor={`su-zip-${p.source}`}>
            ZIP code <span className="opt">(optional)</span>
          </label>
          <input
            id={`su-zip-${p.source}`}
            type="text"
            name="zip"
            inputMode="numeric"
            pattern="[0-9]{5}"
            maxLength={5}
            autoComplete="postal-code"
            placeholder="12345"
          />
        </div>
      </div>
      {!compact && (
        <div className="field">
          <span className="field-label">I am a…</span>
          <div className="chips">
            {['Concerned citizen', 'Small business owner', 'Developer', 'Researcher or educator', 'Policy professional', 'Journalist'].map((r) => (
              <label key={r} className="chip">
                <input type="checkbox" name="roles" value={r} />
                <span>{r}</span>
              </label>
            ))}
          </div>
        </div>
      )}
      <label className="checkbox">
        <input type="checkbox" name="consent" value="yes" required />
        <span>Email me OSAI Defense policy updates. Unsubscribe anytime. We never sell your information.</span>
      </label>
    </FormShell>
  );
}

export function CoalitionForm(p: Common) {
  return (
    <FormShell kind="coalition" submitLabel="Send partnership inquiry" {...p}>
      <div className="osai-form__grid">
        <div className="field">
          <label htmlFor="co-org">Organization name</label>
          <input id="co-org" name="organization" type="text" required autoComplete="organization" />
        </div>
        <div className="field">
          <label htmlFor="co-type">Organization type</label>
          <select id="co-type" name="orgType" required defaultValue="">
            <option value="" disabled>
              Choose one
            </option>
            <option>Small or local business</option>
            <option>AI or software startup</option>
            <option>Established technology company</option>
            <option>Open-source project or foundation</option>
            <option>University or research lab</option>
            <option>Trade or professional association</option>
            <option>Nonprofit or public-interest group</option>
            <option>Other</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="co-name">Your name</label>
          <input id="co-name" name="name" type="text" required autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="co-title">Your role</label>
          <input id="co-title" name="role" type="text" autoComplete="organization-title" />
        </div>
        <div className="field">
          <label htmlFor="co-email">Work email</label>
          <input id="co-email" name="email" type="email" required autoComplete="email" />
        </div>
        <div className="field">
          <label htmlFor="co-site">Website</label>
          <input id="co-site" name="website" type="url" placeholder="https://" autoComplete="url" />
        </div>
      </div>
      <div className="field">
        <label htmlFor="co-msg">How would you like to work together?</label>
        <textarea id="co-msg" name="message" rows={5} />
      </div>
      <label className="checkbox">
        <input type="checkbox" name="consent" value="yes" required />
        <span>OSAI Defense may contact me about coalition membership. We will not list your organization publicly without written permission.</span>
      </label>
    </FormShell>
  );
}

export function StoryForm(p: Common) {
  return (
    <FormShell kind="story" submitLabel="Share my story" {...p}>
      <div className="osai-form__grid">
        <div className="field">
          <label htmlFor="st-name">Your name</label>
          <input id="st-name" name="name" type="text" required autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="st-email">Email</label>
          <input id="st-email" name="email" type="email" required autoComplete="email" />
        </div>
        <div className="field">
          <label htmlFor="st-work">What do you do?</label>
          <input id="st-work" name="occupation" type="text" placeholder="e.g. I run a two-truck HVAC business" />
        </div>
        <div className="field">
          <label htmlFor="st-state">State</label>
          <input id="st-state" name="state" type="text" autoComplete="address-level1" />
        </div>
      </div>
      <div className="field">
        <label htmlFor="st-story">How does access to AI tools affect your work or life?</label>
        <textarea id="st-story" name="story" rows={7} required />
      </div>
      <label className="checkbox">
        <input type="checkbox" name="consent" value="yes" required />
        <span>
          OSAI Defense may contact me about my story. Nothing is published without my explicit approval of the final text, and I can ask to stay
          anonymous.
        </span>
      </label>
    </FormShell>
  );
}

export function ContactForm(p: Common) {
  return (
    <FormShell kind="contact" submitLabel="Send message" {...p}>
      <div className="osai-form__grid">
        <div className="field">
          <label htmlFor="ct-name">Name</label>
          <input id="ct-name" name="name" type="text" required autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="ct-email">Email</label>
          <input id="ct-email" name="email" type="email" required autoComplete="email" />
        </div>
      </div>
      <div className="field">
        <label htmlFor="ct-topic">Topic</label>
        <select id="ct-topic" name="topic" required defaultValue="">
          <option value="" disabled>
            Choose one
          </option>
          <option>Press and media</option>
          <option>Policymaker or staff inquiry</option>
          <option>Coalition or partnership</option>
          <option>Correction request</option>
          <option>General question</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="ct-msg">Message</label>
        <textarea id="ct-msg" name="message" rows={6} required />
      </div>
    </FormShell>
  );
}
