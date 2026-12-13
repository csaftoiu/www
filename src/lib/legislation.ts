import { site } from '../site.config';

export type Status =
  | 'introduced'
  | 'in-committee'
  | 'passed-one-chamber'
  | 'passed-legislature'
  | 'enacted'
  | 'vetoed'
  | 'failed'
  | 'signed-order';

export const STATUS_LABEL: Record<Status, string> = {
  introduced: 'Introduced',
  'in-committee': 'In committee',
  'passed-one-chamber': 'Passed one chamber',
  'passed-legislature': 'Passed legislature',
  enacted: 'Enacted into law',
  vetoed: 'Vetoed',
  failed: 'Did not pass',
  'signed-order': 'Executive order in effect',
};

export type StatusGroup = 'active' | 'passed' | 'defeated';

export function statusGroup(s: Status): StatusGroup {
  if (s === 'enacted' || s === 'signed-order') return 'passed';
  if (s === 'vetoed' || s === 'failed') return 'defeated';
  return 'active';
}

/** Proposed vs. law: the tracker must never blur these. */
export function legalForce(s: Status): 'law' | 'proposed' | 'not-law' {
  if (s === 'enacted' || s === 'signed-order') return 'law';
  if (s === 'vetoed' || s === 'failed') return 'not-law';
  return 'proposed';
}

export const STATUS_STEPS: Status[] = ['introduced', 'in-committee', 'passed-one-chamber', 'passed-legislature', 'enacted'];

export const TOPIC_LABEL: Record<string, string> = {
  'open-weights': 'Open-weight models',
  'open-source': 'Open-source software',
  licensing: 'Licensing & registration',
  'frontier-safety': 'Frontier model safety',
  disclosure: 'Training & disclosure',
  liability: 'AI liability',
  compute: 'Compute & infrastructure',
  'state-regulation': 'State AI regulation',
  preemption: 'Federal preemption',
  procurement: 'Government procurement',
  competition: 'Competition',
};

export const STATES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut',
  DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois',
  IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
  MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana',
  NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York',
  NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
  RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah',
  VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
  AS: 'American Samoa', GU: 'Guam', MP: 'Northern Mariana Islands', PR: 'Puerto Rico', VI: 'U.S. Virgin Islands',
};

export function jurisdictionLabel(j: string) {
  return j === 'federal' ? 'Federal' : STATES[j.toUpperCase()] ?? j.toUpperCase();
}

export function formatDate(iso?: string | null) {
  if (!iso) return 'Not recorded';
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

/** Editorial content is public once approved; in pre-launch mode drafts show too. */
export function isPublishable(review?: { status: 'draft' | 'approved' } | null) {
  if (!review) return false;
  return review.status === 'approved' || site.prelaunch;
}

export const POSITION_LABEL: Record<string, string> = {
  support: 'Support',
  oppose: 'Oppose',
  'support-with-changes': 'Support with changes',
  'oppose-unless-amended': 'Oppose unless amended',
  monitoring: 'Monitoring',
};

/** Flattened, serializable shape passed to the React tracker. */
export interface TrackerItem {
  id: string;
  jurisdiction: string;
  jurisdictionLabel: string;
  type: string;
  /** Federal only: chamber of origin, or Executive for executive actions. */
  chamber: 'House' | 'Senate' | 'Executive' | null;
  number: string;
  session: string;
  title: string;
  sponsors: string;
  introducedDate: string | null;
  status: Status;
  statusLabel: string;
  group: StatusGroup;
  force: 'law' | 'proposed' | 'not-law';
  latestAction: { date: string; text: string } | null;
  topics: string[];
  summary: string;
  verifiedAt: string;
  position: string | null;
}
