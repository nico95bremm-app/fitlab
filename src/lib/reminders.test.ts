import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildIcs, firstOccurrence } from './reminders.ts';

test('Nächster Trainingstag', () => {
  // Mittwoch, 9.12.2026, 19 Uhr -> nächster Termin Mo/Mi/Fr 18:00 = Freitag
  const d = firstOccurrence([0, 2, 4], '18:00', new Date(2026, 11, 9, 19, 0));
  assert.equal(d.getDate(), 11);
  assert.equal(d.getHours(), 18);
  // Noch vor 18 Uhr am Mittwoch -> heute
  assert.equal(firstOccurrence([0, 2, 4], '18:00', new Date(2026, 11, 9, 10, 0)).getDate(), 9);
});

test('Kalenderdatei mit Wiederholung und Erinnerung', () => {
  const ics = buildIcs([4, 0, 2], '07:30', { now: new Date(2026, 11, 7, 8, 0) });
  assert.match(ics, /RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR/);
  assert.match(ics, /DTSTART:20261209T073000/);
  assert.match(ics, /TRIGGER:-PT30M/);
  assert.ok(ics.includes('\r\n'));
});
