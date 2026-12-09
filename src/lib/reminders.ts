// Erinnerungen an Trainingstage.
// Eine Web-App kann auf dem iPhone ohne eigenen Server keine Benachrichtigungen zu einer festen Uhrzeit schicken.
// Darum erzeugen wir einen Kalendertermin (.ics) mit Wiederholung und Erinnerung – den trägt das iPhone
// in den Kalender ein und erinnert zuverlässig, auch wenn FitLab geschlossen ist.

const BYDAY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

const pad = (n: number) => String(n).padStart(2, '0');
const stamp = (d: Date) =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
const local = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;

/** Nächster Termin ab `from` an einem der Tage (0 = Montag) zur Uhrzeit. */
export function firstOccurrence(days: number[], time: string, from = new Date()): Date {
  const [h, m] = time.split(':').map(Number);
  for (let k = 0; k < 8; k++) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + k, h || 0, m || 0);
    if (days.includes((d.getDay() + 6) % 7) && d > from) return d;
  }
  return new Date(from.getFullYear(), from.getMonth(), from.getDate() + 1, h || 0, m || 0);
}

/**
 * Kalenderdatei mit einem wöchentlich wiederholten Termin an den gewählten Tagen
 * und einer Erinnerung `alarmMin` Minuten vorher. Zeit als „schwebende“ Ortszeit.
 */
export function buildIcs(days: number[], time: string, opts: { durationMin?: number; alarmMin?: number; now?: Date } = {}): string {
  const { durationMin = 60, alarmMin = 30, now = new Date() } = opts;
  const sorted = [...new Set(days)].sort();
  const start = firstOccurrence(sorted, time, now);
  const end = new Date(+start + durationMin * 60000);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//FitLab//Trainingserinnerung//DE',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:fitlab-training-${sorted.join('')}-${time.replace(':', '')}@fitlab`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${local(start)}`,
    `DTEND:${local(end)}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${sorted.map((d) => BYDAY[d]).join(',')}`,
    'SUMMARY:💪 Training (FitLab)',
    'DESCRIPTION:Zeit fürs Gym! Öffne FitLab für dein nächstes Training.',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Gleich Training – FitLab öffnen',
    `TRIGGER:-PT${alarmMin}M`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.join('\r\n') + '\r\n';
}
