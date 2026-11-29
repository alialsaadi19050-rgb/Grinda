import type { ReactNode } from 'react'

export type Params = Record<string, number | string | boolean>

export interface Colors {
  fg: string
  dim: string
  faint: string
  grid: string
  accent: string
  accentSoft: string
  blue: string
  green: string
  red: string
  yellow: string
  fgRgb: string
}

export interface G {
  ctx: CanvasRenderingContext2D
  w: number
  h: number
  c: Colors
}

export interface Slider {
  key: string
  label: string
  min: number
  max: number
  step: number
  value: number
  unit?: string
  digits?: number
}

export interface Choice {
  key: string
  label: string
  options: { value: string; label: string }[]
  value: string
}

/** En rad under animationen, t.ex. ”Träff!” med en knapp till nästa utmaning. */
export interface Status {
  ok: boolean
  text: string
  /** Knapp som ändrar reglagen, t.ex. till nästa kurva. */
  next?: Params
  nextLabel?: string
}

export interface AnimSpec {
  /** Höjd / bredd. */
  aspect: number
  /** Höjd / bredd på smala skärmar (under 520 px), så att figuren inte blir för låg. */
  mobileAspect?: number
  /** Reglagen. En funktion får genomgångens inställningar, så att t.ex. intervallen kan ändras. */
  sliders?: Slider[] | ((options: Params) => Slider[])
  choices?: Choice[]
  /** Hur fort animationens tid går jämfört med verklig tid. */
  speed?: number
  /** Reglage som startar om simuleringen när de ändras. */
  resetOn?: string[]
  readout?: (p: Params) => string[]
  /** Startläge för animationer som simuleras steg för steg. */
  init?: (p: Params) => unknown
  step?: (state: unknown, p: Params, dt: number, t: number) => void
  draw: (g: G, p: Params, t: number, state: unknown) => void
  /** Fler kontroller, t.ex. en knapp för att lyssna. */
  extra?: (p: Params) => ReactNode
  /** Ingen tid som går: ingen startknapp, bara reglage. */
  still?: boolean
  /** Ändrar reglagen medan animationen spelas, t.ex. vinkeln som snurrar runt. */
  tick?: (p: Params, dt: number) => Params
  /** Dra i figuren: ger nya värden på reglagen för en punkt (x, y) på duken. */
  pointer?: (size: { w: number; h: number }, p: Params, x: number, y: number) => Params | null
  /** Hur duken tar emot fingret: 'none' när man drar åt alla håll, 'pan-y' när sidan ska kunna rullas. */
  touch?: 'none' | 'pan-y'
  /** En rad om läget, t.ex. när man träffat målkurvan. */
  status?: (p: Params) => Status | null
  /** Återställ sätter också tillbaka reglagen. */
  resetParams?: boolean
}
