// Kuratierte Zusammenfassungen wissenschaftlicher Arbeiten zum Krafttraining.
// Quellenlinks führen zur PubMed-Suche nach dem Titel der Studie.

export interface Article {
  id: string;
  date: string; // Datum, an dem die Karte in die App kam
  category: 'Volumen' | 'Intensität' | 'Progression' | 'Frequenz' | 'Technik' | 'Regeneration' | 'Ernährung';
  title: string;
  summary: string;
  findings: string[];
  practice: string;
  source: { authors: string; year: number; journal: string; title: string };
}

export const ARTICLES: Article[] = [
  {
    id: 'volume-dose-response',
    date: '2026-12-02',
    category: 'Volumen',
    title: 'Mehr Sätze, mehr Muskel – bis zu einem Punkt',
    summary:
      'Eine Meta-Analyse zeigt eine Dosis-Wirkungs-Beziehung zwischen wöchentlichen Sätzen pro Muskel und Muskelwachstum.',
    findings: [
      'Jeder zusätzliche Wochensatz brachte im Schnitt etwas mehr Hypertrophie.',
      'Mit 10 oder mehr harten Sätzen pro Muskel und Woche war das Wachstum deutlich größer als mit weniger als 5.',
    ],
    practice: 'Starte mit etwa 10 harten Sätzen pro Muskel und Woche und steigere nur, wenn du gut regenerierst.',
    source: {
      authors: 'Schoenfeld, Ogborn & Krieger',
      year: 2017,
      journal: 'Journal of Sports Sciences',
      title: 'Dose-response relationship between weekly resistance training volume and increases in muscle mass',
    },
  },
  {
    id: 'proximity-failure',
    date: '2026-12-02',
    category: 'Intensität',
    title: 'Nicht jeder Satz muss bis zum Versagen gehen',
    summary:
      'Training bis zum Muskelversagen bringt für das Muskelwachstum kaum mehr als Sätze, die knapp davor enden.',
    findings: [
      'Kein klarer Vorteil von Versagen gegenüber Sätzen mit wenigen Wiederholungen im Tank, wenn das Volumen gleich ist.',
      'Versagen erzeugt mehr Ermüdung und kann die Leistung in Folgesätzen senken.',
    ],
    practice:
      'Beende die meisten Sätze mit 1–3 Wiederholungen im Tank (RIR). Genau das nutzt die App für deine Gewichtsvorschläge.',
    source: {
      authors: 'Refalo, Helms, Trexler, Hamilton & Fyfe',
      year: 2023,
      journal: 'Sports Medicine',
      title: 'Influence of Resistance Training Proximity-to-Failure on Skeletal Muscle Hypertrophy: A Systematic Review with Meta-analysis',
    },
  },
  {
    id: 'rir-scale',
    date: '2026-12-02',
    category: 'Intensität',
    title: 'RIR: Wie viele Wiederholungen wären noch gegangen?',
    summary:
      'Die RIR-Skala (Repetitions in Reserve) macht Anstrengung messbar und erlaubt, das Training an die Tagesform anzupassen.',
    findings: [
      'Trainierte schätzen ihre Reserve recht genau, besonders nahe am Versagen.',
      'RIR-basierte Steuerung passt die Last an Tagesform und Fortschritt an (Autoregulation).',
    ],
    practice: 'Trag nach jedem Satz ein, wie viele Wiederholungen noch drin gewesen wären. So wird die Progression genauer.',
    source: {
      authors: 'Helms, Cronin, Storey & Zourdos',
      year: 2016,
      journal: 'Strength and Conditioning Journal',
      title: 'Application of the Repetitions in Reserve-Based Rating of Perceived Exertion Scale for Resistance Training',
    },
  },
  {
    id: 'frequency',
    date: '2026-12-02',
    category: 'Frequenz',
    title: 'Wie oft pro Woche pro Muskel?',
    summary:
      'Bei gleichem Wochenvolumen spielt die Frequenz für das Muskelwachstum eine kleine Rolle.',
    findings: [
      'Bei gleichem Volumen kein deutlicher Unterschied zwischen 1× und 2–3× pro Woche.',
      'Die Autoren empfehlen trotzdem mindestens 2× pro Woche pro Muskel, um das Volumen sinnvoll zu verteilen.',
    ],
    practice: 'Verteile deine Sätze auf 2 Einheiten pro Muskel, z. B. mit einem Oberkörper/Unterkörper-Plan.',
    source: {
      authors: 'Schoenfeld, Grgic & Krieger',
      year: 2019,
      journal: 'Journal of Sports Sciences',
      title: 'How many times per week should a muscle be trained to maximize muscle hypertrophy? A systematic review and meta-analysis',
    },
  },
  {
    id: 'load',
    date: '2026-12-02',
    category: 'Intensität',
    title: 'Schwer oder leicht? Beides baut Muskeln',
    summary:
      'Leichte und schwere Gewichte führen zu ähnlichem Muskelwachstum, solange die Sätze hart genug sind. Für Maximalkraft ist schwer besser.',
    findings: [
      'Hypertrophie war bei niedrigen (≤ 60 % 1RM) und hohen Lasten ähnlich.',
      'Maximalkraft stieg mit schweren Lasten stärker.',
    ],
    practice: 'Grundübungen eher im Bereich 6–10, Isolationsübungen 10–15 Wiederholungen. Das sind die Standardwerte der App.',
    source: {
      authors: 'Schoenfeld, Grgic, Ogborn & Krieger',
      year: 2017,
      journal: 'Journal of Strength and Conditioning Research',
      title: 'Strength and Hypertrophy Adaptations Between Low- vs. High-Load Resistance Training: A Systematic Review and Meta-analysis',
    },
  },
  {
    id: 'rest',
    date: '2026-12-02',
    category: 'Regeneration',
    title: 'Längere Satzpausen lohnen sich',
    summary: 'Trainierte Männer bauten mit 3 Minuten Pause mehr Kraft und Muskel auf als mit 1 Minute.',
    findings: [
      '3 Minuten Pause führten zu mehr Muskeldicke und Kraftzuwachs als 1 Minute.',
      'Längere Pausen erlauben mehr Wiederholungen pro Satz und damit mehr Volumen.',
    ],
    practice: 'Gönn dir bei Grundübungen 2–3 Minuten, bei Isolationsübungen reichen oft 1–2 Minuten.',
    source: {
      authors: 'Schoenfeld, Pope, Benik et al.',
      year: 2016,
      journal: 'Journal of Strength and Conditioning Research',
      title: 'Longer Interset Rest Periods Enhance Muscle Strength and Hypertrophy in Resistance-Trained Men',
    },
  },
  {
    id: 'overhead-triceps',
    date: '2026-12-02',
    category: 'Technik',
    title: 'Trizeps über Kopf wächst stärker',
    summary:
      'Trizepsdrücken über Kopf (Muskel in gedehnter Position) brachte deutlich mehr Wachstum als Drücken mit Arm neben dem Körper.',
    findings: [
      'Spürbar mehr Trizepswachstum (rund 40 %) mit der Über-Kopf-Variante, bei gleichem Volumen.',
      'Unterstützt die Idee, Muskeln auch in gedehnter Position zu belasten.',
    ],
    practice: 'Nimm eine Über-Kopf-Variante für den Trizeps in deinen Plan auf.',
    source: {
      authors: 'Maeo, Wu, Huang et al.',
      year: 2023,
      journal: 'European Journal of Sport Science',
      title: 'Triceps brachii hypertrophy is substantially greater after elbow extension training performed in the overhead versus neutral arm position',
    },
  },
  {
    id: 'protein',
    date: '2026-12-02',
    category: 'Ernährung',
    title: 'Wie viel Protein braucht Muskelaufbau?',
    summary:
      'Eine Meta-Analyse fand, dass zusätzliches Protein den Muskelaufbau beim Krafttraining unterstützt – bis etwa 1,6 g pro kg Körpergewicht.',
    findings: [
      'Ab ca. 1,6 g/kg/Tag gab es im Schnitt keinen weiteren Zusatznutzen.',
      'Die obere Grenze des Konfidenzintervalls lag bei etwa 2,2 g/kg/Tag.',
    ],
    practice: 'Peile etwa 1,6–2,2 g Protein pro kg Körpergewicht an. Tracken musst du dafür nichts.',
    source: {
      authors: 'Morton, Murphy, McKellar et al.',
      year: 2018,
      journal: 'British Journal of Sports Medicine',
      title: 'A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults',
    },
  },
  {
    id: 'concurrent',
    date: '2026-12-02',
    category: 'Regeneration',
    title: 'Ausdauer und Kraft vertragen sich',
    summary:
      'Zusätzliches Ausdauertraining bremst Muskelwachstum und Maximalkraft im Schnitt nicht aus.',
    findings: [
      'Kein Interferenzeffekt für Muskelgröße und Maximalkraft.',
      'Leicht negativer Effekt auf Explosivkraft, vor allem wenn beides in derselben Einheit stattfindet.',
    ],
    practice: 'Cardio ist kein Gegner deiner Gains. Wenn möglich, trenne Ausdauer und Kraft zeitlich.',
    source: {
      authors: 'Schumann, Feuerbacher, Sünkeler et al.',
      year: 2022,
      journal: 'Sports Medicine',
      title: 'Compatibility of Concurrent Aerobic and Strength Training for Skeletal Muscle Size and Function: An Updated Systematic Review and Meta-Analysis',
    },
  },
  {
    id: 'deload',
    date: '2026-12-02',
    category: 'Regeneration',
    title: 'Deloads: Was Experten empfehlen',
    summary:
      'In einer Delphi-Studie einigten sich Coaches darauf, dass geplante Entlastungsphasen Ermüdung abbauen und langfristigen Fortschritt unterstützen.',
    findings: [
      'Typisch: etwa alle 4–8 Wochen eine Woche mit weniger Volumen oder Intensität.',
      'Ein Deload wird meist über weniger Sätze und mehr Wiederholungen im Tank umgesetzt.',
    ],
    practice:
      'Wenn die App zweimal in Folge einen Rückgang erkennt, senkt sie das Gewicht um ca. 10 %. Plane zusätzlich alle paar Wochen eine leichtere Woche.',
    source: {
      authors: 'Bell, Nolan, Immonen et al.',
      year: 2023,
      journal: 'Sports Medicine – Open',
      title: 'Integrating Deloading into Strength and Physique Sports Training Programmes: An International Delphi Consensus Approach',
    },
  },
  {
    id: 'reps-vs-load',
    date: '2026-12-02',
    category: 'Progression',
    title: 'Mehr Gewicht oder mehr Wiederholungen?',
    summary:
      'Ob man von Einheit zu Einheit das Gewicht oder die Wiederholungen steigert, machte für das Muskelwachstum kaum einen Unterschied.',
    findings: [
      'Beide Gruppen bauten ähnlich viel Muskulatur auf.',
      'Auch die Kraftzuwächse lagen insgesamt nah beieinander.',
    ],
    practice:
      'Genau deshalb nutzt die App Doppelprogression: erst Wiederholungen bis zum oberen Ende, dann mehr Gewicht. Beides ist echte Progression.',
    source: {
      authors: 'Plotkin, Coleman, Van Every et al.',
      year: 2022,
      journal: 'PeerJ',
      title: 'Progressive overload without progressing load? The effects of load or repetition progression on muscular adaptations',
    },
  },
  {
    id: 'volume-trained',
    date: '2026-12-02',
    category: 'Volumen',
    title: '12–20 Sätze pro Woche für Fortgeschrittene',
    summary:
      'Eine systematische Übersicht kommt zu dem Schluss, dass trainierte Personen mit etwa 12–20 Sätzen pro Muskel und Woche gut fahren.',
    findings: [
      'Mehr als rund 20 Wochensätze brachten in den Studien meist keinen zusätzlichen Nutzen.',
      'Sehr wenig Volumen reichte bei Trainierten oft nicht für optimale Zuwächse.',
    ],
    practice: 'Schau auf der Startseite in die Muskel-Balken: Der grüne Bereich zeigt dir 10–20 Sätze pro Woche.',
    source: {
      authors: 'Baz-Valle, Balsalobre-Fernández, Alix-Fages & Santos-Concejero',
      year: 2022,
      journal: 'Journal of Human Kinetics',
      title: 'A Systematic Review of The Effects of Different Resistance Training Volumes on Muscle Hypertrophy',
    },
  },
  {
    id: 'long-length-partials',
    date: '2026-12-02',
    category: 'Technik',
    title: 'Teilwiederholungen in der Dehnung',
    summary:
      'Am Beinstrecker brachte Training im gedehnten Teil der Bewegung mindestens so viel Wachstum wie die volle Bewegungsamplitude.',
    findings: [
      'Teilwiederholungen bei langer Muskellänge waren der vollen Amplitude ebenbürtig oder überlegen.',
      'Teilwiederholungen im verkürzten Bereich schnitten schlechter ab.',
    ],
    practice:
      'Nutze die volle Bewegung als Standard. Wenn du am Satzende Teilwiederholungen machst, dann im gedehnten Bereich.',
    source: {
      authors: 'Pedrosa, Lima, Schoenfeld et al.',
      year: 2022,
      journal: 'European Journal of Sport Science',
      title: 'Partial range of motion training elicits favorable improvements in muscular adaptations when carried out at long muscle lengths',
    },
  },
  {
    id: 'frequency-strength',
    date: '2026-12-02',
    category: 'Frequenz',
    title: 'Kraft: Häufigkeit wirkt vor allem über das Volumen',
    summary:
      'Höhere Trainingsfrequenz brachte mehr Kraftzuwachs – aber vor allem, weil dabei insgesamt mehr Sätze gemacht wurden.',
    findings: [
      'Ohne Angleichung des Volumens: mehr Kraft mit höherer Frequenz.',
      'Bei gleichem Volumen verschwand der Unterschied weitgehend.',
    ],
    practice: 'Wähle die Frequenz, mit der du dein Wochenvolumen am besten unterbringst und gut regenerierst.',
    source: {
      authors: 'Grgic, Schoenfeld, Davies et al.',
      year: 2018,
      journal: 'Sports Medicine',
      title: 'Effect of Resistance Training Frequency on Gains in Muscular Strength: A Systematic Review and Meta-Analysis',
    },
  },
  {
    id: 'creatine',
    date: '2026-12-02',
    category: 'Ernährung',
    title: 'Kreatin: das am besten belegte Supplement',
    summary:
      'Die International Society of Sports Nutrition bewertet Kreatin-Monohydrat als wirksamstes legales Supplement für Leistung bei intensiven Belastungen und für fettfreie Masse.',
    findings: [
      'Kreatin unterstützt Leistung bei kurzen, intensiven Belastungen wie Krafttraining.',
      'Bei gesunden Menschen gilt die Einnahme in üblichen Mengen als sicher.',
    ],
    practice: 'Typisch sind 3–5 g Kreatin-Monohydrat pro Tag, eine Ladephase ist nicht nötig. Bei Vorerkrankungen vorher ärztlich abklären.',
    source: {
      authors: 'Kreider, Kalman, Antonio et al.',
      year: 2017,
      journal: 'Journal of the International Society of Sports Nutrition',
      title: 'International Society of Sports Nutrition position stand: safety and efficacy of creatine supplementation in exercise, sport, and medicine',
    },
  },
  {
    id: 'sleep',
    date: '2026-12-02',
    category: 'Regeneration',
    title: 'Schlafmangel kostet Kraft',
    summary:
      'Eine Übersichtsarbeit zeigt, dass zu wenig Schlaf vor allem die Leistung bei mehrgelenkigen Übungen beeinträchtigen kann.',
    findings: [
      'Besonders betroffen waren Grundübungen wie Kniebeugen oder Bankdrücken.',
      'Kurzfristiger Schlafverlust wirkt sich nicht immer messbar aus, wiederholter Mangel eher schon.',
    ],
    practice: 'Trag im Körper-Reiter deinen Schlaf ein. Nach schlechten Nächten: Gewicht halten statt Rekorde jagen.',
    source: {
      authors: 'Knowles, Drinkwater, Urwin, Lamon & Aisbett',
      year: 2018,
      journal: 'Journal of Science and Medicine in Sport',
      title: 'Inadequate sleep and muscle strength: Implications for resistance training',
    },
  },
];

export function pubmedUrl(title: string): string {
  return `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(title)}`;
}

export const CATEGORY_COLOR: Record<Article['category'], string> = {
  Volumen: '#3DDC97',
  Progression: '#22B8CF',
  Intensität: '#F2665C',
  Frequenz: '#5AA9FF',
  Technik: '#B98BFF',
  Regeneration: '#F5B84C',
  Ernährung: '#FF8BC2',
};
