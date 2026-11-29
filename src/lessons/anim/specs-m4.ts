// Grafer med reglage till Matte 4: enhetscirkeln som ritar kurvan, sinuskurvans fyra parametrar
// (med målkurvor att träffa), antalet lösningar, a sin x + b cos x, radianer och cirkelsektorn,
// derivatan som tangentens lutning och en periodisk modell med derivata.
import type { AnimSpec, G, Params, Slider } from './types.ts'
import { circle, clamp, dot, fmt, line, text } from './draw.ts'

const n = (p: Params, k: string) => Number(p[k])
const D = Math.PI / 180
const TAU = Math.PI * 2

/** Avrundar så att t.ex. −0,001 inte visas som ”−0”. */
const f2 = (x: number, d = 2) => fmt(Math.abs(x) < 0.5 * 10 ** -d ? 0 : x, d)

interface Box {
  x: number
  y: number
  w: number
  h: number
}

interface Plot {
  box: Box
  xr: [number, number]
  yr: [number, number]
  px: (x: number) => number
  py: (y: number) => number
  ix: (X: number) => number
}

function makePlot(box: Box, xr: [number, number], yr: [number, number]): Plot {
  return {
    box,
    xr,
    yr,
    px: (x) => box.x + ((x - xr[0]) / (xr[1] - xr[0])) * box.w,
    py: (y) => box.y + box.h - ((y - yr[0]) / (yr[1] - yr[0])) * box.h,
    ix: (X) => xr[0] + ((X - box.x) / box.w) * (xr[1] - xr[0]),
  }
}

type Ticks = [number, string][]

/** Rutnät, axlar och skalstreck. */
function axes(g: G, P: Plot, o: { xt?: Ticks; yt?: Ticks; xname?: string; yname?: string } = {}) {
  const { ctx, c } = g
  const { box } = P
  ctx.lineWidth = 1
  ctx.strokeStyle = c.grid
  ctx.beginPath()
  for (const [x] of o.xt ?? []) {
    ctx.moveTo(P.px(x), box.y)
    ctx.lineTo(P.px(x), box.y + box.h)
  }
  for (const [y] of o.yt ?? []) {
    ctx.moveTo(box.x, P.py(y))
    ctx.lineTo(box.x + box.w, P.py(y))
  }
  ctx.stroke()
  const y0 = clamp(P.py(0), box.y, box.y + box.h)
  const x0 = clamp(P.px(0), box.x, box.x + box.w)
  line(g, [[box.x, y0], [box.x + box.w, y0]], c.faint, 1.3)
  line(g, [[x0, box.y], [x0, box.y + box.h]], c.faint, 1.3)
  for (const [x, s] of o.xt ?? []) if (s) text(g, s, P.px(x), Math.min(y0 + 15, box.y + box.h + 14), { color: c.dim, size: 11, align: 'center' })
  for (const [y, s] of o.yt ?? []) if (s) text(g, s, x0 - 5, P.py(y) + 4, { color: c.dim, size: 11, align: 'right' })
  if (o.xname) text(g, o.xname, box.x + box.w - 2, y0 - 6, { color: c.dim, size: 12, align: 'right', italic: true })
  if (o.yname) text(g, o.yname, x0 + 6, box.y + 12, { color: c.dim, size: 12, italic: true })
}

function clip(g: G, box: Box, draw: () => void) {
  g.ctx.save()
  g.ctx.beginPath()
  g.ctx.rect(box.x, box.y, box.w, box.h)
  g.ctx.clip()
  draw()
  g.ctx.restore()
}

/** Ritar y = f(x). Hoppar över ställen där f saknas eller gör ett stort hopp (asymptoter). */
function curve(g: G, P: Plot, f: (x: number) => number, color: string, width = 2.6, o: { from?: number; to?: number; dash?: number[]; alpha?: number } = {}) {
  const { ctx } = g
  const from = o.from ?? P.xr[0]
  const to = o.to ?? P.xr[1]
  if (to <= from) return
  clip(g, P.box, () => {
    ctx.globalAlpha = o.alpha ?? 1
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.setLineDash(o.dash ?? [])
    ctx.beginPath()
    const N = Math.max(2, Math.ceil((P.px(to) - P.px(from)) / 1.5))
    let pen = false
    let last = 0
    for (let i = 0; i <= N; i++) {
      const x = from + ((to - from) * i) / N
      const y = f(x)
      if (!Number.isFinite(y) || Math.abs(y) > 1e6) {
        pen = false
        continue
      }
      const Y = P.py(y)
      if (pen && Math.abs(Y - last) > P.box.h * 1.2) pen = false
      if (pen) ctx.lineTo(P.px(x), Y)
      else ctx.moveTo(P.px(x), Y)
      pen = true
      last = Y
    }
    ctx.stroke()
    ctx.setLineDash([])
    ctx.globalAlpha = 1
  })
}

/** En rät linje genom (x, y) med lutningen m, ungefär `len` pixlar lång. */
function slopeLine(g: G, P: Plot, x: number, y: number, m: number, color: string, len = 70, width = 2.4) {
  const sx = P.box.w / (P.xr[1] - P.xr[0])
  const sy = P.box.h / (P.yr[1] - P.yr[0])
  const dx = len / Math.hypot(sx, m * sy)
  clip(g, P.box, () => line(g, [[P.px(x - dx), P.py(y - m * dx)], [P.px(x + dx), P.py(y + m * dx)]], color, width))
}

const dashedLine = (g: G, x1: number, y1: number, x2: number, y2: number, color: string) => line(g, [[x1, y1], [x2, y2]], color, 1.2, [5, 5])

const degTicks = (from: number, to: number, step: number, skipZero = true): Ticks => {
  const out: Ticks = []
  for (let v = Math.ceil(from / step) * step; v <= to; v += step) out.push([v, v === 0 && skipZero ? '' : `${fmt(v)}°`])
  return out
}

/** π-bråk: π/2, π, 3π/2 … */
function piLabel(k: number, den: number): string {
  if (k === 0) return '0'
  const g = gcd(Math.abs(k), den)
  const a = k / g
  const b = den / g
  const num = a === 1 ? 'π' : a === -1 ? '−π' : `${fmt(a)}π`
  return b === 1 ? num : `${num}/${b}`
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
const radTicks = (from: number, to: number, den = 2): Ticks => {
  const out: Ticks = []
  for (let k = Math.ceil((from * den) / Math.PI); (k * Math.PI) / den <= to + 1e-9; k++) out.push([(k * Math.PI) / den, k === 0 ? '' : piLabel(k, den)])
  return out
}
const numTicks = (from: number, to: number, step: number, every = 1, skipZero = true): Ticks => {
  const out: Ticks = []
  let i = 0
  for (let v = Math.ceil(from / step - 1e-9) * step; v <= to + 1e-9; v += step, i++) {
    const r = Math.round(v * 1e6) / 1e6 + 0 // + 0 gör −0 till 0
    out.push([r, (r === 0 && skipZero) || i % every ? '' : fmt(r)])
  }
  return out
}
const niceStep = (span: number) => {
  const raw = span / 6
  const p = 10 ** Math.floor(Math.log10(raw))
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw) ?? raw
}

