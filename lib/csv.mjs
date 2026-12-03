// A CSV reader that understands quotes.
//
// The student importer used to read a row with `line.split(',')`, which is only correct for
// CSV that never quotes anything. A spreadsheet quotes any field holding a comma, and keeps
// the quotes in the file, so "Sharma, Arjun" became two columns and every column after it
// shifted; a quoted e-mail arrived as `"a@b.c"`, quotation marks included, and the account
// was created under that address.
//
// This follows RFC 4180: fields may be quoted, a doubled quote inside a quoted field is one
// quote, and a quoted field may contain commas and line breaks.

export function parseCsvRows(text) {
  const input = String(text ?? '').replace(/^﻿/, ''); // a spreadsheet's byte-order mark
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  let started = false; // whether the current field has any content, so "" stays a value

  const endField = () => { row.push(field); field = ''; started = false; };
  const endRow = () => { endField(); rows.push(row); row = []; };

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];

    if (quoted) {
      if (ch === '"') {
        if (input[i + 1] === '"') { field += '"'; i++; } else { quoted = false; }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"' && !started) { quoted = true; started = true; continue; }
    if (ch === ',') { endField(); continue; }
    if (ch === '\r') { if (input[i + 1] === '\n') i++; endRow(); continue; }
    if (ch === '\n') { endRow(); continue; }
    field += ch;
    started = true;
  }
  if (field !== '' || row.length) endRow();

  // A trailing newline leaves one empty row, and so does a blank line in the middle.
  return rows.filter(r => r.some(cell => String(cell).trim() !== ''));
}

// Reads a CSV with a header row into objects keyed by a simplified header name, so that
// "Roll Number", "roll_number" and "rollnumber" all arrive as `rollnumber`.
export function parseCsvTable(text) {
  const rows = parseCsvRows(text);
  if (!rows.length) return { headers: [], records: [] };

  const headers = rows[0].map(h => h.trim().toLowerCase().replace(/[^a-z0-9]/g, ''));
  const records = rows.slice(1).map((cells, index) => {
    const record = { __row: index + 2 }; // the line number a person would see in a spreadsheet
    headers.forEach((name, column) => {
      if (name) record[name] = (cells[column] ?? '').trim();
    });
    return record;
  });
  return { headers, records };
}
