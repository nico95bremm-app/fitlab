// Technik-Anleitungen: Ausgangsposition, Ausführung und typische Fehler.
// Für Übungen ohne eigenen Eintrag wird eine allgemeine Anleitung aus Gerät und Muskel abgeleitet.
import type { Exercise } from './exercises';

export interface Technique {
  setup: string[];
  steps: string[];
  mistakes: string[];
}

const T: Record<string, Technique> = {
  squat: {
    setup: ['Stange auf dem oberen Trapez, Hände knapp außerhalb der Schultern', 'Füße schulterbreit, Fußspitzen leicht nach außen', 'Tief einatmen und Bauch fest anspannen'],
    steps: ['Hüfte und Knie gleichzeitig beugen, Knie folgen den Fußspitzen', 'So tief gehen, wie du den Rücken gerade halten kannst (Hüfte mindestens auf Kniehöhe)', 'Über die ganze Fußsohle kraftvoll nach oben drücken'],
    mistakes: ['Knie fallen nach innen', 'Fersen heben ab', 'Unterer Rücken rundet sich am tiefsten Punkt'],
  },
  'front-squat': {
    setup: ['Stange vorne auf den Schultern, Ellbogen hoch', 'Füße schulterbreit'],
    steps: ['Oberkörper aufrecht halten und tief nach unten sitzen', 'Ellbogen oben lassen und nach oben drücken'],
    mistakes: ['Ellbogen sinken ab, die Stange rollt nach vorne', 'Oberkörper kippt nach vorne'],
  },
  legpress: {
    setup: ['Rücken und Becken fest an der Lehne', 'Füße schulterbreit mittig auf der Platte'],
    steps: ['Platte kontrolliert absenken, bis die Knie etwa 90° oder tiefer gebeugt sind', 'Über die ganze Fußsohle wegdrücken, Knie nicht ganz durchstrecken'],
    mistakes: ['Becken hebt sich am tiefsten Punkt von der Lehne', 'Knie fallen nach innen', 'Knie schnappen oben durch'],
  },
  'hack-squat': {
    setup: ['Schultern unter den Polstern, Rücken an der Lehne', 'Füße mittig, schulterbreit'],
    steps: ['Kontrolliert tief absenken', 'Kraftvoll über die ganze Fußsohle nach oben drücken'],
    mistakes: ['Zu kurzer Bewegungsweg', 'Fersen heben ab'],
  },
  'split-squat': {
    setup: ['Hinterer Fuß auf einer Bank, vorderer Fuß gut einen Schritt davor', 'Kurzhanteln seitlich am Körper'],
    steps: ['Senkrecht nach unten gehen, bis das hintere Knie fast den Boden berührt', 'Über den vorderen Fuß hochdrücken'],
    mistakes: ['Vorderer Fuß zu nah an der Bank', 'Gewicht wird mit dem hinteren Bein gedrückt'],
  },
  deadlift: {
    setup: ['Stange über der Fußmitte, Füße hüftbreit', 'Schienbeine an die Stange, Hände direkt außerhalb der Beine', 'Brust raus, Rücken gerade, Spannung aufbauen („Stange in den Boden drücken“)'],
    steps: ['Mit den Beinen den Boden wegdrücken, Stange nah am Körper führen', 'Oben Hüfte ganz strecken, ohne nach hinten zu lehnen', 'Kontrolliert und nah am Körper wieder absetzen'],
    mistakes: ['Rücken rundet sich', 'Hüfte schießt zuerst hoch', 'Stange wandert vom Körper weg'],
  },
  rdl: {
    setup: ['Stehend, Stange in Hüfthöhe, Knie leicht gebeugt'],
    steps: ['Hüfte nach hinten schieben, Stange gleitet an den Oberschenkeln entlang nach unten', 'Gehen, bis du eine deutliche Dehnung hinten im Oberschenkel spürst', 'Hüfte nach vorne bringen und aufrichten'],
    mistakes: ['Rücken rundet sich', 'Knie werden zu stark gebeugt (wird zur Kniebeuge)'],
  },
  'hip-thrust': {
    setup: ['Oberer Rücken an einer Bank, Stange mit Polster auf der Hüfte', 'Füße so, dass die Schienbeine oben senkrecht stehen'],
    steps: ['Hüfte nach oben drücken, bis der Körper von Schulter bis Knie gerade ist', 'Oben Gesäß 1 Sekunde fest anspannen, kontrolliert absenken'],
    mistakes: ['Hohlkreuz oben statt Hüftstreckung', 'Kinn weit nach hinten im Nacken'],
  },
  'leg-ext': {
    setup: ['Kniegelenk auf Höhe der Drehachse, Polster über dem Sprunggelenk'],
    steps: ['Beine kontrolliert strecken, oben kurz halten', 'Langsam absenken'],
    mistakes: ['Schwung holen', 'Gesäß hebt vom Sitz ab'],
  },
  'leg-curl': {
    setup: ['Kniegelenk auf Höhe der Drehachse, Polster über der Ferse', 'Oberschenkel-Polster fest einstellen'],
    steps: ['Fersen Richtung Gesäß ziehen', 'Langsam zurück, bis die Beine fast gestreckt sind'],
    mistakes: ['Bewegungsweg nur halb', 'Hüfte hebt sich'],
  },
  calf: {
    setup: ['Fußballen auf der Kante, Fersen frei'],
    steps: ['Fersen tief absenken und 1–2 Sekunden in der Dehnung halten', 'So hoch wie möglich auf die Zehenspitzen drücken'],
    mistakes: ['Federn ohne Pause unten', 'Zu kleiner Bewegungsweg'],
  },
  bench: {
    setup: ['Augen unter der Stange, Füße fest am Boden', 'Schulterblätter zusammen und nach unten ziehen, leichte Brücke im Rücken', 'Griff etwas breiter als schulterbreit'],
    steps: ['Stange kontrolliert auf die untere Brust absenken, Ellbogen ca. 45–70° vom Körper', 'Kurz berühren, dann nach oben und leicht Richtung Kopf drücken'],
    mistakes: ['Ellbogen 90° seitlich abgespreizt (belastet die Schulter)', 'Gesäß hebt von der Bank ab', 'Stange springt von der Brust'],
  },
  'incline-bench': {
    setup: ['Bank auf 30–45°, Schulterblätter zusammen'],
    steps: ['Stange auf die obere Brust absenken', 'Senkrecht nach oben drücken'],
    mistakes: ['Bank zu steil (wird zum Schulterdrücken)', 'Schultern rollen nach vorne'],
  },
  'incline-db': {
    setup: ['Bank auf 30–45°, Kurzhanteln auf den Oberschenkeln mit hochnehmen'],
    steps: ['Hanteln seitlich auf Brusthöhe absenken, bis eine Dehnung kommt', 'In einem leichten Bogen nach oben zusammenführen'],
    mistakes: ['Zu kurzer Bewegungsweg', 'Hanteln oben laut zusammenschlagen'],
  },
  'db-bench': {
    setup: ['Kurzhanteln über die Oberschenkel in Position bringen', 'Schulterblätter zusammen'],
    steps: ['Hanteln seitlich der Brust absenken, Unterarme senkrecht', 'Nach oben drücken'],
    mistakes: ['Ellbogen zu weit seitlich', 'Hanteln wackeln, weil zu schwer'],
  },
  'chest-press': {
    setup: ['Sitz so einstellen, dass die Griffe auf Brustmitte sind', 'Schulterblätter an die Lehne ziehen'],
    steps: ['Nach vorne drücken, ohne die Ellbogen ganz durchzustrecken', 'Langsam zurück, bis die Brust gedehnt ist'],
    mistakes: ['Schultern lösen sich von der Lehne', 'Sitz zu hoch oder zu tief'],
  },
  dips: {
    setup: ['Arme gestreckt am Barren, Oberkörper leicht nach vorne geneigt'],
    steps: ['Absenken, bis die Oberarme etwa parallel zum Boden sind', 'Kraftvoll nach oben drücken'],
    mistakes: ['Zu tief mit nach vorne rollenden Schultern', 'Schwung aus den Beinen'],
  },
  fly: {
    setup: ['Sitz so, dass die Griffe auf Brusthöhe sind, Ellbogen leicht gebeugt'],
    steps: ['Arme in einem Bogen vor der Brust zusammenführen', 'Langsam öffnen, bis die Brust gedehnt ist'],
    mistakes: ['Ellbogen beugen und strecken (wird zum Drücken)', 'Schultern nach vorne'],
  },
  'cable-fly': {
    setup: ['Seilzüge auf Schulterhöhe, Schritt nach vorne, Ellbogen leicht gebeugt'],
    steps: ['Hände in einem Bogen vor der Brust zusammenführen', 'Kontrolliert öffnen bis zur Dehnung'],
    mistakes: ['Zu schweres Gewicht zieht dich nach hinten'],
  },
  row: {
    setup: ['Oberkörper ca. 45° nach vorne geneigt, Rücken gerade, Knie leicht gebeugt', 'Griff schulterbreit'],
    steps: ['Stange zum Bauchnabel ziehen, Schulterblätter zusammen', 'Kontrolliert ablassen, bis die Arme gestreckt sind'],
    mistakes: ['Oberkörper richtet sich mit jeder Wiederholung auf', 'Rundrücken'],
  },
  'db-row': {
    setup: ['Eine Hand und ein Knie auf der Bank, Rücken waagerecht'],
    steps: ['Hantel Richtung Hüfte ziehen, Ellbogen nah am Körper', 'Langsam ablassen, unten die Schulter etwas nach vorne sinken lassen'],
    mistakes: ['Oberkörper dreht sich mit auf', 'Zug nur aus dem Bizeps'],
  },
  'cable-row': {
    setup: ['Aufrecht sitzen, Füße an der Plattform, Knie leicht gebeugt'],
    steps: ['Griff zum Bauch ziehen, Brust raus, Schulterblätter zusammen', 'Langsam nach vorne lassen, Rücken bleibt gerade'],
    mistakes: ['Mit dem Oberkörper nach hinten schwingen', 'Schultern ziehen hoch'],
  },
  pullup: {
    setup: ['Griff etwas breiter als schulterbreit, aus dem Hängen starten'],
    steps: ['Schultern nach unten ziehen, dann Brust zur Stange ziehen', 'Kontrolliert bis zur fast gestreckten Arm-Position ablassen'],
    mistakes: ['Halbe Wiederholungen', 'Schwung mit den Beinen'],
  },
  pulldown: {
    setup: ['Knie unter dem Polster fixieren, Griff etwas breiter als schulterbreit'],
    steps: ['Stange zur oberen Brust ziehen, Ellbogen nach unten und hinten', 'Langsam nach oben lassen, bis die Arme gestreckt sind'],
    mistakes: ['Weit nach hinten lehnen', 'Stange hinter den Kopf ziehen'],
  },
  ohp: {
    setup: ['Stange vorne auf den Schultern, Griff knapp schulterbreit', 'Gesäß und Bauch fest anspannen'],
    steps: ['Stange senkrecht über den Kopf drücken, Kopf kurz zurücknehmen', 'Oben Kopf unter die Stange bringen, kontrolliert absenken'],
    mistakes: ['Starkes Hohlkreuz', 'Stange wandert nach vorne'],
  },
  'db-ohp': {
    setup: ['Sitzend mit Lehne, Hanteln auf Schulterhöhe'],
    steps: ['Hanteln nach oben drücken, ohne sie zusammenzuschlagen', 'Bis auf Ohrhöhe oder tiefer absenken'],
    mistakes: ['Hohlkreuz', 'Zu kurzer Bewegungsweg'],
  },
  lateral: {
    setup: ['Aufrecht stehen, Hanteln seitlich, Ellbogen leicht gebeugt'],
    steps: ['Arme seitlich bis knapp Schulterhöhe heben, Ellbogen führt', 'Langsam absenken'],
    mistakes: ['Schwung aus dem Oberkörper', 'Schultern ziehen zu den Ohren'],
  },
  'face-pull': {
    setup: ['Seilzug auf Kopfhöhe, Seil mit beiden Händen'],
    steps: ['Seil Richtung Gesicht ziehen und dabei die Hände nach außen auseinanderziehen', 'Oben kurz halten, langsam zurück'],
    mistakes: ['Zu viel Gewicht, Zug nur aus dem Rücken'],
  },
  curl: {
    setup: ['Aufrecht stehen, Ellbogen seitlich am Körper'],
    steps: ['Gewicht beugen, Ellbogen bleiben an Ort und Stelle', 'Langsam ganz ablassen'],
    mistakes: ['Schwung aus dem Rücken', 'Ellbogen wandern nach vorne'],
  },
  'hammer-curl': {
    setup: ['Kurzhanteln mit neutralem Griff (Daumen oben)'],
    steps: ['Hanteln beugen, Handgelenk bleibt gerade', 'Langsam ablassen'],
    mistakes: ['Schwung', 'Halber Bewegungsweg'],
  },
  pushdown: {
    setup: ['Seilzug oben, Ellbogen seitlich am Körper'],
    steps: ['Arme nach unten ganz strecken', 'Kontrolliert zurück, bis die Unterarme etwa waagerecht sind'],
    mistakes: ['Ellbogen wandern nach vorne', 'Oberkörper drückt mit'],
  },
  'overhead-tri': {
    setup: ['Seil oder Hantel hinter dem Kopf, Ellbogen zeigen nach oben'],
    steps: ['Arme über dem Kopf strecken', 'Langsam tief hinter den Kopf absenken (Dehnung im Trizeps)'],
    mistakes: ['Ellbogen gehen weit auseinander', 'Hohlkreuz'],
  },
  'close-grip-bench': {
    setup: ['Wie Bankdrücken, Griff etwa schulterbreit'],
    steps: ['Stange zur unteren Brust absenken, Ellbogen nah am Körper', 'Nach oben drücken'],
    mistakes: ['Griff zu eng (belastet die Handgelenke)'],
  },
  'trap-bar': {
    setup: ['In der Mitte der Trap Bar stehen, Griffe seitlich', 'Hüfte tief, Brust raus, Rücken gerade'],
    steps: ['Mit den Beinen hochdrücken, bis du aufrecht stehst', 'Kontrolliert absetzen'],
    mistakes: ['Rundrücken', 'Ruckartiger Start ohne Spannung'],
  },
  'sumo-deadlift': {
    setup: ['Weiter Stand, Fußspitzen nach außen, Hände innen zwischen den Beinen', 'Hüfte nah an die Stange, Brust aufrecht'],
    steps: ['Knie nach außen drücken und den Boden wegschieben', 'Oben Hüfte ganz strecken'],
    mistakes: ['Knie fallen nach innen', 'Hüfte steigt zu früh'],
  },
  'cable-crunch': {
    setup: ['Vor dem Seilzug knien, Seil neben dem Kopf halten'],
    steps: ['Oberkörper einrollen, Ellbogen Richtung Knie', 'Langsam wieder aufrollen, Hüfte bleibt ruhig'],
    mistakes: ['Bewegung aus der Hüfte statt aus dem Bauch', 'Mit den Armen ziehen'],
  },
};