/* ---------------- Enhetscirkeln ritar kurvan ---------------- */

function circleLayout(w: number, h: number) {
  const R = Math.min(h * 0.36, w * 0.16)
  const cx = 12 + R * 1.2
  const cy = h / 2
  const left = cx + R * 1.2 + 26
  const box = { x: left, y: 10, w: w - left - 12, h: h - 30 }
  // Samma skala i cirkeln och i diagrammet, så att höjden kan föras över med en vågrät linje.
  const yr: [number, number] = [(cy - (box.y + box.h)) / R, (cy - box.y) / R]
  return { R, cx, cy, box, plot: makePlot(box, [-12, 732], yr) }
}

const trig = (show: string) => (x: number) => {
  if (show === 'cos') return Math.cos(x * D)
  if (show === 'tan') return Math.abs(Math.cos(x * D)) < 1e-9 ? NaN : Math.tan(x * D)
  return Math.sin(x * D)
}

export const m4Circle: AnimSpec = {
  aspect: 0.5,
  mobileAspect: 0.72,
  resetParams: true,
  touch: 'none',
  sliders: [{ key: 'v', label: 'Vinkeln v', min: 0, max: 720, step: 1, value: 40, unit: '°', digits: 0 }],
  choices: [
    {
      key: 'show',
      label: 'Visa',
      value: 'sin',
      options: [
        { value: 'sin', label: 'sin v' },
        { value: 'cos', label: 'cos v' },
        { value: 'tan', label: 'tan v' },
      ],
    },
    {
      key: 'unit',
      label: 'Enhet',
      value: 'deg',
      options: [
        { value: 'deg', label: 'Grader' },
        { value: 'rad', label: 'Radianer' },
      ],
    },
  ],
  tick: (p, dt) => ({ v: (n(p, 'v') + 40 * dt) % 720 }),
  readout(p) {
    const v = n(p, 'v')
    const s = Math.sin(v * D)
    const co = Math.cos(v * D)
    const angle = p.unit === 'rad' ? `v = ${f2(v * D)} rad (${fmt(v, 0)}°)` : `v = ${fmt(v, 0)}° (${f2(v * D)} rad)`
    return [angle, `sin v = ${f2(s)}`, `cos v = ${f2(co)}`, Math.abs(co) < 1e-9 ? 'tan v finns inte' : `tan v = ${f2(s / co)}`]
  },
  status(p) {
    const v = n(p, 'v')
    if (v >= 360) return { ok: false, text: `Andra varvet: v och v − 360° hamnar på samma punkt, så kurvan upprepar sig. Därför är perioden 360° (2π).` }
    if (p.show === 'tan' && Math.abs(Math.cos(v * D)) < 0.06) return { ok: false, text: 'Nära 90° eller 270° blir radien nästan lodrät och träffar linjen x = 1 långt bort – tan v växer obegränsat. Där har kurvan en asymptot.' }
    if (p.unit === 'rad') return { ok: false, text: `Den röda bågen i enhetscirkeln är ${f2(v * D)} lång – precis lika mycket som vinkeln i radianer.` }
    return null
  },
  pointer({ w, h }, p, x, y) {
    const { R, cx, cy, box, plot } = circleLayout(w, h)
    if (x < box.x - 10) {
      if (Math.hypot(x - cx, y - cy) < R * 0.15) return null
      let a = Math.atan2(cy - y, x - cx) / D
      if (a < 0) a += 360
      const v = n(p, 'v')
      const best = [a, a + 360].reduce((b, z) => (Math.abs(z - v) < Math.abs(b - v) ? z : b))
      return { v: Math.round(best) }
    }
    return { v: Math.round(clamp(plot.ix(x), 0, 720)) }
  },
  draw(g, p) {
    const { ctx, c } = g
    const v = n(p, 'v')
    const show = String(p.show)
    const rad = p.unit === 'rad'
    const { R, cx, cy, plot } = circleLayout(g.w, g.h)
    const a = v * D
    const Px = cx + R * Math.cos(a)
    const Py = cy - R * Math.sin(a)
    const color = show === 'sin' ? c.red : show === 'cos' ? c.blue : c.green

    // Cirkeln
    line(g, [[cx - R * 1.18, cy], [cx + R * 1.18, cy]], c.faint, 1.2)
    line(g, [[cx, cy - R * 1.18], [cx, cy + R * 1.18]], c.faint, 1.2)
    circle(g, cx, cy, R, c.dim, 1.6)
    text(g, '1', cx + R + 3, cy + 14, { color: c.dim, size: 11 })
    const rest = a % TAU
    if (rad) {
      // Bågen är lika lång som vinkeln i radianer.
      ctx.strokeStyle = c.red
      ctx.lineWidth = 4.5
      ctx.beginPath()
      if (v >= 360) ctx.arc(cx, cy, R, 0, TAU)
      else ctx.arc(cx, cy, R, 0, -rest, true)
      ctx.stroke()
    }
    ctx.strokeStyle = c.yellow
    ctx.lineWidth = 2
    ctx.beginPath()
    if (v >= 360) ctx.arc(cx, cy, R * 0.16, 0, TAU)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(cx, cy, R * 0.24, 0, -rest, true)
    ctx.stroke()
    const mid = rest / 2
    text(g, 'v', cx + R * 0.36 * Math.cos(mid), cy - R * 0.36 * Math.sin(mid) + 4, { color: c.yellow, size: 13, italic: true, bold: true, align: 'center' })

    if (show === 'tan') {
      line(g, [[cx + R, 4], [cx + R, g.h - 4]], c.faint, 1.2)
      text(g, 'x = 1', cx + R + 4, 14, { color: c.dim, size: 11 })
    }
    line(g, [[cx, cy], [Px, Py]], c.fg, 2)

    // Diagrammet
    axes(g, plot, {
      xt: rad ? radTicks(0, 4 * Math.PI).map(([x, s]) => [x / D, s]) : degTicks(0, 720, 90),
      yt: show === 'tan' ? numTicks(-6, 6, 1, 1) : [[1, '1'], [-1, '−1']],
      xname: 'v',
    })
    if (show === 'tan') for (const x of [90, 270, 450, 630]) dashedLine(g, plot.px(x), plot.box.y, plot.px(x), plot.box.y + plot.box.h, c.faint)
    const f = trig(show)
    curve(g, plot, f, c.dim, 1.5, { alpha: 0.5 })
    curve(g, plot, f, color, 3, { from: 0, to: v })
    const fv = f(v)

    if (show === 'sin') {
      line(g, [[Px, cy], [Px, Py]], c.red, 3.5)
      text(g, 'sin v', Px + (Math.cos(a) >= 0 ? 6 : -6), (cy + Py) / 2 + 4, { color: c.red, size: 12, bold: true, align: Math.cos(a) >= 0 ? 'left' : 'right' })
      dashedLine(g, Px, Py, plot.px(v), plot.py(fv), c.red)
    } else if (show === 'cos') {
      line(g, [[cx, cy], [Px, cy]], c.blue, 3.5)
      dashedLine(g, Px, Py, Px, cy, c.blue)
      text(g, 'cos v', (cx + Px) / 2, cy + (Math.sin(a) >= 0 ? 16 : -8), { color: c.blue, size: 12, bold: true, align: 'center' })
    } else if (Number.isFinite(fv)) {
      const Ty = cy - R * fv
      // Radien (eller dess förlängning bakåt) träffar linjen x = 1 i höjden tan v.
      clip(g, { x: 0, y: 0, w: plot.box.x - 6, h: g.h }, () => {
        line(g, [[Px, Py], [cx + R, Ty]], c.fg, 1.3, [4, 4])
        line(g, [[cx + R, cy], [cx + R, Ty]], c.green, 3.5)
      })
      if (Ty > 0 && Ty < g.h) {
        text(g, 'tan v', cx + R + 6, (cy + Ty) / 2 + 4, { color: c.green, size: 12, bold: true })
        dashedLine(g, cx + R, Ty, plot.px(v), plot.py(fv), c.green)
      }
    }
    dot(g, Px, Py, 5, c.accent)
    if (Number.isFinite(fv) && plot.py(fv) > 0 && plot.py(fv) < g.h) {
      dashedLine(g, plot.px(v), plot.py(0), plot.px(v), plot.py(fv), c.faint)
      dot(g, plot.px(v), plot.py(fv), 5, color)
    }
  },
}

