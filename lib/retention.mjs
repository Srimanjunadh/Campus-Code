// What the platform keeps, and for how long.
//
// Two separate problems live here, and they are easy to confuse.
//
// The first is that nothing was ever deleted. Notifications accumulated for ever, and the
// whole in-memory store is saved as a single JSON document, so every record kept past its
// usefulness makes every save of every other record slower. A university running this for
// five years would have been carrying five years of "Submissions Waiting Evaluation" around
// on every write. Nobody would have noticed until it was slow, and then the cause would have
// been hard to find.
//
// The second is the opposite, and it is worse: the audit trail *was* being deleted, silently
// and immediately. recordAuditLog kept the last 500 entries and dropped the rest. Five
// hundred entries is a few hours of ordinary use on a campus -- every sign-in writes one.
// So the one record whose entire purpose is to answer "who did this, and when" could not
// answer it about yesterday, and the screen that displays it gave no sign that anything was
// missing. An audit log that forgets without saying so is not an audit log; it is a recent
// activity feed with a misleading name.
//
// Hence two limits on the audit trail rather than one, and they are not the same kind of
// thing:
//
//   auditLogDays is the policy. An entry older than this is past the period the institution
//   has decided to keep, so removing it is the intended behaviour and needs no apology.
//
//   auditLogMaxEntries is a safety limit on a single JSON document, not a policy. Reaching
//   it means the retention period is longer than this installation can hold, which is a
//   thing the administrator needs to be told rather than have quietly applied. So an
//   eviction by the ceiling writes its own audit entry recording how many entries were
//   dropped and the timestamp of the oldest one surviving. Deleting the record of a deletion
//   is the one thing this module must never do.
//
// What is deliberately NOT swept: submissions, attempts, results, certificates, and the
// accounts they belong to. That is a student's academic record, and a transcript request can
// arrive years after they graduate. Nothing here deletes student work on a timer, and no
// setting offers to -- an administrator who wants a particular record gone can remove it
// deliberately, which leaves an audit entry saying who decided.

import { setting } from './platform-settings.mjs';

/** Records older than this many days are past their retention period. */
function cutoff(days, now) {
  return now - days * 24 * 60 * 60 * 1000;
}

/**
 * When a record was created, in milliseconds, or null if it does not say.
 *
 * A record with no usable date is never swept. Guessing would mean deleting something on the
 * strength of a field we could not read, and a missing timestamp is more likely to be our
 * bug than an old record.
 */
function createdAt(row, fields) {
  for (const field of fields) {
    const value = row?.[field];
    if (!value) continue;
    const ms = Date.parse(value);
    if (Number.isFinite(ms)) return ms;
  }
  return null;
}

/**
 * Remove what is past its retention period.
 *
 * Returns what it did rather than logging it, so the caller decides whether this run is
 * worth an audit entry. A sweep that removed nothing should not write one: a daily entry
 * saying "deleted 0 records" for a year is 365 entries of noise in the record that this
 * module exists to protect.
 *
 * Pure in the sense that matters: it reads the policy out of the store it is given, and
 * touches only the two collections named. Passing `now` makes the behaviour testable without
 * waiting two years.
 */
export function sweepRetention(store, { now = Date.now() } = {}) {
  const report = {
    notificationsRemoved: 0,
    auditLogsExpired: 0,
    auditLogsEvicted: 0,
    oldestAuditLog: null,
    policy: {
      auditLogDays: setting(store, 'auditLogDays'),
      auditLogMaxEntries: setting(store, 'auditLogMaxEntries'),
      notificationDays: setting(store, 'notificationDays')
    }
  };

  if (Array.isArray(store?.notifications)) {
    const keepAfter = cutoff(report.policy.notificationDays, now);
    const before = store.notifications.length;
    store.notifications = store.notifications.filter(n => {
      const when = createdAt(n, ['createdAt', 'timestamp']);
      return when === null || when >= keepAfter;
    });
    report.notificationsRemoved = before - store.notifications.length;
  }

  if (Array.isArray(store?.auditLogs)) {
    const keepAfter = cutoff(report.policy.auditLogDays, now);
    const before = store.auditLogs.length;
    store.auditLogs = store.auditLogs.filter(entry => {
      const when = createdAt(entry, ['timestamp', 'createdAt']);
      return when === null || when >= keepAfter;
    });
    report.auditLogsExpired = before - store.auditLogs.length;

    // The ceiling, applied after the policy, so a trail within its retention period is only
    // cut when it genuinely does not fit. auditLogs is newest-first.
    const ceiling = report.policy.auditLogMaxEntries;
    if (store.auditLogs.length > ceiling) {
      report.auditLogsEvicted = store.auditLogs.length - ceiling;
      store.auditLogs = store.auditLogs.slice(0, ceiling);
    }

    const oldest = store.auditLogs[store.auditLogs.length - 1];
    report.oldestAuditLog = oldest ? (oldest.timestamp ?? null) : null;
  }

  return report;
}

/** Whether a sweep did anything worth recording. */
export function sweepDidSomething(report) {
  return report.notificationsRemoved > 0 || report.auditLogsExpired > 0 || report.auditLogsEvicted > 0;
}

/**
 * The sentence an administrator reads. Written as what happened and why, because the reader
 * is somebody asking "where did my audit entries go" months later.
 */
export function describeSweep(report) {
  const parts = [];
  if (report.auditLogsExpired) {
    parts.push(`${report.auditLogsExpired} audit entries older than ${report.policy.auditLogDays} days removed under the retention policy`);
  }
  if (report.auditLogsEvicted) {
    parts.push(`${report.auditLogsEvicted} audit entries removed because the trail exceeded the ${report.policy.auditLogMaxEntries}-entry limit, which is sooner than the ${report.policy.auditLogDays}-day retention policy intends: raise the limit or shorten the policy`);
  }
  if (report.notificationsRemoved) {
    parts.push(`${report.notificationsRemoved} notifications older than ${report.policy.notificationDays} days removed`);
  }
  if (!parts.length) return 'Nothing was past its retention period.';
  const oldest = report.oldestAuditLog ? ` Oldest audit entry now held: ${report.oldestAuditLog}.` : '';
  return parts.join('. ') + '.' + oldest;
}
