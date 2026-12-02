// Datamodell för bokens innehåll. Texter är "MathText": vanlig text där
// matte skrivs med KaTeX mellan $...$ (inline) eller $$...$$ (block).

export type Level = 'a' | 'b' | 'c'

/** Hur svaret rättas. Allt som inte går att rätta automatiskt är "self". */
export type Answer =
  | NumberAnswer
  | ExpressionAnswer
  | ListAnswer
  | InequalityAnswer
  | SetAnswer
  | SetExpressionAnswer
  | ChoiceAnswer
  | PeriodicAnswer
  | SelfAnswer

/**
 * Fullständig lösning till en trigonometrisk ekvation, t.ex. x = 30° + n·360° eller
 * x = 150° + n·360°. Alla skrivsätt för samma lösningsmängd godkänns (x = 90° + n·180°
 * är samma som 90° + n·360° och 270° + n·360°).
 */
export interface PeriodicAnswer {
  type: 'periodic'
  /** Lösningarnas startvärden i mathjs-syntax, t.ex. ["30", "150"] eller ["asin(0.93)", "pi - asin(0.93)"]. */
  values: string[]
  /** Perioden som läggs till, t.ex. "360" eller "2*pi". */
  period: string
  /** Grader eller radianer. */
  unit: 'deg' | 'rad'
  /** Variabeln, standard x. */
  variable?: string
  /** Tillåten avvikelse för avrundade svar. Standard 0,06 (grader) eller 0,006 (radianer). */
  tol?: number
  /** Uppgiften säger inte om svaret ska vara i grader eller radianer – båda godkänns. */
  anyUnit?: boolean
}

export interface NumberAnswer {
  type: 'number'
  /** Exakt värde i mathjs-syntax, t.ex. "3/16", "factorial(30)/200", "combinations(52,13)". */
  value: string
  /** Avrundat värde som facit visar (punkt som decimaltecken), t.ex. "0.09" eller "1.3e30". Styr toleransen. */
  approx?: string
  /** Facit anger svaret i procent (värdet lagras som andel). Både 0,86 och 86 % godkänns. */
  percent?: boolean
  /** Räkneord som får (men inte måste) skrivas efter talet, t.ex. "sätt". */
  noun?: string
  /** Svaret skrivs som "x = …". Variabeln får utelämnas. */
  variable?: string
  /** Fler värden som också godkänns (t.ex. när facit misstänks vara fel). */
  alsoAccept?: string[]
  /**
   * Fysik: enheten som `value` anges i, t.ex. "N/m" eller "m/s^2". Svaret skrivs med tal och
   * enhet, och alla enheter för samma storhet godkänns (t.ex. 0,07 kN/m).
   */
  unit?: string
  /** Fysik: tillåten relativ avvikelse från `value`, t.ex. 0.02 (2 %). Standard 0,02 när `unit` finns. */
  tol?: number
}

export interface ExpressionAnswer {
  type: 'expression'
  /** Uttryck i mathjs-syntax, t.ex. "x^3 + 3x^2*y + 3x*y^2 + y^3". */
  value: string
  variables: string[]
  /** Krav på formen: utvecklat, faktoriserat, primtalsfaktorer eller valfritt. */
  form?: 'any' | 'expanded' | 'factored' | 'prime-factors'
  /** Vinklarna är i grader, t.ex. y = sin(x + 60°): sin, cos och tan räknas i grader. */
  degrees?: boolean
}

export interface ListAnswer {
  type: 'list'
  /** Varje element är ett tal eller uttryck i mathjs-syntax. */
  items: string[]
  ordered: boolean
  variables?: string[]
  /** Namn på rutorna, t.ex. ["n", "k"], när delarna är olika storheter. */
  labels?: string[]
  /** Fler listor som också godkänns (t.ex. när det finns flera lösningar). */
  alsoAccept?: string[][]
  /** Fysik: tillåten relativ avvikelse för varje tal (t.ex. 0.02), så att avrundade svar godkänns. */
  tol?: number
}

export interface InequalityAnswer {
  type: 'inequality'
  variable: string
  op: '>' | '>=' | '<' | '<='
  bound: string
  /** Variabeln är ett heltal, så n > 8 och n ≥ 9 är samma svar. */
  integer?: boolean
}

export interface SetAnswer {
  type: 'set'
  /** Elementen som text. Tal jämförs numeriskt, övrigt som text. */
  elements: string[]
  /** Oändlig mängd; elements är de första elementen i mönstret. */
  infinite?: boolean
  /** Fler elementlistor som också godkänns (t.ex. när facit misstänks vara fel). */
  alsoAccept?: string[][]
}

