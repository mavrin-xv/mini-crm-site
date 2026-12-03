// Everything a business changes lives here. The crm-customize skill edits this file.
// Keys are stored in the database; labels are only shown to people.

export const BUSINESS = {
  name: 'Northwind Cleaning',
  currency: 'USD',
  timezone: 'America/Chicago',   // used for "today" in the daily digest
};

// What a customer can ask for. Key -> label. The form <select> must use the same keys.
export const SERVICES = {
  regular: 'Regular cleaning',
  deep: 'Deep cleaning',
  move_out: 'Move-out cleaning',
  office: 'Office cleaning',
};

// Pipeline. Order matters: it is the column order on the board.
// The CHECK constraint in migrations/0001_init.sql must list the same keys.
export const STATUSES = {
  new: 'New',
  contacted: 'Contacted',
  quoted: 'Quoted',
  booked: 'Booked',
  done: 'Done',
  lost: 'Lost',
  spam: 'Spam',
};

// Statuses that count as "the lead is still open" for the digest and stale checks.
export const OPEN_STATUSES = ['new', 'contacted', 'quoted', 'booked'];

// Statuses that mean money came in (used by the weekly report).
export const WON_STATUSES = ['booked', 'done'];

// Hours (in BUSINESS.timezone) when late-lead alerts may fire. Nobody wants a 3 a.m. ping.
export const WORK_HOURS = { from: 8, to: 20 };

// Hour (in BUSINESS.timezone) for the daily digest: open leads, follow-ups due today.
export const DIGEST_HOUR = 8;

// Speed-to-lead: a 'new' lead older than this many minutes is flagged as late.
export const FIRST_CONTACT_SLA_MIN = 15;

// Public form rules (mirrored server-side, the browser checks are only a convenience).
export const FORM = {
  maxName: 100,
  maxMessage: 1000,
  maxArea: 120,
  minPhoneDigits: 7,
  maxPhoneDigits: 15,
  requireEmail: false,
  rateLimitPerIpPer10Min: 5,
  dedupWindowMin: 30,   // same phone + same service inside this window = same lead
};

// ---- Process and wording slots -------------------------------------------------
// Everything below is a shipped example for a local service business. Replace it with
// your own: docs/build-your-own-canon.md has a recipe for each block.

// Suggested days until the next touch after a lead moves into a status. The board shows the
// date as a hint in the follow-up field; it never sets it for the operator. Keys from STATUSES.
export const FOLLOW_UP_DAYS = { contacted: 1, quoted: 2, };

// Lost-reason vocabulary. The board offers these as suggestions; free text is still accepted,
// and the weekly report counts whatever was typed.
export const LOST_REASONS = [
  'price', 'no reply', 'date not available', 'went with someone else',
  'out of area', 'not a service we do', 'changed mind',
];

// Wording of the new-lead alert (Telegram / webhook text). Values are escaped before sending.
export const ALERT = {
  title: 'New lead', name: 'Name', phone: 'Phone', service: 'Service', date: 'Date',
  area: 'Area', email: 'Email', message: 'Message', source: 'Source', open: 'Open the board',
};

// Thresholds of the weekly report. Read by skills/crm-operate/scripts/report.py when it is
// run with --config app/src/config.js (it also reads OPEN_STATUSES, WON_STATUSES and
// FIRST_CONTACT_SLA_MIN from this file).
export const REPORT = {
  weeks: 8,            // rows in the weekly table
  staleDays: 3,        // open lead with no next step and no touch for this many days = stale
  staleStatuses: ['contacted', 'quoted'],
  smallSample: 20,     // below this many leads in a speed group, the win-rate gap is called a hint
  minForP90: 10,       // contacted leads needed before the 90th percentile is shown
  listLimit: 10,       // rows printed per "Do today" list
};
