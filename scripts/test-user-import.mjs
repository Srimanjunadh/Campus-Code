// Unit tests for lib/csv.mjs and lib/user-import.mjs.
// Run: node --test scripts/test-user-import.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCsvRows, parseCsvTable } from '../lib/csv.mjs';
import { planImport } from '../lib/user-import.mjs';

test('a quoted field keeps its commas and loses its quotes', () => {
  const rows = parseCsvRows('name,email\n"Sharma, Arjun","arjun@vignan.ac.in"\n');
  assert.deepEqual(rows, [['name', 'email'], ['Sharma, Arjun', 'arjun@vignan.ac.in']]);
});

test('a doubled quote inside a quoted field is one quote', () => {
  assert.deepEqual(parseCsvRows('a\n"she said ""hi"""\n'), [['a'], ['she said "hi"']]);
});

test('a quoted field may hold a line break, and CRLF rows are read', () => {
  const rows = parseCsvRows('note,who\r\n"line one\nline two",Priya\r\n');
  assert.deepEqual(rows, [['note', 'who'], ['line one\nline two', 'Priya']]);
});

test('blank lines, trailing newlines and a byte-order mark are ignored', () => {
  assert.deepEqual(parseCsvRows('﻿a,b\n\n1,2\n\n'), [['a', 'b'], ['1', '2']]);
  assert.deepEqual(parseCsvRows(''), []);
});

test('an empty quoted field is still a field', () => {
  assert.deepEqual(parseCsvRows('a,b,c\n1,"",3\n'), [['a', 'b', 'c'], ['1', '', '3']]);
});

test('header names are simplified, and rows carry the line a person would see', () => {
  const { headers, records } = parseCsvTable('Full Name,Roll_Number,E-mail\nA. Student,22CS001,a@b.co\n');
  assert.deepEqual(headers, ['fullname', 'rollnumber', 'email']);
  assert.equal(records[0].fullname, 'A. Student');
  assert.equal(records[0].rollnumber, '22CS001');
  assert.equal(records[0].__row, 2, 'the first person is on line 2 of the file');
});

const store = () => ({
  tenants: [{ id: 'ten-1', name: 'CampusCode University' }, { id: 'ten-2', name: 'Apex Institute' }],
  departments: [
    { id: 'dept-cs', tenantId: 'ten-1', code: 'CSE', name: 'Computer Science' },
    { id: 'dept-ece', tenantId: 'ten-1', code: 'ECE', name: 'Electronics' },
    { id: 'dept-apex', tenantId: 'ten-2', code: 'IT', name: 'Information Technology' }
  ],
  users: [{ id: 'u1', email: 'taken@vignan.ac.in', tenantId: 'ten-1', rollNumber: '22CS001' }]
});

test('a good file plans one account per row, with the department resolved by code', () => {
  const csv = 'name,email,rollNumber,department\n"Sharma, Arjun",arjun@vignan.ac.in,22CS050,CSE\nPriya Patel,priya@vignan.ac.in,22EC010,Electronics\n';
  const { plan, errors, read } = planImport(store(), { csvData: csv, defaultTenantId: 'ten-1' });
  assert.deepEqual(errors, []);
  assert.equal(read, 2);
  assert.deepEqual(plan.map(p => [p.fullName, p.email, p.departmentId, p.role]), [
    ['Sharma, Arjun', 'arjun@vignan.ac.in', 'dept-cs', 'STUDENT'],
    ['Priya Patel', 'priya@vignan.ac.in', 'dept-ece', 'STUDENT']
  ]);
});

test('a university with one department needs no department column', () => {
  const { plan, errors } = planImport(store(), {
    csvData: 'name,email\nA Student,a@apex.ac.in\n', defaultTenantId: 'ten-2'
  });
  assert.deepEqual(errors, []);
  assert.equal(plan[0].departmentId, 'dept-apex');
});

