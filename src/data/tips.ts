// Tipp des Tages: kurze, praxisnahe Erkenntnisse aus der Trainingswissenschaft.
// Jeder Tipp nennt seine Quelle; die Aussagen sind bewusst vorsichtig formuliert.

export interface Tip {
  title: string;
  text: string;
  source: string;
}

export const TIPS: Tip[] = [
  {
    title: 'Nah ans Limit – aber nicht immer bis zum Versagen',
    text: 'Für Muskelaufbau reicht es, wenn du 1–3 Wiederholungen „im Tank“ lässt. Komplett bis zum Versagen bringt kaum mehr, ermüdet aber stärker.',
    source: 'Refalo et al. 2023, Sports Medicine',
  },
  {
    title: 'Etwa 10 Sätze pro Muskel und Woche',
    text: 'Mit rund 10 harten Sätzen pro Muskel und Woche wachsen Muskeln deutlich besser als mit unter 5. Steigere langsam, wenn du dich gut erholst.',
    source: 'Schoenfeld, Ogborn & Krieger 2017, Journal of Sports Sciences',
  },
  {
    title: 'Längere Pausen bei schweren Übungen',
    text: 'Bei Grundübungen wie Kniebeugen oder Bankdrücken bringen 2–3 Minuten Pause mehr Wiederholungen und damit mehr Fortschritt als 1 Minute.',
    source: 'Schoenfeld et al. 2016, Journal of Strength and Conditioning Research',
  },
  {
    title: 'Jeden Muskel 2× pro Woche',
    text: 'Bei gleichem Wochenvolumen ist es egal, ob du es auf 1 oder 3 Tage verteilst. Zwei Einheiten pro Muskel machen es aber leichter, genug Sätze sauber zu schaffen.',
    source: 'Schoenfeld, Ogborn & Krieger 2016, Sports Medicine',
  },
  {
    title: 'Leichte Gewichte funktionieren auch',
    text: 'Ob 8 oder 25 Wiederholungen: Wenn du nah ans Limit gehst, wachsen die Muskeln ähnlich. Für Maximalkraft sind schwerere Gewichte besser.',
    source: 'Schoenfeld et al. 2017, Journal of Strength and Conditioning Research',
  },
  {
    title: 'Eiweiß: etwa 1,6 g pro kg Körpergewicht',
    text: 'Mehr Eiweiß verstärkt den Muskelaufbau durch Training – bis ungefähr 1,6 g pro kg Körpergewicht am Tag. Darüber bringt es meist wenig zusätzlich.',
    source: 'Morton et al. 2018, British Journal of Sports Medicine',
  },
  {
    title: 'Volle Bewegung lohnt sich',
    text: 'Übungen über den vollen Bewegungsumfang bauen im Schnitt mehr Muskel auf als halbe Wiederholungen. Besonders die gedehnte Position scheint wichtig zu sein.',
    source: 'Pallarés et al. 2021, Scandinavian Journal of Medicine & Science in Sports',
  },
  {
    title: 'Trizeps über Kopf trainieren',
    text: 'Trizepsstrecken über Kopf ließ den Trizeps in einer Studie fast 1,5-mal so stark wachsen wie die gleiche Übung mit dem Arm neben dem Körper.',
    source: 'Maeo et al. 2023, European Journal of Sport Science',
  },
  {
    title: 'Beinbeuger lieber sitzend',
    text: 'Sitzendes Beinbeugen führte zu mehr Wachstum der hinteren Oberschenkel als liegendes – vermutlich, weil der Muskel dabei stärker gedehnt ist.',
    source: 'Maeo et al. 2021, Medicine & Science in Sports & Exercise',
  },
  {
    title: 'Maschinen sind kein Training zweiter Klasse',
    text: 'Freie Gewichte und Maschinen bringen beim Muskelaufbau und bei der Kraft ähnliche Ergebnisse. Wähle, was du sauber und gern machst.',
    source: 'Haugen et al. 2023, BMC Sports Science, Medicine and Rehabilitation',
  },
  {
    title: 'Schlaf ist Training',
    text: 'Schon eine Nacht ohne Schlaf senkte den Muskelaufbau im Labor um rund 18 %. 7–9 Stunden Schlaf helfen deinen Muskeln beim Wachsen.',
    source: 'Lamon et al. 2021, Physiological Reports',
  },
  {
    title: 'Pausen werfen dich kaum zurück',
    text: 'Wer nach 6 Wochen Training 3 Wochen pausierte, holte den Rückstand schnell wieder auf. Urlaub oder Krankheit sind also kein Grund zur Sorge.',
    source: 'Ogasawara et al. 2013, European Journal of Applied Physiology',
  },
  {
    title: 'Muskeln haben ein Gedächtnis',
    text: 'Muskeln, die schon einmal trainiert wurden, wachsen beim Wiedereinstieg schneller. Was du jetzt aufbaust, ist nicht verloren.',
    source: 'Seaborne et al. 2018, Scientific Reports',
  },
  {
    title: 'Fokus auf den Muskel',
    text: 'Wer sich bei Bizeps-Curls bewusst auf den Muskel konzentrierte, hatte nach 8 Wochen mehr Wachstum als mit Fokus nur aufs Gewicht.',
    source: 'Schoenfeld et al. 2018, European Journal of Sport Science',
  },
  {
    title: 'Das Tempo ist ziemlich egal',
    text: 'Wiederholungen zwischen etwa 0,5 und 8 Sekunden Dauer führen zu ähnlichem Muskelwachstum. Kontrolliert und sauber reicht völlig.',
    source: 'Schoenfeld, Ogborn & Krieger 2015, Sports Medicine',
  },
  {
    title: 'Eiweiß über den Tag verteilen',
    text: 'Etwa 20 g Eiweiß alle 3 Stunden regten den Muskelaufbau stärker an als dieselbe Menge in 2 großen oder 8 kleinen Portionen.',
    source: 'Areta et al. 2013, Journal of Physiology',
  },
  {
    title: 'Frauen bauen genauso gut auf',
    text: 'Im Verhältnis zum Ausgangswert wachsen Muskeln bei Frauen und Männern durch Krafttraining ähnlich stark. Frauen legen bei der Oberkörperkraft relativ sogar mehr zu.',
    source: 'Roberts et al. 2020, Journal of Strength and Conditioning Research',
  },
  {
    title: 'Ausdauer und Kraft vertragen sich',
    text: 'Zusätzliches Ausdauertraining bremst den Muskelaufbau kaum. Bei der Schnellkraft kann es etwas kosten, vor allem wenn beides direkt hintereinander kommt.',
    source: 'Schumann et al. 2022, Sports Medicine',
  },
  {
    title: 'Gelegentlich locker machen',
    text: 'Viele Trainer planen alle 4–8 Wochen eine leichtere Woche (Deload) ein. Sie hilft, Ermüdung abzubauen, ohne Fortschritt zu verlieren.',
    source: 'Bell et al. 2023, Sports Medicine – Open (Expertenkonsens)',
  },
  {
    title: 'Kreatin wirkt – und ist gut untersucht',
    text: '3–5 g Kreatin am Tag verbessern Kraft und Trainingsleistung. Es ist eines der am besten erforschten und sichersten Nahrungsergänzungsmittel.',
    source: 'Kreider et al. 2017, Journal of the International Society of Sports Nutrition',
  },
  {
    title: 'Dehnen vor dem Training: kurz halten',
    text: 'Lange statische Dehnungen direkt vor dem Training können die Kraft leicht senken. Kurzes Dehnen unter 60 Sekunden pro Muskel ist unproblematisch.',
    source: 'Behm et al. 2016, Applied Physiology, Nutrition, and Metabolism',
  },
  {
    title: 'Aufwärmen mit leichten Sätzen',
    text: 'Aufwärmen verbesserte in einer Übersichtsarbeit die Leistung in den meisten untersuchten Fällen. Fürs Krafttraining eignen sich ein paar leichtere Sätze der gleichen Übung.',
    source: 'Fradkin, Zazryn & Smoliga 2010, Journal of Strength and Conditioning Research',
  },
  {
    title: 'Notier dein Training',
    text: 'Wer seine Gewichte aufschreibt, kann gezielt steigern. Progressive Überlastung – also langsam mehr Gewicht oder Wiederholungen – ist der Kern jedes Fortschritts.',
    source: 'Kraemer & Ratamess 2004, Medicine & Science in Sports & Exercise',
  },
  {
    title: 'Schritte zählen auch',
    text: 'Alltagsbewegung wie Gehen macht einen großen Teil deines täglichen Kalorienverbrauchs aus – oft mehr als das Training selbst.',
    source: 'Levine 2004, American Journal of Physiology – Endocrinology and Metabolism',
  },
];

/** Tipp für einen Tag (wechselt täglich, gleich für alle Geräte). */
export function tipOfDay(d = new Date(), offset = 0): Tip {
  const day = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 0, 1)) / 86400000);
  const n = TIPS.length;
  return TIPS[(((day + offset) % n) + n) % n];
}
