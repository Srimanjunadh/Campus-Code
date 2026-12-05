// Removes the demonstration campus (lib/seed-data.mjs) from a real site.
//
// A new site starts with the seeded colleges, people, courses and marks, so a real college
// would see "CampusCode University" and forty sample accounts beside its own. With
// REMOVE_DEMO_DATA=true the server removes, at start:
//   - every record whose id came from the seed, except the super administrator, and
//   - every record that points at a removed one (a demo student's submission, a demo
//     class's enrolment), until nothing left points at a removed record.
// Records a college created itself are kept unless they point at demo records.
import { seedData } from './seed-data.mjs';

// Taken when this module loads, which is before server.mjs loads saved data into the same
// object, so these are the seed's own ids and nothing else.
const SEED_IDS = new Map(
  Object.entries(seedData)
    .filter(([, list]) => Array.isArray(list))
    .map(([key, list]) => [key, new Set(list.map(r => r && r.id).filter(Boolean).map(String))])
);

const REFERENCES = ['tenantId', 'targetTenantId', 'departmentId', 'classId', 'courseId', 'labId', 'experimentId',
  'questionId', 'assessmentId', 'userId', 'studentId', 'facultyId', 'hodId', 'actorId', 'certificateId', 'submissionId'];

const keep = r => r.id === 'usr-admin' || r.role === 'SUPER_ADMIN';

export function removeDemoData(store) {
  const removed = new Set();
  const counts = {};
  const drop = (key, test) => {
    const list = store[key];
    if (!Array.isArray(list)) return 0;
    const before = list.length;
    store[key] = list.filter(r => {
      if (!r || keep(r) || !test(r)) return true;
      if (r.id) removed.add(String(r.id));
      return false;
    });
    const n = before - store[key].length;
    if (n) counts[key] = (counts[key] || 0) + n;
    return n;
  };

  for (const [key, ids] of SEED_IDS) drop(key, r => ids.has(String(r.id)));
  // Anything pointing at a removed record goes too, repeated until nothing changes.
  let changed = true;
  while (changed) {
    changed = false;
    for (const key of Object.keys(store)) {
      if (drop(key, r => REFERENCES.some(f => r[f] != null && removed.has(String(r[f]))))) changed = true;
    }
  }
  // Lists of ids inside the records that stay (a lab's enrolled classes).
  for (const lab of store.labs || []) {
    if (Array.isArray(lab.enrolledClasses)) lab.enrolledClasses = lab.enrolledClasses.filter(id => !removed.has(String(id)));
  }
  return { removed: removed.size, counts };
}