test('a university with several departments and no department column is refused by row', () => {
  const { plan, errors } = planImport(store(), {
    csvData: 'name,email\nA Student,a@vignan.ac.in\n', defaultTenantId: 'ten-1'
  });
  assert.equal(plan.length, 0);
  assert.match(errors[0], /Row 2: that university has 2 departments/);
});

test('every kind of bad row is reported with its line, and the good ones still plan', () => {
  const csv = [
    'name,email,rollNumber,department,role',
    'No Email,,22CS060,CSE,STUDENT',
    'Bad Address,not-an-email,22CS061,CSE,STUDENT',
    'Already Here,taken@vignan.ac.in,22CS062,CSE,STUDENT',
    ',nameless@vignan.ac.in,22CS063,CSE,STUDENT',
    'Wrong Role,role@vignan.ac.in,22CS064,CSE,WIZARD',
    'No Such Dept,dept@vignan.ac.in,22CS065,MECH,STUDENT',
    'Roll Clash,clash@vignan.ac.in,22CS001,CSE,STUDENT',
    'Good One,good@vignan.ac.in,22CS066,CSE,FACULTY'
  ].join('\n') + '\n';
  const { plan, errors } = planImport(store(), { csvData: csv, defaultTenantId: 'ten-1' });
  assert.equal(plan.length, 1);
  assert.equal(plan[0].email, 'good@vignan.ac.in');
  assert.equal(plan[0].role, 'FACULTY', 'a role in the file beats the default');
  assert.equal(errors.length, 7);
  assert.match(errors[0], /Row 2: "\(empty\)" is not an e-mail address/);
  assert.match(errors[1], /Row 3: "not-an-email"/);
  assert.match(errors[2], /Row 4: taken@vignan\.ac\.in already has an account/);
  assert.match(errors[3], /Row 5: the name is missing/);
  assert.match(errors[4], /Row 6: "WIZARD" is not a role/);
  assert.match(errors[5], /Row 7: no department "MECH" in that university\. It has: CSE, ECE/,
    'the message names the codes that would have worked');
  assert.match(errors[6], /Row 8: roll number 22CS001 is already used/);
});

test('the same address or roll number twice in one file is caught', () => {
  const csv = 'name,email,rollNumber,department\nOne,same@vignan.ac.in,22CS070,CSE\nTwo,same@vignan.ac.in,22CS071,CSE\nThree,three@vignan.ac.in,22CS070,CSE\n';
  const { plan, errors } = planImport(store(), { csvData: csv, defaultTenantId: 'ten-1' });
  assert.equal(plan.length, 1);
  assert.match(errors[0], /Row 3: same@vignan\.ac\.in appears twice/);
  assert.match(errors[1], /Row 4: roll number 22CS070 appears twice/);
});

test('a row may name its own university, and an unknown one is refused', () => {
  const csv = 'name,email,department,tenantId\nAcross,across@apex.ac.in,IT,ten-2\nNowhere,nowhere@x.ac.in,IT,ten-9\n';
  const { plan, errors } = planImport(store(), { csvData: csv, defaultTenantId: 'ten-1' });
  assert.equal(plan.length, 1);
  assert.equal(plan[0].tenantId, 'ten-2');
  assert.match(errors[0], /Row 3: there is no university "ten-9"/);
});

test('a file that cannot be used at all is refused outright, not row by row', () => {
  assert.match(planImport(store(), { csvData: '' }).error, /required/);
  assert.match(planImport(store(), { csvData: 'name,rollNumber\nA,22CS001\n' }).error, /needs an email column/);
  assert.match(planImport(store(), { csvData: 'name,email\n' }).error, /no people in it/);
});

test('a missing university is a row problem, not a silent guess', () => {
  const { plan, errors } = planImport(store(), { csvData: 'name,email,department\nA Student,a@vignan.ac.in,CSE\n' });
  assert.equal(plan.length, 0);
  assert.match(errors[0], /Row 2: no university given/);
});