/* ---------------- y = A sin k(x + v) + d ---------------- */

const WAVE_X: [number, number] = [-100, 460]
const WAVE_Y: [number, number] = [-6.6, 6.6]

const wave = (fn: string, A: number, k: number, v: number, d: number) => (x: number) => A * (fn === 'cos' ? Math.cos : Math.sin)(k * (x + v) * D) + d

function waveFormula(fn: string, A: number, k: number, v: number, d: number): string {
  const dd = d === 0 ? '' : ` ${d > 0 ? '+' : '−'} ${fmt(Math.abs(d))}`
  if (A === 0) return `y = ${fmt(d)}`
  const a = A === 1 ? '' : A === -1 ? '−' : `${fmt(A)} `
  const kk = k === 1 ? '' : fmt(k)
  const arg = v === 0 ? `${kk}x` : `${kk}(x ${v > 0 ? '+' : '−'} ${fmt(Math.abs(v))}°)`
  return `y = ${a}${fn} ${arg}${dd}`
}

interface Target {
  fn: string
  A: number
  k: number
  v: number
  d: number
}
function targets(p: Params): Target[] {
  if (typeof p.targets !== 'string' || !p.targets) return []
  return p.targets.split(';').map((s) => {
    const [A, k, v, d, fn] = s.split(',').map((x) => x.trim())
    return { A: Number(A), k: Number(k), v: Number(v), d: Number(d), fn: fn || 'sin' }
  })
}
const waveOf = (p: Params) => wave(String(p.fn), n(p, 'A'), n(p, 'k'), n(p, 'v'), n(p, 'd'))

/** Fasen (k(x + v)) där kurvan går uppåt genom mittlinjen respektive har sitt maximum. */
const upPhase = (fn: string, A: number) => (fn === 'cos' ? (A > 0 ? 270 : 90) : A > 0 ? 0 : 180)
const maxPhase = (fn: string, A: number) => (fn === 'cos' ? (A > 0 ? 0 : 180) : A > 0 ? 90 : 270)
/** Minsta x ≥ from där k(x + v) = fas + n · 360°. */
const firstAt = (phase: number, k: number, v: number, from: number) => {
  const T = 360 / k
  const x0 = phase / k - v
  return x0 + Math.ceil((from - x0) / T - 1e-9) * T
}

