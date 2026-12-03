// Growth figures for the administration panels.
//
// This exists because the super admin overview was showing "↑ +12%", "↑ +18%", "↑ +27%" and
// "↑ +8%" next to its headline numbers, and all four were written into the source. They were
// not measurements of anything. An administrator deciding whether to buy more licences, or
// whether a college is taking up the platform, was reading fiction presented as a trend.
//
// So the rule here is narrow and absolute: a percentage is only ever returned when it was
// divided out of two real counts. Everything else says what it actually knows — "4 new",
// "none yet", "no earlier period to compare with". A panel that admits it cannot tell you
// something is more useful than one that guesses, because the admission is actionable and
// the guess is not.

export const DEFAULT_WINDOW_DAYS = 30;

const asTime = value => {
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.getTime() : null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const at = Date.parse(value);
  return Number.isFinite(at) ? at : null;
};

/**
 * How many of these appeared in the last `days`, against the `days` before that.
 *
 * `items` is anything with a date on it; `dateField` says which. Items with no readable date
 * are counted separately and reported, rather than silently dropped — a thousand records
 * with no createdAt is itself the finding.
 *
 * `dateField` may be a list, tried in order. This is for the case where the field that should
 * carry the date is missing on older records but something that stands in for it is not: the
 * fifteen seeded assessments carry no createdAt, so the only honest thing the card could say
 * was "No dates recorded", and it would have gone on saying that for as long as those records
 * existed. An assessment's start date is not when it was created, but it is a real date on a
 * real record, and the result names which field each count came from so the screen can say
 * so rather than passing it off as the one that was asked for.
 */
export function changeOver(items = [], { now = Date.now(), days = DEFAULT_WINDOW_DAYS, dateField = 'createdAt' } = {}) {
  const at = asTime(now) ?? Date.now();
  const window = days * 86400_000;
  const currentFrom = at - window;
  const previousFrom = at - 2 * window;

  const fields = (Array.isArray(dateField) ? dateField : [dateField]).filter(Boolean);
  const primary = fields[0] ?? 'createdAt';
  const usedBy = new Map();     // field -> how many records it dated

  let current = 0, previous = 0, undated = 0, older = 0;
  for (const item of items) {
    let when = null, usedField = null;
    for (const field of fields) {
      when = asTime(item?.[field]);
      if (when !== null) { usedField = field; break; }
    }
    if (when === null) { undated++; continue; }
    usedBy.set(usedField, (usedBy.get(usedField) || 0) + 1);
    if (when > at) continue;                    // dated in the future: not a measurement
    if (when >= currentFrom) current++;
    else if (when >= previousFrom) previous++;
    else older++;
  }

  const fallbacks = [...usedBy.keys()].filter(f => f !== primary);
  const datedBy = Object.fromEntries(usedBy);
  const caveat = fallbacks.length
    ? ` ${fallbacks.map(f => `${usedBy.get(f)} of these are dated by ${f}, not ${primary}`).join('; ')}.`
    : '';

  const base = {
    current, previous, undated, older,
    days,
    total: items.length,
    dateField: primary,
    datedBy,
    usedFallback: fallbacks.length > 0,
    windowFrom: new Date(currentFrom).toISOString(),
    // A percentage only when there is something to divide by.
    pct: previous > 0 ? Math.round(((current - previous) / previous) * 100) : null
  };

  if (!items.length) {
    return { ...base, direction: 'none', comparable: false, text: 'Nothing yet', explain: 'There are none of these at all.' };
  }
  if (undated === items.length) {
    return {
      ...base, direction: 'unknown', comparable: false, text: 'No dates recorded',
      explain: `None of these ${items.length} records carry a ${fields.join(' or a ')}, so no change can be worked out.`
    };
  }
  if (previous === 0 && current === 0) {
    return {
      ...base, direction: 'flat', comparable: false,
      text: 'No change',
      explain: `Nothing new in the last ${days} days, or the ${days} before that.${caveat}`
    };
  }
  if (previous === 0) {
    // A rise from nothing has no percentage. Saying "+100%" or "∞" would be made up.
    return {
      ...base, direction: 'up', comparable: false,
      text: `${current} new`,
      explain: `${current} in the last ${days} days, and none in the ${days} before, so there is no percentage to give.${caveat}`
    };
  }

  const pct = base.pct;
  return {
    ...base,
    direction: pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat',
    comparable: true,
    text: `${pct > 0 ? '+' : ''}${pct}%`,
    explain: `${current} in the last ${days} days against ${previous} in the ${days} before.${caveat}`
  };
}

/**
 * The same thing for several lists at once, which is what a dashboard actually asks for.
 *
 * `spec` maps a name to either an array or `{ items, dateField }`.
 */
export function trendsFor(spec = {}, options = {}) {
  const out = {};
  for (const [name, value] of Object.entries(spec)) {
    const items = Array.isArray(value) ? value : (value?.items || []);
    const dateField = Array.isArray(value) ? options.dateField : (value?.dateField || options.dateField);
    out[name] = changeOver(items, { ...options, ...(dateField ? { dateField } : {}) });
  }
  return out;
}

/**
 * Whether a trend is safe to put next to a headline number as an arrow and a percentage.
 *
 * Kept as its own function so a screen cannot accidentally render "↑ No change".
 */
export function showsAsPercentage(trend) {
  return !!trend && trend.comparable === true && typeof trend.pct === 'number';
}