export interface SetExpressionAnswer {
  type: 'set-expression'
  /** Mängduttryck med ∩ ∪ \ ∁, t.ex. "A ∩ (B ∪ C)". */
  value: string
  sets: string[]
  /** Namn på grundmängden om den får användas i svaret, t.ex. "G" eller "C". */
  universe?: string
  /** Villkor som gäller i uppgiften, t.ex. "B ⊆ A", "R = ∅", "A ∩ D = ∅". */
  constraints?: string[]
  /** Svara helst genom att skugga i ett Venndiagram (t.ex. ”Rita av och skugga …”). */
  draw?: boolean
}

export interface ChoiceAnswer {
  type: 'choice'
  options: string[]
  value: string
}

export interface SelfAnswer {
  type: 'self'
}

export type Figure =
  | { kind: 'svg'; src: string; alt: string; width?: number }
  | { kind: 'venn'; alt: string; spec: VennSpec }
  | { kind: 'table'; alt: string; head: string[]; rows: string[][] }

export interface VennShape {
  name: string
  shape: 'ellipse'
  cx: number
  cy: number
  rx: number
  ry: number
  /** Etikettens position. Utelämnas för att dölja etiketten. */
  label?: { x: number; y: number }
}

export interface VennSpec {
  width: number
  height: number
  /** Etikett för grundmängden (ritas i rektangelns hörn). */
  universe?: string
  shapes: VennShape[]
  /** Mängduttryck som skuggas, t.ex. "A ∩ B". */
  shade?: string
  texts?: { x: number; y: number; text: string; size?: number }[]
}

export interface Part {
  /** "a", "b" … eller null när uppgiften inte har deluppgifter. */
  label: string | null
  prompt?: string
  /** Figur som hör till just den här deluppgiften (t.ex. ett Venndiagram i a). */
  figures?: Figure[]
  answer: Answer
  /** Facitsvaret så som det står i boken (MathText). */
  facit: string
  facitFigures?: Figure[]
  /** Uppgiften ber om motivering/förklaring utöver svaret – den självbedöms. */
  motivation?: boolean
  /** Bokens ledtråd (blå text). */
  hint?: string
  /** Lösning eller förklaring. En rad med bara [[figur]] visar nästa figur i solutionFigures där. */
  solution?: string
  /** Grafer och figurer till lösningen. De som inte har någon [[figur]]-rad hamnar sist. */
  solutionFigures?: Figure[]
  /** Facit och lösning är egna (källan har inget facit för uppgiften). */
  ownSolution?: boolean
  needsReview?: boolean
  reviewNote?: string
  reviewed?: boolean
}

export interface Exercise {
  /** Unikt id, t.ex. "1104" eller "k1b-13". */
  id: string
  /** Numret som visas, t.ex. "1104" eller "13". */
  number: string
  chapter: number
  /** Avsnitt, t.ex. "1.1", eller "1-blandade". */
  section: string
  /** Delområde inom avsnittet, t.ex. "Lådprincipen". */
  topic?: string
  /** Utelämnas när boken inte anger någon nivå. */
  level?: Level
  /** Bara för blandade övningar: Del I utan räknare / Del II med räknare. */
  calculator?: boolean
  /** Boksida där uppgiften står. */
  page: number
  /** Boksida där facit står. */
  facitPage: number
  /** Gemensam uppgiftstext före deluppgifterna. */
  prompt: string
  figures?: Figure[]
  parts: Part[]
}

export interface SectionFile {
  section: string
  title: string
  exercises: Exercise[]
}

export interface ContentIndex {
  book: { title: string; note?: string }
  chapters: {
    id: number
    title: string
    /** Visas i stället för ”Kapitel {id}”, t.ex. ”Fysik 2 · kapitel 2”. */
    label?: string
    /** Ämne: 'matte' (Matte 5, standard), 'matte4' eller 'fysik'. Startsidan delar upp kapitlen efter ämne. */
    subject?: 'matte' | 'matte4' | 'fysik'
    /** Kapitlet har inga sidbilder (då varnar inte npm run ingest). */
    noPageImages?: boolean
    sections: { id: string; title: string; file: string }[]
  }[]
  /** Boksida → bildfil. */
  pages: Record<string, string>
  facitPages: Record<string, string>
}

/* ---------- Genomgångar ---------- */