export const m4Wave: AnimSpec = {
  aspect: 0.56,
  mobileAspect: 0.9,
  still: true,
  resetParams: true,
  sliders: [
    { key: 'A', label: 'A – amplitud', min: -4, max: 4, step: 0.5, value: 1, digits: 1 },
    { key: 'k', label: 'k – hur tätt', min: 0.5, max: 4, step: 0.5, value: 1, digits: 1 },
    { key: 'v', label: 'v – i sidled', min: -180, max: 180, step: 5, value: 0, unit: '°', digits: 0 },
    { key: 'd', label: 'd – i höjdled', min: -2.5, max: 2.5, step: 0.5, value: 0, digits: 1 },
  ],
  choices: [
    {
      key: 'fn',
      label: 'Funktion',
      value: 'sin',
      options: [
        { value: 'sin', label: 'sin' },
        { value: 'cos', label: 'cos' },
      ],
    },
  ],
  readout(p) {
    const A = n(p, 'A')
    const k = n(p, 'k')
    const d = n(p, 'd')
    return [waveFormula(String(p.fn), A, k, n(p, 'v'), d), `amplitud ${fmt(Math.abs(A))}`, k === 1 ? 'period 360°' : `period 360°/${fmt(k)} = ${fmt(360 / k, 1)}°`, `max ${fmt(d + Math.abs(A))}, min ${fmt(d - Math.abs(A))}`]
  },
  status(p) {
    const ts = targets(p)
    if (!ts.length) return null
    const i = Math.min(ts.length - 1, n(p, 'ti') || 0)
    const t = ts[i]
    const goal = wave(t.fn, t.A, t.k, t.v, t.d)
    const mine = waveOf(p)
    let hit = true
    for (let x = WAVE_X[0]; x <= WAVE_X[1]; x += 4) if (Math.abs(goal(x) - mine(x)) > 0.06) hit = false
    const label = `Kurva ${i + 1} av ${ts.length}`
    if (hit) {
      return i + 1 < ts.length
        ? { ok: true, text: `Träff! ${label}: ${waveFormula(String(p.fn), n(p, 'A'), n(p, 'k'), n(p, 'v'), n(p, 'd'))}`, next: { ti: i + 1 }, nextLabel: 'Nästa kurva →' }
        : { ok: true, text: `Träff! Du klarade alla ${ts.length} kurvorna. Snyggt läst!` }
    }
    // Ledtråd: kolla i samma ordning som när man läser av en graf.
    const A = Math.abs(n(p, 'A'))
    const hint =
      Math.abs(n(p, 'd') - t.d) > 1e-9
        ? 'Börja med mittlinjen: var ligger mitten mellan max och min? (d)'
        : Math.abs(A - Math.abs(t.A)) > 1e-9
          ? 'Mittlinjen stämmer! Hur långt når kurvan från mittlinjen? (A)'
          : Math.abs(n(p, 'k') - t.k) > 1e-9
            ? 'Amplituden stämmer! Hur lång är en period? k = 360°/perioden (k)'
            : 'Nästan! Flytta kurvan i sidled – eller byt tecken på A. (v)'
    return { ok: false, text: `${label}: få den röda kurvan att täcka den gula. ${hint}` }
  },
  draw(g, p) {
    const { c } = g
    const fn = String(p.fn)
    const A = n(p, 'A')
    const k = n(p, 'k')
    const v = n(p, 'v')
    const d = n(p, 'd')
    const box = { x: 34, y: 10, w: g.w - 44, h: g.h - 30 }
    const P = makePlot(box, WAVE_X, WAVE_Y)
    axes(g, P, { xt: degTicks(-90, 450, 90), yt: numTicks(-6, 6, 1, 2), xname: 'x' })

    // Jämförelse: y = sin x (eller cos x)
    curve(g, P, wave(fn, 1, 1, 0, 0), c.dim, 1.6, { dash: [5, 5], alpha: 0.8 })
    text(g, `y = ${fn} x`, P.px(fn === 'cos' ? 360 : 90) + 4, P.py(1.25), { color: c.dim, size: 11 })

    const ts = targets(p)
    if (ts.length) {
      const t = ts[Math.min(ts.length - 1, n(p, 'ti') || 0)]
      curve(g, P, wave(t.fn, t.A, t.k, t.v, t.d), c.yellow, 9, { alpha: 0.45 })
    }

    if (A !== 0) {
      const a = Math.abs(A)
      // Mittlinjen
      line(g, [[box.x, P.py(d)], [box.x + box.w, P.py(d)]], c.green, 1.4, [7, 5])
      text(g, `mittlinje y = ${fmt(d)}`, box.x + 4, P.py(d) - 6, { color: c.green, size: 11, bold: true })
      // Amplitud
      const xm = firstAt(maxPhase(fn, A), k, v, 0)
      if (xm < WAVE_X[1] - 10) {
        line(g, [[P.px(xm), P.py(d)], [P.px(xm), P.py(d + a)]], c.yellow, 2.5)
        text(g, `A = ${fmt(a)}`, P.px(xm) + 6, P.py(d + a / 2) + 4, { color: c.yellow, size: 12, bold: true })
      }
      // Period: mellan två ställen där kurvan går uppåt genom mittlinjen.
      const x0 = firstAt(upPhase(fn, A), k, v, -90)
      const x1 = x0 + 360 / k
      if (x1 < WAVE_X[1] - 4) {
        const yb = P.py(d - a) + 14
        if (yb < box.y + box.h + 4) {
          line(g, [[P.px(x0), yb - 5], [P.px(x0), yb], [P.px(x1), yb], [P.px(x1), yb - 5]], c.blue, 1.8)
          text(g, `period ${fmt(360 / k, 1)}°`, (P.px(x0) + P.px(x1)) / 2, yb + 13, { color: c.blue, size: 11, bold: true, align: 'center' })
        }
        dot(g, P.px(x0), P.py(d), 4, c.blue)
        dot(g, P.px(x1), P.py(d), 4, c.blue)
      }
      // Förskjutning i sidled: punkten där k(x + v) = 0 har flyttat från x = 0 till x = −v.
      if (v !== 0 && -v > WAVE_X[0] && -v < WAVE_X[1]) {
        const ys = P.py(A * (fn === 'cos' ? 1 : 0) + d)
        line(g, [[P.px(0), ys], [P.px(-v), ys]], c.accent, 2.4)
        dot(g, P.px(-v), ys, 4.5, c.accent)
        text(g, `${fmt(Math.abs(v))}° åt ${v > 0 ? 'vänster' : 'höger'}`, (P.px(0) + P.px(-v)) / 2, ys - 8, { color: c.accent, size: 11, bold: true, align: 'center' })
      }
    }
    curve(g, P, waveOf(p), c.red, 3)
  },
}

/* ---------------- Antal lösningar till sin kx = a ---------------- */

function solveTrig(fn: string, k: number, a: number): number[] {
  const xs: number[] = []
  const add = (phi: number, per: number) => {
    for (let m = -3; (phi + m * per) / k <= 360 + 1e-9; m++) {
      const x = (phi + m * per) / k
      if (x >= -1e-9) xs.push(Math.max(0, Math.min(360, x)))
    }
  }
  if (fn === 'tan') add(Math.atan(a) / D, 180)
  else if (Math.abs(a) <= 1 + 1e-12) {
    const b = clamp(a, -1, 1)
    if (fn === 'sin') {
      const v = Math.asin(b) / D
      add(v, 360)
      add(180 - v, 360)
    } else {
      const v = Math.acos(b) / D
      add(v, 360)
      add(-v, 360)
    }
  }
  return xs.sort((p, q) => p - q).filter((x, i, arr) => i === 0 || x - arr[i - 1] > 1e-6)
}

export const m4Solutions: AnimSpec = {
  aspect: 0.5,
  mobileAspect: 0.8,
  still: true,
  resetParams: true,
  sliders: [
    { key: 'k', label: 'k', min: 1, max: 6, step: 1, value: 2, digits: 0 },
    { key: 'a', label: 'a – högerledet', min: -1.4, max: 1.4, step: 0.05, value: 0.5, digits: 2 },
  ],
  choices: [
    {
      key: 'fn',
      label: 'Funktion',
      value: 'sin',
      options: [
        { value: 'sin', label: 'sin kx = a' },
        { value: 'cos', label: 'cos kx = a' },
        { value: 'tan', label: 'tan kx = a' },
      ],
    },
  ],
  readout(p) {
    const fn = String(p.fn)
    const k = n(p, 'k')
    const a = Math.round(n(p, 'a') * 100) / 100
    const per = (fn === 'tan' ? 180 : 360) / k
    return [`${fn} ${k === 1 ? '' : k}x = ${fmt(a)}`, `period ${fmt(per, 1)}°`, `${fmt(360 / per)} ${fn === 'tan' ? 'perioder' : 'varv'} i intervallet`, `${solveTrig(fn, k, a).length} lösningar`]
  },
  status(p) {
    const fn = String(p.fn)
    const k = n(p, 'k')
    const a = Math.round(n(p, 'a') * 100) / 100
    const N = solveTrig(fn, k, a).length
    if (fn !== 'tan' && Math.abs(a) > 1) return { ok: false, text: `|a| > 1: linjen ligger helt utanför kurvan, eftersom ${fn} aldrig blir större än 1 eller mindre än −1. Inga lösningar.` }
    if (fn !== 'tan' && Math.abs(a) === 1)
      return { ok: false, text: `Linjen nuddar bara ${(a > 0) === true ? 'topparna' : 'dalarna'}: en lösning per varv${N > k ? ', plus en extra precis i ändpunkten' : ''}. ${N} lösningar – inte 2k.` }
    if (N === 2 * k + 1) return { ok: false, text: `Se upp: lösningarna hamnar också precis i ändpunkterna 0° och 360°. Det blir 2k + 1 = ${N}, inte 2k.` }
    if (fn === 'tan') return { ok: false, text: `Tangens har en lösning per period. Perioden är 180°/${k}, så intervallet rymmer ${2 * k} perioder: ${N} lösningar.` }
    return { ok: false, text: `Två skärningar per varv och ${k} varv i intervallet: 2 · ${k} = ${N} lösningar.` }
  },
  draw(g, p) {
    const { ctx, c } = g
    const fn = String(p.fn)
    const k = n(p, 'k')
    const a = Math.round(n(p, 'a') * 100) / 100
    const box = { x: 34, y: 10, w: g.w - 44, h: g.h - 30 }
    const yr: [number, number] = fn === 'tan' ? [-3.2, 3.2] : [-1.6, 1.6]
    const P = makePlot(box, [-30, 390], yr)
    // Utanför intervallet tonas ner.
    ctx.fillStyle = c.grid
    ctx.fillRect(box.x, box.y, P.px(0) - box.x, box.h)
    ctx.fillRect(P.px(360), box.y, box.x + box.w - P.px(360), box.h)
    axes(g, P, { xt: degTicks(0, 360, 45).map(([x, s]) => [x, x % 90 === 0 ? s : '']), yt: fn === 'tan' ? numTicks(-3, 3, 1) : [[1, '1'], [-1, '−1'], [0.5, ''], [-0.5, '']] })
    dashedLine(g, P.px(360), box.y, P.px(360), box.y + box.h, c.dim)
    const f = (x: number) => (fn === 'tan' ? (Math.abs(Math.cos(k * x * D)) < 1e-9 ? NaN : Math.tan(k * x * D)) : fn === 'cos' ? Math.cos(k * x * D) : Math.sin(k * x * D))
    curve(g, P, f, c.red, 2.8)
    clip(g, box, () => line(g, [[box.x, P.py(a)], [box.x + box.w, P.py(a)]], c.accent, 2))
    if (P.py(a) > box.y + 8 && P.py(a) < box.y + box.h) text(g, `y = ${fmt(a)}`, box.x + 4, P.py(a) - 6, { color: c.accent, size: 12, bold: true })
    const xs = solveTrig(fn, k, a)
    xs.forEach((x, i) => {
      dot(g, P.px(x), P.py(a), 5, c.blue)
      if (xs.length <= 8) text(g, `${fmt(x, 1)}°`, P.px(x), P.py(a) + (i % 2 ? 18 : -10), { color: c.blue, size: 11, bold: true, align: 'center' })
    })
  },
}