/** Allgemeine Anleitung aus Gerät, Übungstyp und Muskel. */
function generic(ex: Exercise): Technique {
  const setup: string[] = [];
  const steps: string[] = [];
  const mistakes: string[] = ['Mit Schwung arbeiten statt kontrolliert', 'Zu kurzer Bewegungsweg'];
  switch (ex.equipment) {
    case 'Maschine':
    case 'Scheibenmaschine':
      setup.push('Sitz und Polster so einstellen, dass das Gelenk auf Höhe der Drehachse liegt', 'Körper fest an Sitz und Lehne');
      break;
    case 'Kabel':
      setup.push('Seilzug auf passende Höhe stellen, stabiler Stand oder Sitz');
      mistakes.push('Gewicht zieht dich aus der Position');
      break;
    case 'Multipresse':
      setup.push('Position so wählen, dass die Stange auf der natürlichen Bahn läuft', 'Sicherungshaken vor dem ersten Satz prüfen');
      break;
    case 'Kurzhantel':
      setup.push('Hanteln kontrolliert in Startposition bringen, Rumpf anspannen');
      break;
    case 'Langhantel':
    case 'Spezialstange':
      setup.push('Griff gleichmäßig, Rumpf fest anspannen, Rücken neutral');
      mistakes.push('Rundrücken unter Last');
      break;
    case 'Körpergewicht':
      setup.push('Saubere Grundposition, Körper unter Spannung');
      break;
  }
  if (ex.type === 'compound') {
    steps.push('Gewicht in 2–3 Sekunden kontrolliert in die Dehnung führen', 'Kraftvoll zurück, ohne die Gelenke am Ende ganz durchzustrecken');
  } else {
    steps.push(`Bewegung bewusst aus dem Zielmuskel (${ex.primary ?? ex.muscle}) führen`, 'Am Punkt der stärksten Kontraktion kurz halten', 'Langsam zurück bis in die volle Dehnung');
  }
  return { setup, steps, mistakes };
}

export function techniqueFor(ex: Exercise): { t: Technique; generic: boolean } {
  const own = T[ex.id];
  return own ? { t: own, generic: false } : { t: generic(ex), generic: true };
}

export const TECHNIQUE_IDS = Object.keys(T);