/** En del av en genomgång. Alla texter är MathText. */
export type LessonBlock =
  /** Vanlig brödtext. */
  | { type: 'text'; text: string }
  /** Ett begrepp som förklaras (bokens marginalord). */
  | { type: 'term'; term: string; text: string }
  /** En regel eller formel i bokens röda ruta. */
  | { type: 'rule'; title: string; text: string }
  /** Ett löst exempel som visas steg för steg. */
  | { type: 'example'; title: string; prompt: string; figures?: Figure[]; steps: LessonStep[]; answer?: string }
  /** En fråga att testa sig själv på, med samma rättning som uppgifterna. */
  | { type: 'check'; prompt: string; figures?: Figure[]; answer: Answer; solution: string; hint?: string; level?: Grade }
  /**
   * En svår uppgift som löses ett steg i taget. Varje steg rättas (eller visas om det saknar svar),
   * och sist kommer ett fullständigt svar och hur det bedöms.
   */
  | {
      type: 'problem'
      level: Grade
      title: string
      prompt: string
      figures?: Figure[]
      /** Vad som gör uppgiften till en E-, C- eller A-uppgift. */
      why?: string
      steps: ProblemStep[]
      /** Ett fullständigt svar som det ska se ut på provet. */
      model?: string
      /** Vad som ger poäng, nivå för nivå. */
      rubric?: { level: Grade; text: string }[]
      /** Uppgifter i boken att prova sedan (id:n). */
      practice?: string[]
    }
  /** Sätt stegen i rätt ordning. `items` står i rätt ordning och blandas när de visas. */
  | { type: 'order'; title?: string; prompt: string; items: string[]; explain?: string }
  /** Hitta raden med felet i en lösning. */
  | { type: 'spot'; title?: string; prompt: string; lines: string[]; wrong: number; explain: string }
  /** Para ihop två och två. Högerkolumnen blandas när den visas. */
  | { type: 'match'; title?: string; prompt: string; pairs: { left: string; right: string; figure?: Figure }[]; explain?: string }
  /** Samma område på E-, C- och A-nivå, så att man ser vad som gör en fråga svårare. */
  | { type: 'ladder'; title: string; rungs: { level: Grade; prompt: string; answer: string; note: string }[] }
  /** En eller flera figurer. */
  | { type: 'figure'; figures: Figure[]; caption?: string }
  /** Tips, t.ex. om räknaren. */
  | { type: 'tip'; text: string }
  /** Historik eller fördjupning. */
  | { type: 'aside'; title: string; text: string }
  /** En härledning: hopfälld från början, varje steg med en kort motivering. */
  | { type: 'derivation'; title: string; intro?: string; steps: { math: string; why: string }[]; result?: string }
  /** En animation av en rörelse, kraft eller process, med start/paus/återställ och reglage. */
  | { type: 'animation'; anim: AnimationKind; caption: string; options?: Record<string, number | string | boolean> }
  /** Det här lär du dig – överst i genomgången. */
  | { type: 'goals'; items: string[] }
  /** En fråga att fundera på, med svaret dolt tills man trycker. Rättas inte. */
  | { type: 'think'; prompt: string; answer: string }
  /** Ett vanligt misstag och hur man undviker det. */
  | { type: 'mistake'; title: string; text: string }
  /** Sammanfattning – sist i genomgången. */
  | { type: 'summary'; items: string[] }

export type AnimationKind =
  | 'spring'
  | 'spring-energy'
  | 'pendulum'
  | 'resonance'
  | 'pulse-reflection'
  | 'superposition'
  | 'travelling-wave'
  | 'standing-string'
  | 'pipe'
  | 'intensity'
  | 'doppler'
  | 'beats'
  | 'water-wave'
  | 'refraction'
  | 'diffraction'
  | 'interference'
  | 'earthquake'
  // Fysik 2 kapitel 3: elektromagnetism
  | 'f3-efield'
  | 'f3-rc'
  | 'f3-wire'
  | 'f3-coil'
  | 'f3-lorentz'
  | 'f3-induction'
  | 'f3-generator'
  | 'f3-ac'
  | 'f3-lc'
  | 'f3-transformer'
  // Matte 4: grafer med reglage
  | 'm4-circle'
  | 'm4-wave'
  | 'm4-solutions'
  | 'm4-asinbcos'
  | 'm4-sector'
  | 'm4-tangent'
  | 'm4-model'

/** Betygsnivå för en fråga i genomgångarna. */
export type Grade = 'E' | 'C' | 'A'

/** Ett steg i en uppgift som löses steg för steg. */
export interface ProblemStep {
  /** Vad eleven ska göra i steget. */
  ask: string
  /** Svaret som rättas. Utan svar är steget en tankefråga som eleven själv visar svaret på. */
  answer?: Answer
  hint?: string
  /** Förklaringen som visas när steget är klart. */
  explain: string
  figures?: Figure[]
}

/** Ett steg i ett exempel: text, eventuellt med en figur. */
export type LessonStep = string | { text: string; figures?: Figure[] }

export interface Lesson {
  /** T.ex. "ladprincipen". */
  id: string
  chapter: number
  section: string
  /** Samma delområde som uppgifterna har (Exercise.topic). */
  topic: string
  title: string
  /** En mening om vad genomgången handlar om. */
  summary: string
  /** Boksidor genomgången bygger på. */
  pages: number[]
  /** Ungefärlig tid i minuter. */
  minutes: number
  blocks: LessonBlock[]
}

export interface LessonFile {
  lessons: Lesson[]
}