/* ---------------- a sin x + b cos x = c sin(x + v) ---------------- */

function abLayout(w: number, h: number) {
  if (w < 520) {
    // Smal skärm: triangeln överst och kurvorna under.
    const S = Math.min(h * 0.42, w * 0.6)
    return { sq: { x: (w - S) / 2, y: 6, w: S, h: S }, box: { x: 34, y: S + 18, w: w - 44, h: h - S - 38 } }
  }
  const S = Math.min(h - 16, w * 0.32)
  const sq = { x: 8, y: (h - S) / 2, w: S, h: S }
  const box = { x: S + 44, y: 10, w: w - S - 54, h: h - 30 }
  return { sq, box }
}

/** Vinkeln v (grader) så att a sin x + b cos x = c sin(x + v). Med a < 0 läggs 180° till tan⁻¹(b/a). */
const abAngle = (a: number, b: number) => (a > 0 ? Math.atan(b / a) / D : a < 0 ? Math.atan(b / a) / D + 180 : b >= 0 ? 90 : -90)

export const m4AsinBcos: AnimSpec = {
  aspect: 0.52,
  mobileAspect: 1.15,
  still: true,
  resetParams: true,
  sliders: [
    { key: 'a', label: 'a (framför sin x)', min: -5, max: 5, step: 0.5, value: 2, digits: 1 },
    { key: 'b', label: 'b (framför cos x)', min: -5, max: 5, step: 0.5, value: 3, digits: 1 },
  ],
  choices: [
    {
      key: 'show',
      label: 'Visa',
      value: 'parts',
      options: [
        { value: 'parts', label: 'Delarna och summan' },
        { value: 'sum', label: 'Bara summan' },
      ],
    },
  ],
  readout(p) {
    const a = n(p, 'a')
    const b = n(p, 'b')
    const c = Math.hypot(a, b)
    const v = abAngle(a, b)
    return [`c = √(${fmt(a * a)} + ${fmt(b * b)}) ≈ ${f2(c)}`, `v ≈ ${f2(v, 1)}°`, `y ≈ ${f2(c)} sin(x ${v >= 0 ? '+' : '−'} ${f2(Math.abs(v), 1)}°)`, `största värde ≈ ${f2(c)}`]
  },
  status(p) {
    const a = n(p, 'a')
    const b = n(p, 'b')
    if (a === 0 && b === 0) return { ok: false, text: 'a = b = 0 ger y = 0 – ingen kurva alls.' }
    if (a === 0) return { ok: false, text: `a = 0: då finns bara b cos x kvar, och b cos x = ${fmt(Math.abs(b))} sin(x ${b > 0 ? '+' : '−'} 90°).` }
    const t = Math.atan(b / a) / D
    if (a < 0)
      return {
        ok: false,
        text: `Se upp! a < 0: tan⁻¹(b/a) ≈ ${f2(t, 1)}° pekar åt fel håll – punkten (a, b) ligger i ${b >= 0 ? 'andra' : 'tredje'} kvadranten. Rätt vinkel är tan⁻¹(b/a) + 180° ≈ ${f2(t + 180, 1)}°. Rita alltid punkten (a, b)!`,
      }
    return { ok: false, text: `tan v = b/a = ${f2(b / a, 3)} ger v ≈ ${f2(t, 1)}°. Kateterna a och b och hypotenusan c i triangeln är just Pythagoras: c² = a² + b².` }
  },
  draw(g, p) {
    const { ctx, c: col } = g
    const a = n(p, 'a')
    const b = n(p, 'b')
    const c = Math.hypot(a, b)
    const v = abAngle(a, b)
    const { sq, box } = abLayout(g.w, g.h)

    // Triangeln: a vågrätt, b lodrätt och hypotenusan c.
    const Q = makePlot(sq, [-5.6, 5.6], [-5.6, 5.6])
    axes(g, Q, { xt: numTicks(-5, 5, 1, 5), yt: numTicks(-5, 5, 1, 5) })
    const O: [number, number] = [Q.px(0), Q.py(0)]
    line(g, [O, [Q.px(a), Q.py(0)]], col.blue, 3)
    line(g, [[Q.px(a), Q.py(0)], [Q.px(a), Q.py(b)]], col.green, 3)
    line(g, [O, [Q.px(a), Q.py(b)]], col.red, 3)
    dot(g, Q.px(a), Q.py(b), 5, col.red)
    if (c > 0.3) {
      ctx.strokeStyle = col.yellow
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(O[0], O[1], 20, 0, -Math.atan2(b, a), Math.atan2(b, a) > 0)
      ctx.stroke()
      const m = Math.atan2(b, a) / 2
      text(g, 'v', O[0] + 30 * Math.cos(m), O[1] - 30 * Math.sin(m) + 4, { color: col.yellow, italic: true, bold: true, align: 'center' })
    }
    text(g, `a = ${fmt(a)}`, Q.px(a / 2), Q.py(0) + (b >= 0 ? 16 : -8), { color: col.blue, size: 11, bold: true, align: 'center' })
    text(g, `b = ${fmt(b)}`, Q.px(a) + (a >= 0 ? 6 : -6), Q.py(b / 2) + 4, { color: col.green, size: 11, bold: true, align: a >= 0 ? 'left' : 'right' })
    text(g, `c ≈ ${f2(c)}`, Q.px(a / 2) - (b >= 0 ? 8 : -8) * Math.sign(a || 1), Q.py(b / 2) - 8, { color: col.red, size: 11, bold: true, align: a >= 0 ? 'right' : 'left' })

    // Kurvorna
    const P = makePlot(box, [-90, 450], [-7.6, 7.6])
    axes(g, P, { xt: degTicks(-90, 450, 90), yt: numTicks(-6, 6, 2), xname: 'x' })
    if (p.show === 'parts') {
      curve(g, P, (x) => a * Math.sin(x * D), col.blue, 1.8, { alpha: 0.85 })
      curve(g, P, (x) => b * Math.cos(x * D), col.green, 1.8, { alpha: 0.85 })
      text(g, `${fmt(a)} sin x`, box.x + 4, box.y + 12, { color: col.blue, size: 11, bold: true })
      text(g, `${fmt(b)} cos x`, box.x + 4, box.y + 26, { color: col.green, size: 11, bold: true })
    }
    clip(g, box, () => {
      line(g, [[box.x, P.py(c)], [box.x + box.w, P.py(c)]], col.faint, 1.2, [4, 4])
      line(g, [[box.x, P.py(-c)], [box.x + box.w, P.py(-c)]], col.faint, 1.2, [4, 4])
    })
    curve(g, P, (x) => a * Math.sin(x * D) + b * Math.cos(x * D), col.red, 3.2)
    if (c > 0) {
      let xm = 90 - v
      while (xm < -90) xm += 360
      while (xm > 450) xm -= 360
      dot(g, P.px(xm), P.py(c), 5, col.red)
      text(g, `max ≈ ${f2(c)}`, P.px(xm), P.py(c) - 9, { color: col.red, size: 11, bold: true, align: 'center' })
    }
  },
}

/* ---------------- Radianer och cirkelsektorn ---------------- */

function sectorLayout(w: number, h: number) {
  const Rmax = Math.min(h / 2 - 18, w * 0.24)
  return { Rmax, cx: 16 + Rmax, cy: h / 2, right: 16 + Rmax * 2 + 28 }
}

export const m4Sector: AnimSpec = {
  aspect: 0.5,
  mobileAspect: 0.75,
  still: true,
  resetParams: true,
  touch: 'none',
  sliders: [
    { key: 'v', label: 'Vinkeln v', min: 0.05, max: 6.28, step: 0.01, value: 1, unit: 'rad', digits: 2 },
    { key: 'r', label: 'Radien r', min: 1, max: 5, step: 0.5, value: 3, digits: 1 },
  ],
  readout(p) {
    const v = n(p, 'v')
    const r = n(p, 'r')
    return [`v = ${f2(v)} rad ≈ ${f2(v / D, 1)}°`, `b = v · r = ${f2(v * r)}`, `A = v · r²/2 = ${f2((v * r * r) / 2)}`, `${fmt((100 * v) / TAU, 0)} % av ett varv`]
  },
  status(p) {
    const v = n(p, 'v')
    if (Math.abs(v - 1) < 0.006) return { ok: true, text: '1 radian: bågen är exakt lika lång som radien – oavsett hur stor cirkeln är.' }
    if (Math.abs(v - Math.PI) < 0.006) return { ok: true, text: 'π radianer = 180°: ett halvt varv. Bågen är π ≈ 3,14 radier lång.' }
    if (v > 6.275) return { ok: true, text: '2π radianer = 360°: ett helt varv. Bågen är hela omkretsen, 2πr.' }
    if (Math.abs(v - Math.PI / 2) < 0.006) return { ok: true, text: 'π/2 radianer = 90°: en fjärdedels varv.' }
    return { ok: false, text: `Bågen är ${f2(v)} radier lång. Ändra r: bågen blir längre, men den är fortfarande ${f2(v)} radier – därför är b = v · r.` }
  },
  pointer({ w, h }, _p, x, y) {
    const { cx, cy } = sectorLayout(w, h)
    if (x > sectorLayout(w, h).right - 10) return null
    let a = Math.atan2(cy - y, x - cx)
    if (a <= 0) a += TAU
    return { v: Math.round(clamp(a, 0.05, 6.28) * 100) / 100 }
  },
  draw(g, p) {
    const { ctx, c } = g
    const v = n(p, 'v')
    const r = n(p, 'r')
    const { Rmax, cx, cy, right } = sectorLayout(g.w, g.h)
    const R = (r / 5) * Rmax
    circle(g, cx, cy, R, c.faint, 1.4)
    ctx.fillStyle = c.accentSoft
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.arc(cx, cy, R, 0, -v, true)
    ctx.closePath()
    ctx.fill()
    line(g, [[cx, cy], [cx + R, cy]], c.fg, 2)
    line(g, [[cx, cy], [cx + R * Math.cos(v), cy - R * Math.sin(v)]], c.fg, 2)
    ctx.strokeStyle = c.red
    ctx.lineWidth = 4.5
    ctx.beginPath()
    ctx.arc(cx, cy, R, 0, -v, true)
    ctx.stroke()
    text(g, 'r', cx + R / 2, cy + 15, { italic: true, bold: true, align: 'center' })
    // Ett streck för varje radian: där bågen är 1, 2, 3 … radier lång.
    for (let j = 1; j <= Math.floor(v + 1e-9); j++) {
      const ca = Math.cos(j)
      const sa = Math.sin(j)
      line(g, [[cx + (R - 7) * ca, cy - (R - 7) * sa], [cx + (R + 7) * ca, cy - (R + 7) * sa]], c.yellow, 2.5)
      text(g, String(j), cx + (R + 16) * ca, cy - (R + 16) * sa + 4, { color: c.yellow, size: 12, bold: true, align: 'center' })
    }
    ctx.strokeStyle = c.yellow
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(cx, cy, Math.min(18, R * 0.4), 0, -v, true)
    ctx.stroke()

    // Bågen rätad ut: v stycken radier i rad.
    const avail = g.w - right - 12
    if (avail > 80) {
      // Samma skala som cirkeln om det får plats, annars förminskad.
      const unit = v * R <= avail ? R : avail / v
      const y = cy
      text(g, `Bågen rätad ut, mätt i radier${unit < R ? ' (förminskad)' : ''}:`, right, y - 30, { color: c.dim, size: 12 })
      const whole = Math.floor(v)
      for (let j = 0; j < Math.ceil(v); j++) {
        const len = j < whole ? unit : (v - whole) * unit
        line(g, [[right + j * unit, y], [right + j * unit + len, y]], j % 2 ? c.red : c.accent, 6)
        if (j < whole) text(g, 'r', right + j * unit + unit / 2, y + 18, { italic: true, size: 12, align: 'center', color: c.dim })
      }
      text(g, `b = ${f2(v)} · r = ${f2(v * r)}`, right, y + 44, { color: c.red, size: 13, bold: true })
    }
  },
}

/* ---------------- Derivatan som tangentens lutning ---------------- */

function tangentLayout(w: number, h: number, wide: boolean) {
  const inner = h - 44
  const top = { x: 34, y: 10, w: w - 46, h: inner * 0.56 }
  const bottom = { x: 34, y: top.y + top.h + 24, w: w - 46, h: inner * 0.44 }
  const xr: [number, number] = [-0.25, 6.6]
  return { T: makePlot(top, xr, [-1.45, 1.45]), B: makePlot(bottom, xr, wide ? [-3.4, 3.4] : [-1.45, 1.45]) }
}

const tanFn = (p: Params) => {
  const k = n(p, 'k') || 1
  const cos = p.fn === 'cos'
  return {
    k,
    f: (x: number) => (cos ? Math.cos(k * x) : Math.sin(k * x)),
    d: (x: number) => (cos ? -k * Math.sin(k * x) : k * Math.cos(k * x)),
    name: `${cos ? 'cos' : 'sin'} ${k === 1 ? '' : fmt(k)}x`,
    dname: `${cos ? '−' : ''}${k === 1 ? '' : `${fmt(k)} `}${cos ? 'sin' : 'cos'} ${k === 1 ? '' : fmt(k)}x`,
  }
}
const wideTangent = (p: Params) => String(p.sliders ?? '').includes('k')

export const m4Tangent: AnimSpec = {
  aspect: 0.62,
  mobileAspect: 1,
  resetParams: true,
  touch: 'pan-y',
  sliders: [
    { key: 'x0', label: 'Punkten x', min: 0, max: 6.28, step: 0.01, value: 0.8, digits: 2 },
    { key: 'k', label: 'k – inre derivatan', min: 0.5, max: 3, step: 0.5, value: 1, digits: 1 },
    { key: 'h', label: 'h – avståndet', min: 0.01, max: 2, step: 0.01, value: 1, digits: 2 },
  ],
  choices: [
    {
      key: 'fn',
      label: 'Funktion',
      value: 'sin',
      options: [
        { value: 'sin', label: 'sin' },
        { value: 'cos', label: 'cos' },
      ],
    },
  ],
  tick: (p, dt) => ({ x0: (n(p, 'x0') + 0.5 * dt) % 6.28 }),
  readout(p) {
    const { f, d, name, dname } = tanFn(p)
    const x = n(p, 'x0')
    const out = [`x = ${f2(x)}`, `f(x) = ${name} = ${f2(f(x))}`, `f′(x) = ${dname} = ${f2(d(x))}`]
    if (p.mode === 'secant') {
      const h = n(p, 'h')
      out.push(`(f(x + h) − f(x))/h = ${f2((f(x + h) - f(x)) / h, 3)}`)
    }
    return out
  },
  status(p) {
    const { f, d, k } = tanFn(p)
    const x = n(p, 'x0')
    if (p.mode === 'secant') {
      const h = n(p, 'h')
      const diff = Math.abs((f(x + h) - f(x)) / h - d(x))
      return h <= 0.02
        ? { ok: true, text: `När h går mot 0 blir sekanten en tangent: skillnaden mot f′(x) är bara ${f2(diff, 3)}. Det är derivatans definition.` }
        : { ok: false, text: `Sekanten (gul) skiljer sig ${f2(diff, 3)} från tangenten. Dra h mot 0 och se vad som händer.` }
    }
    if (Math.abs(d(x)) < 0.03) return { ok: true, text: 'Tangenten är vågrät: derivatan är 0 här – en topp eller en dal.' }
    if (k !== 1) return { ok: false, text: `Med k = ${fmt(k)} svänger kurvan ${fmt(k)} gånger så tätt, så den blir ${fmt(k)} gånger så brant. Därför multipliceras derivatan med den inre derivatan ${fmt(k)}.` }
    return null
  },
  pointer({ w, h }, p, x) {
    const { T } = tangentLayout(w, h, wideTangent(p))
    return { x0: Math.round(clamp(T.ix(x), 0, 6.28) * 100) / 100 }
  },
  draw(g, p) {
    const { c } = g
    const { f, d, name, dname } = tanFn(p)
    const x = n(p, 'x0')
    const { T, B } = tangentLayout(g.w, g.h, wideTangent(p))
    axes(g, T, { xt: radTicks(0, 6.4), yt: [[1, '1'], [-1, '−1']], xname: 'x' })
    axes(g, B, { xt: radTicks(0, 6.4).map(([v]) => [v, '']), yt: wideTangent(p) ? numTicks(-3, 3, 1) : [[1, '1'], [-1, '−1']] })
    text(g, `f(x) = ${name}`, T.box.x + 6, T.box.y + 12, { color: c.red, size: 12, bold: true })
    text(g, `f′(x) = ${dname} – tangentens lutning`, B.box.x + 6, B.box.y + 12, { color: c.blue, size: 12, bold: true })
    curve(g, T, f, c.red, 2.8)
    const y = f(x)
    const m = d(x)
    if (p.mode === 'secant') {
      const h = n(p, 'h')
      const q = (f(x + h) - f(x)) / h
      slopeLine(g, T, x, y, q, c.yellow, 900, 2)
      dot(g, T.px(x + h), T.py(f(x + h)), 5, c.yellow)
      text(g, 'x + h', T.px(x + h), T.py(f(x + h)) - 10, { color: c.yellow, size: 11, align: 'center', bold: true })
    }
    slopeLine(g, T, x, y, m, c.accent, 70, 2.6)
    dot(g, T.px(x), T.py(y), 5.5, c.fg)
    text(g, `lutning ${f2(m)}`, T.px(x) + 8, T.py(y) + (m > 0 ? 18 : -10), { color: c.accent, size: 12, bold: true })
    curve(g, B, d, c.blue, 1.8, { dash: [5, 5], alpha: 0.5 })
    curve(g, B, d, c.blue, 3, { to: x })
    dashedLine(g, T.px(x), T.py(y), B.px(x), B.py(m), c.faint)
    dot(g, B.px(x), B.py(m), 5.5, c.blue)
  },
}

/* ---------------- En periodisk modell ---------------- */

const MONTHS = ['jan', 'feb', 'mars', 'april', 'maj', 'juni', 'juli', 'aug', 'sep', 'okt', 'nov', 'dec']
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
function dayToDate(t: number) {
  let d = Math.max(1, Math.round(t))
  for (let m = 0; m < 12; m++) {
    if (d <= DAYS[m]) return `${d} ${MONTHS[m]}`
    d -= DAYS[m]
  }
  return '31 dec'
}

interface Model {
  A: number
  k: number
  c: number
  d: number
  cos: boolean
  tmax: number
  tunit: string
  yunit: string
  dates: boolean
  f: (t: number) => number
  df: (t: number) => number
}
function model(p: Params): Model {
  const num = (k: string, fb: number) => (p[k] === undefined ? fb : Number(p[k]))
  const A = num('mA', 5)
  const k = num('mk', 0.0172)
  const c = num('mc', -2.22)
  const d = num('md', 19)
  const cos = p.mfn === 'cos'
  return {
    A,
    k,
    c,
    d,
    cos,
    tmax: num('tmax', 365),
    tunit: String(p.tunit ?? 'dygn'),
    yunit: String(p.yunit ?? '°C'),
    dates: p.dates === undefined ? true : Boolean(p.dates),
    f: (t) => A * (cos ? Math.cos(k * t + c) : Math.sin(k * t + c)) + d,
    df: (t) => A * k * (cos ? -Math.sin(k * t + c) : Math.cos(k * t + c)),
  }
}

/** Där f(t) = g, hittat genom att leta teckenbyten och halvera intervallet. */
function crossings(f: (t: number) => number, g: number, tmax: number) {
  const out: number[] = []
  const N = 800
  let prev = f(0) - g
  for (let i = 1; i <= N; i++) {
    const t1 = (tmax * i) / N
    const cur = f(t1) - g
    if (prev === 0) out.push((tmax * (i - 1)) / N)
    else if (prev * cur < 0) {
      let lo = (tmax * (i - 1)) / N
      let hi = t1
      for (let j = 0; j < 40; j++) {
        const mid = (lo + hi) / 2
        if ((f(mid) - g) * (f(lo) - g) <= 0) hi = mid
        else lo = mid
      }
      out.push((lo + hi) / 2)
    }
    prev = cur
  }
  return out
}

export const m4Model: AnimSpec = {
  aspect: 0.55,
  mobileAspect: 0.85,
  resetParams: true,
  touch: 'pan-y',
  sliders(o) {
    const m = model(o)
    const step = m.tmax >= 100 ? 1 : 0.1
    return [
      { key: 't', label: `Tiden t (${m.tunit})`, min: 0, max: m.tmax, step, value: Number(o.t0 ?? Math.round(m.tmax / 3)), digits: step < 1 ? 1 : 0 },
      { key: 'g', label: `Gränsen (${m.yunit})`, min: m.d - m.A, max: m.d + m.A, step: m.A >= 4 ? 0.5 : 0.1, value: Number(o.g0 ?? m.d), digits: 1 },
    ] satisfies Slider[]
  },
  tick(p, dt) {
    const m = model(p)
    return { t: (n(p, 't') + (m.tmax / 10) * dt) % m.tmax }
  },
  readout(p) {
    const m = model(p)
    const t = n(p, 't')
    const der = m.df(t)
    const dec = m.tmax >= 100 ? 0 : 1
    const above = crossings(m.f, n(p, 'g'), m.tmax)
    const edges = [0, ...above, m.tmax]
    const parts: string[] = []
    for (let i = 0; i < edges.length - 1; i++) {
      const mid = (edges[i] + edges[i + 1]) / 2
      if (m.f(mid) >= n(p, 'g')) parts.push(`${fmt(edges[i], dec)}–${fmt(edges[i + 1], dec)}${m.dates ? ` (${dayToDate(edges[i])}–${dayToDate(edges[i + 1])})` : ''}`)
    }
    return [
      `t = ${fmt(t, dec)}${m.dates ? ` (${dayToDate(t)})` : ''}`,
      `y(t) = ${f2(m.f(t), 1)} ${m.yunit}`,
      `y′(t) = ${f2(der, 3)} ${m.yunit}/${m.tunit} – ${Math.abs(der) < 1e-4 ? 'vänder' : der > 0 ? 'ökar' : 'minskar'}`,
      parts.length ? `y ≥ ${fmt(n(p, 'g'), 1)} när t är ${parts.join(' och ')}` : `y ≥ ${fmt(n(p, 'g'), 1)} aldrig`,
    ]
  },
  status(p) {
    const m = model(p)
    const t = n(p, 't')
    const top = m.A * m.k
    if (Math.abs(m.df(t)) < 0.04 * top) return { ok: true, text: `Derivatan är 0: kurvan har en ${m.f(t) > m.d ? 'topp' : 'dal'} här och vänder.` }
    if (Math.abs(Math.abs(m.df(t)) - top) < 0.004 * top)
      return { ok: true, text: `Kurvan passerar mittlinjen y = ${fmt(m.d)}: här ändras y som snabbast, |y′| = A · k = ${f2(top, 3)} ${m.yunit}/${m.tunit}.` }
    return null
  },
  pointer({ w, h }, p, x) {
    const m = model(p)
    const P = makePlot({ x: 40, y: 10, w: w - 52, h: h - 32 }, [0, m.tmax], [0, 1])
    const step = m.tmax >= 100 ? 1 : 0.1
    return { t: Math.round(clamp(P.ix(x), 0, m.tmax) / step) * step }
  },
  draw(g, p) {
    const { ctx, c } = g
    const m = model(p)
    const t = n(p, 't')
    const gr = n(p, 'g')
    const pad = m.A * 0.3
    const box = { x: 40, y: 10, w: g.w - 52, h: g.h - 32 }
    const P = makePlot(box, [0, m.tmax], [m.d - m.A - pad, m.d + m.A + pad])
    const ys = niceStep(2 * m.A + 2 * pad)
    axes(g, P, { xt: numTicks(0, m.tmax, niceStep(m.tmax), 1, false), yt: numTicks(P.yr[0], P.yr[1], ys, 1, false), xname: 't', yname: m.yunit })
    // Färga där y ≥ gränsen.
    clip(g, { x: box.x, y: box.y, w: box.w, h: P.py(gr) - box.y }, () => {
      ctx.fillStyle = c.accentSoft
      ctx.beginPath()
      ctx.moveTo(P.px(0), P.py(gr))
      for (let i = 0; i <= 300; i++) {
        const tt = (m.tmax * i) / 300
        ctx.lineTo(P.px(tt), P.py(m.f(tt)))
      }
      ctx.lineTo(P.px(m.tmax), P.py(gr))
      ctx.closePath()
      ctx.fill()
    })
    line(g, [[box.x, P.py(gr)], [box.x + box.w, P.py(gr)]], c.accent, 1.8, [6, 5])
    text(g, `y = ${fmt(gr, 1)}`, box.x + box.w - 4, P.py(gr) - 6, { color: c.accent, size: 11, bold: true, align: 'right' })
    line(g, [[box.x, P.py(m.d)], [box.x + box.w, P.py(m.d)]], c.green, 1.2, [3, 5])
    curve(g, P, m.f, c.red, 3)
    for (const x of crossings(m.f, gr, m.tmax)) {
      dot(g, P.px(x), P.py(gr), 4.5, c.accent)
      text(g, fmt(x, m.tmax >= 100 ? 0 : 1), P.px(x), P.py(gr) + 16, { color: c.accent, size: 11, bold: true, align: 'center' })
    }
    slopeLine(g, P, t, m.f(t), m.df(t), c.blue, 60, 2.6)
    dot(g, P.px(t), P.py(m.f(t)), 5.5, c.blue)
    dashedLine(g, P.px(t), P.py(m.f(t)), P.px(t), box.y + box.h, c.faint)
  },
}
