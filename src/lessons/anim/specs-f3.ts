// Animationer till Fysik 2 kapitel 3, elektromagnetism: elektriska fält, kondensatorer,
// magnetfält kring ledare och spolar, laddade partiklar i magnetfält, induktion,
// generatorn, växelström i spole och kondensator, svängningskretsen och transformatorn.
import type { AnimSpec, G, Params } from './types.ts'
import { arrow, axes, circle, clamp, dashed, dot, fmt, line, sig, text } from './draw.ts'

const n = (p: Params, k: string) => Number(p[k])
const E_CH = 1.602e-19
const M_E = 9.109e-31
const TEMPO = { key: 'tempo', label: 'Tempo', min: 0.2, max: 1.5, step: 0.05, value: 1, unit: '×', digits: 2 }

/** Skriver t.ex. 3,4 · 10⁻¹⁵ med upphöjda siffror. */
const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' }
function sci(v: number, digits = 2): string {
  if (v === 0) return '0'
  const e = Math.floor(Math.log10(Math.abs(v)))
  if (e >= -2 && e <= 3) return sig(v, digits)
  const m = v / 10 ** e
  return `${sig(m, digits)} · 10${String(e).split('').map((ch) => SUP[ch] ?? ch).join('')}`
}

/** En liten ⊗ (in i papperet) eller ⊙ (ut ur papperet). */
function crossDot(g: G, x: number, y: number, r: number, into: boolean, color: string) {
  circle(g, x, y, r, color, 1.6)
  if (into) {
    const d = r * 0.62
    line(g, [[x - d, y - d], [x + d, y + d]], color, 1.6)
    line(g, [[x - d, y + d], [x + d, y - d]], color, 1.6)
  } else dot(g, x, y, r * 0.28, color)
}

/** Ett rutnät av × eller · för ett homogent fält in i eller ut ur papperet. */
function fieldMarks(g: G, box: { x: number; y: number; w: number; h: number }, into: boolean, step = 34) {
  const { ctx, c } = g
  ctx.strokeStyle = c.faint
  ctx.fillStyle = c.faint
  ctx.lineWidth = 1.3
  for (let x = box.x + step / 2; x < box.x + box.w; x += step)
    for (let y = box.y + step / 2; y < box.y + box.h; y += step) {
      if (into) {
        ctx.beginPath()
        ctx.moveTo(x - 4, y - 4)
        ctx.lineTo(x + 4, y + 4)
        ctx.moveTo(x - 4, y + 4)
        ctx.lineTo(x + 4, y - 4)
        ctx.stroke()
      } else {
        ctx.beginPath()
        ctx.arc(x, y, 2.2, 0, Math.PI * 2)
        ctx.fill()
      }
    }
}

// ---------------- Elektron i homogent elektriskt fält ----------------
export const f3Efield: AnimSpec = {
  aspect: 0.55,
  mobileAspect: 0.8,
  speed: 1,
  sliders: [
    { key: 'U', label: 'Spänning mellan plattorna U', min: 0, max: 60, step: 1, value: 20, unit: 'V', digits: 0 },
    { key: 'v', label: 'Elektronens fart in i fältet v₀', min: 2, max: 10, step: 0.1, value: 5, unit: 'Mm/s', digits: 1 },
    TEMPO,
  ],
  readout: (p) => {
    const d = 0.04
    const l = 0.1
    const E = n(p, 'U') / d
    const a = (E_CH * E) / M_E
    const tt = l / (n(p, 'v') * 1e6)
    const s = (a * tt * tt) / 2
    const hit = s > d / 2
    return [
      `E = U/d = ${sig(E, 3)} V/m   (d = 4,0 cm)`,
      `a = eE/m = ${sci(a)} m/s²`,
      `t = l/v₀ = ${sci(tt)} s   (l = 10 cm)`,
      hit ? 'Avlänkningen blir större än 2 cm: elektronen träffar plattan!' : `s = at²/2 = ${sig(s * 100, 2)} cm uppåt, vinkel ${fmt((Math.atan((a * tt) / (n(p, 'v') * 1e6)) * 180) / Math.PI, 1)}°`,
    ]
  },
  draw(g, p, t) {
    const { c, w, h } = g
    const d = 0.04
    const l = 0.1
    const x0 = w * 0.18
    const x1 = w * 0.72
    const scale = (x1 - x0) / l
    const yMid = h * 0.52
    const half = (d / 2) * scale
    // Plattorna
    g.ctx.fillStyle = c.red
    g.ctx.fillRect(x0, yMid - half - 7, x1 - x0, 6)
    g.ctx.fillStyle = c.blue
    g.ctx.fillRect(x0, yMid + half + 1, x1 - x0, 6)
    for (let i = 0; i < 9; i++) {
      const x = x0 + ((x1 - x0) * (i + 0.5)) / 9
      text(g, '+', x, yMid - half - 12, { color: c.red, align: 'center', bold: true })
      text(g, '−', x, yMid + half + 22, { color: c.blue, align: 'center', bold: true })
      if (n(p, 'U') > 0) arrow(g, x, yMid - half + 4, x, yMid + half - 4, c.faint, 1)
    }
    text(g, 'E', x1 + 8, yMid + 4, { color: c.dim, italic: true })
    // Banan
    const E = n(p, 'U') / d
    const a = (E_CH * E) / M_E
    const v = n(p, 'v') * 1e6
    const T = l / v
    const vy = a * T
    const pts: [number, number][] = []
    const yAt = (tau: number) => {
      // tau i enheter av tiden mellan plattorna
      const tt = tau * T
      if (tau <= 1) return (a * tt * tt) / 2
      return (a * T * T) / 2 + vy * (tt - T)
    }
    let hitX: number | null = null
    for (let i = 0; i <= 160; i++) {
      const tau = -0.35 + (i / 160) * 1.85
      const x = x0 + tau * (x1 - x0)
      if (x > w - 4) break
      const yy = tau < 0 ? 0 : yAt(tau)
      if (tau <= 1 && yy > d / 2) {
        hitX = x
        pts.push([x, yMid - half])
        break
      }
      pts.push([x, yMid - yy * scale])
    }
    // Innan duken har fått sin storlek finns ingen bana att rita.
    if (!pts.length) return
    line(g, pts, c.accent, 1.6, [5, 4])
    // Elektronen rör sig längs banan, om och om igen
    const period = 3
    const phase = (t % period) / period
    const idx = Math.min(pts.length - 1, Math.floor(phase * (pts.length + 20)))
    if (idx >= 0) {
      const [ex, ey] = pts[idx]
      dot(g, ex, ey, 6, c.blue)
      text(g, 'e⁻', ex - 6, ey - 10, { color: c.blue, size: 12 })
      if (n(p, 'U') > 0 && ex > x0 && ex < x1 && (hitX === null || ex < hitX)) arrow(g, ex, ey, ex, ey - 34, c.green, 2.2)
    }
    if (hitX !== null) text(g, 'träff!', hitX, yMid - half - 26, { color: c.red, bold: true, align: 'center' })
    text(g, 'F = eE (uppåt mot plusplattan)', 10, h - 10, { color: c.green, size: 12 })
  },
}

// ---------------- Upp- och urladdning av kondensator ----------------
export const f3Rc: AnimSpec = {
  aspect: 0.62,
  mobileAspect: 0.9,
  speed: 2,
  sliders: [
    { key: 'R', label: 'Resistans R', min: 1, max: 40, step: 1, value: 20, unit: 'kΩ', digits: 0 },
    { key: 'C', label: 'Kapacitans C', min: 25, max: 400, step: 5, value: 150, unit: 'µF', digits: 0 },
    { key: 'U', label: 'Batteriets spänning U', min: 1.5, max: 12, step: 0.5, value: 6, unit: 'V', digits: 1 },
  ],
  choices: [
    {
      key: 'mode',
      label: 'Visa',
      value: 'upp',
      options: [
        { value: 'upp', label: 'Uppladdning' },
        { value: 'ur', label: 'Urladdning' },
      ],
    },
  ],
  readout: (p) => {
    const tau = n(p, 'R') * 1e3 * n(p, 'C') * 1e-6
    return [`Tidskonstant RC = ${sig(tau, 3)} s`, `Halveringstid RC · ln 2 = ${sig(tau * Math.LN2, 3)} s`, `Strömmen i början: U/R = ${sig(n(p, 'U') / n(p, 'R'), 3)} mA`]
  },
  draw(g, p, t) {
    const { c, w, h } = g
    const R = n(p, 'R') * 1e3
    const C = n(p, 'C') * 1e-6
    const U = n(p, 'U')
    const tau = R * C
    const up = p.mode !== 'ur'
    const tMax = 20
    const now = t % (tMax + 2)
    const cur = Math.min(now, tMax)
    const Uc = (s: number) => (up ? U - U * Math.exp(-s / tau) : U * Math.exp(-s / tau))
    const I = (s: number) => ((up ? 1 : -1) * (U / R) * Math.exp(-s / tau)) * 1000
    const boxW = w - 70
    const top = { x: 50, y: 14, w: boxW, h: h * 0.36 }
    const bot = { x: 50, y: h * 0.54, w: boxW, h: h * 0.36 }
    const A = axes(g, top, [0, tMax], [0, 12], { x: 't (s)', y: 'U_C (V)' })
    // Strömaxeln följer startströmmen U/R, avrundad uppåt till ett jämnt tal.
    const i0 = (U / R) * 1000
    const imax = [0.2, 0.5, 1, 2, 5, 10, 15].find((v) => v >= i0 * 1.05) ?? 15
    const B = axes(g, bot, [0, tMax], up ? [0, imax] : [-imax, 0], { x: 't (s)', y: 'I (mA)' })
    for (let k = 5; k <= 20; k += 5) {
      text(g, String(k), A.px(k), top.y + top.h + 14, { color: c.dim, size: 11, align: 'center' })
    }
    text(g, '12', top.x - 6, A.py(12) + 4, { color: c.dim, size: 11, align: 'right' })
    text(g, String(up ? imax : -imax), bot.x - 6, (up ? B.py(imax) : B.py(-imax)) + 4, { color: c.dim, size: 11, align: 'right' })
    dashed(g, A.px(0), A.py(U), A.px(tMax), A.py(U), c.faint)
    text(g, `U = ${fmt(U, 1)} V`, A.px(tMax) - 4, A.py(U) - 5, { color: c.dim, size: 11, align: 'right' })
    const ptsU: [number, number][] = []
    const ptsI: [number, number][] = []
    for (let i = 0; i <= 200; i++) {
      const s = (tMax * i) / 200
      ptsU.push([A.px(s), A.py(Uc(s))])
      ptsI.push([B.px(s), B.py(clamp(I(s), -imax, imax))])
    }
    line(g, ptsU, c.faint, 1.5)
    line(g, ptsI, c.faint, 1.5)
    line(g, ptsU.slice(0, Math.round((cur / tMax) * 200) + 1), c.accent, 2.5)
    line(g, ptsI.slice(0, Math.round((cur / tMax) * 200) + 1), c.blue, 2.5)
    // Tidskonstanten
    if (tau <= tMax) {
      dashed(g, A.px(tau), A.py(0), A.px(tau), A.py(Uc(tau)), c.green)
      text(g, 'τ = RC', A.px(tau) + 4, A.py(0) - 4, { color: c.green, size: 11 })
    }
    dot(g, A.px(cur), A.py(Uc(cur)), 5, c.accent)
    dot(g, B.px(cur), B.py(clamp(I(cur), -imax, imax)), 5, c.blue)
    const Inow = Math.abs(I(cur)) < 0.005 ? 0 : I(cur)
    text(g, `t = ${fmt(cur, 1)} s   U_C = ${fmt(Uc(cur), 2)} V   I = ${fmt(Inow, 2)} mA`, 50, h - 6, { color: c.fg, size: 12 })
  },
}

// ---------------- Magnetfältet runt en rak ledare ----------------
export const f3Wire: AnimSpec = {
  aspect: 0.6,
  mobileAspect: 0.85,
  still: true,
  sliders: [
    { key: 'I', label: 'Ström I', min: 0.5, max: 20, step: 0.5, value: 5, unit: 'A', digits: 1 },
    { key: 'a', label: 'Avstånd a', min: 1, max: 10, step: 0.5, value: 3, unit: 'cm', digits: 1 },
  ],
  choices: [
    {
      key: 'dir',
      label: 'Strömmen går',
      value: 'in',
      options: [
        { value: 'in', label: 'in i papperet ⊗' },
        { value: 'out', label: 'ut ur papperet ⊙' },
      ],
    },
  ],
  readout: (p) => {
    const B = (2e-7 * n(p, 'I')) / (n(p, 'a') / 100)
    return [`B = µ₀I/(2πa) = 2 · 10⁻⁷ · I/a = ${sig(B * 1e6, 3)} µT`, p.dir === 'in' ? 'Tummen in i papperet → fingrarna (fältlinjerna) går medurs.' : 'Tummen ut ur papperet → fingrarna (fältlinjerna) går moturs.']
  },
  draw(g, p) {
    const { c, w, h } = g
    const cx = w * 0.4
    const cy = h * 0.5
    const into = p.dir === 'in'
    const s = into ? 1 : -1 // medurs = +1 (i skärmens koordinater)
    const scale = Math.min(w * 0.36, h * 0.46) / 10
    const I = n(p, 'I')
    for (let k = 1; k <= 5; k++) {
      const r = k * 2 * scale
      g.ctx.globalAlpha = clamp(0.25 + I / 25 - k * 0.07, 0.12, 0.9)
      circle(g, cx, cy, r, c.blue, 1.6)
      // Pil på cirkelns topp: medurs → åt höger
      arrow(g, cx - 6 * s, cy - r, cx + 6 * s, cy - r, c.blue, 1.6)
      arrow(g, cx + 6 * s, cy + r, cx - 6 * s, cy + r, c.blue, 1.6)
    }
    g.ctx.globalAlpha = 1
    crossDot(g, cx, cy, 12, into, c.fg)
    // Punkten och fältvektorn
    const a = n(p, 'a') * scale
    const px = cx + a
    const B = (2e-7 * I) / (n(p, 'a') / 100)
    const len = clamp(B * 1e6 * 0.9, 8, h * 0.4)
    dashed(g, cx, cy, px, cy, c.dim)
    text(g, 'a', cx + a / 2, cy + 16, { color: c.dim, italic: true, align: 'center' })
    dot(g, px, cy, 5, c.red)
    arrow(g, px, cy, px, cy + s * len, c.red, 2.6)
    text(g, 'B', px + 8, cy + (s * len) / 2, { color: c.red, bold: true, italic: true })
    text(g, `${sig(B * 1e6, 3)} µT`, px + 8, cy + (s * len) / 2 + 16, { color: c.red, size: 12 })
    text(g, 'Högerhandsregeln: tummen i strömmens riktning, fingrarna visar fältet.', 10, h - 8, { color: c.dim, size: 12 })
  },
}

// ---------------- Magnetfältet i en spole ----------------
const MU_R: Record<string, number> = { luft: 1, jarn: 5000, permalloy: 100000 }
export const f3Coil: AnimSpec = {
  aspect: 0.55,
  mobileAspect: 0.85,
  still: true,
  sliders: [
    { key: 'N', label: 'Antal varv N', min: 10, max: 1000, step: 10, value: 200, digits: 0 },
    { key: 'I', label: 'Ström I', min: 0.1, max: 5, step: 0.1, value: 1, unit: 'A', digits: 1 },
    { key: 'l', label: 'Spolens längd l', min: 5, max: 50, step: 1, value: 20, unit: 'cm', digits: 0 },
  ],
  choices: [
    {
      key: 'core',
      label: 'Kärna',
      value: 'luft',
      options: [
        { value: 'luft', label: 'Ingen (luft)' },
        { value: 'jarn', label: 'Järn (µr ≈ 5000)' },
        { value: 'permalloy', label: 'Permalloy (µr ≈ 100 000)' },
      ],
    },
  ],
  readout: (p) => {
    const mu = 4 * Math.PI * 1e-7 * (MU_R[String(p.core)] ?? 1)
    const B = (n(p, 'N') * mu * n(p, 'I')) / (n(p, 'l') / 100)
    return [`B = NµI/l = ${B >= 1 ? sig(B, 3) + ' T' : B >= 1e-3 ? sig(B * 1e3, 3) + ' mT' : sig(B * 1e6, 3) + ' µT'}`, 'Strömmen går uppåt på lindningarnas framsida → fältet inne i spolen pekar åt vänster.']
  },
  draw(g, p) {
    const { c, w, h } = g
    const len = clamp((n(p, 'l') / 50) * w * 0.7, 60, w * 0.7)
    const x1 = w / 2 - len / 2
    const x2 = w / 2 + len / 2
    const cy = h * 0.46
    const r = h * 0.18
    const mu = MU_R[String(p.core)] ?? 1
    if (mu > 1) {
      g.ctx.fillStyle = c.faint
      g.ctx.fillRect(x1 - 10, cy - r + 6, len + 20, 2 * r - 12)
    }
    // Fältlinjer: fler och tätare med starkare fält (logaritmiskt)
    const B = (n(p, 'N') * 4 * Math.PI * 1e-7 * mu * n(p, 'I')) / (n(p, 'l') / 100)
    const lines = clamp(Math.round(2 + Math.log10(B * 1e6 + 1) * 1.3), 2, 9)
    for (let k = 0; k < lines; k++) {
      const off = ((k + 0.5) / lines - 0.5) * (2 * r - 16)
      line(g, [[x1 - 30, cy + off], [x2 + 30, cy + off]], c.blue, 1.3)
      arrow(g, w / 2 + 10, cy + off, w / 2 - 10, cy + off, c.blue, 1.4)
    }
    // Lindningar
    const turns = clamp(Math.round(n(p, 'N') / 25), 4, 40)
    for (let i = 0; i < turns; i++) {
      const x = x1 + ((x2 - x1) * i) / Math.max(1, turns - 1)
      line(g, [[x - 5, cy + r], [x + 5, cy - r]], '#c8803a', 3)
    }
    arrow(g, x1 + len * 0.15 - 2, cy + 10, x1 + len * 0.15 + 2, cy - 10, c.red, 2)
    text(g, 'N', x1 - 46, cy + 5, { color: c.red, bold: true, size: 16 })
    text(g, 'S', x2 + 36, cy + 5, { color: c.fg, bold: true, size: 16 })
    text(g, `${n(p, 'N')} varv`, w / 2, cy + r + 22, { color: c.dim, align: 'center', size: 12 })
  },
}

// ---------------- Laddad partikel i magnetfält ----------------
export const f3Lorentz: AnimSpec = {
  aspect: 0.62,
  mobileAspect: 0.9,
  speed: 1,
  sliders: [
    { key: 'v', label: 'Fart v', min: 1, max: 8, step: 0.1, value: 3, unit: 'Mm/s', digits: 1 },
    { key: 'B', label: 'Flödestäthet B', min: 0.5, max: 3, step: 0.05, value: 1, unit: 'mT', digits: 2 },
    TEMPO,
  ],
  choices: [
    {
      key: 'dir',
      label: 'Magnetfältet',
      value: 'in',
      options: [
        { value: 'in', label: 'in i papperet ×' },
        { value: 'out', label: 'ut ur papperet ·' },
      ],
    },
  ],
  readout: (p) => {
    const v = n(p, 'v') * 1e6
    const B = n(p, 'B') * 1e-3
    const r = (M_E * v) / (E_CH * B)
    return [`F = evB = ${sci(E_CH * v * B)} N`, `r = mv/(eB) = ${sig(r * 100, 3)} cm`, `T = 2πm/(eB) = ${sig(((2 * Math.PI * M_E) / (E_CH * B)) * 1e9, 3)} ns – oberoende av farten!`]
  },
  draw(g, p, t) {
    const { c, w, h } = g
    const into = p.dir !== 'out'
    const field = { x: w * 0.3, y: 6, w: w * 0.7 - 6, h: h - 12 }
    fieldMarks(g, field, into)
    text(g, into ? 'B in i papperet' : 'B ut ur papperet', w - 10, 20, { color: c.dim, size: 12, align: 'right' })
    const v = n(p, 'v') * 1e6
    const B = n(p, 'B') * 1e-3
    const r = (M_E * v) / (E_CH * B) // m
    // Elektronen kommer in åt höger. Fältet in i papperet → kraften nedåt (vänster hand), ut → uppåt.
    // up är riktningen på skärmen: +1 nedåt, −1 uppåt.
    const up = into ? 1 : -1
    // Låt elektronen komma in nära kanten så att halvcirkeln får plats.
    const scale = (h - 60) / 0.05 / 2 // radien 5 cm fyller höjden
    const R = r * scale
    const yIn = into ? 34 : h - 34
    if (2 * R > h - 40) text(g, 'Banan är större än bilden – minska farten eller öka B.', w - 10, into ? h - 40 : 40, { color: c.yellow, size: 12, align: 'right' })
    const cx = field.x
    const cyc = yIn + up * R
    // Var på banan: först raka sträckan in, sedan halvcirkeln, sedan rakt ut åt vänster.
    const approach = field.x - 20
    const L1 = approach
    const L2 = Math.PI * R
    const total = L1 + L2 + L1
    const speedPx = 140
    const s = (t * speedPx) % (total + 60)
    let ex: number
    let ey: number
    let vx: number
    let vy: number
    if (s < L1) {
      ex = 20 + s
      ey = yIn
      vx = 1
      vy = 0
    } else if (s < L1 + L2) {
      const ang = (s - L1) / R
      ex = cx + R * Math.sin(ang)
      ey = cyc - up * R * Math.cos(ang)
      vx = Math.cos(ang)
      vy = up * Math.sin(ang)
    } else {
      ex = cx - (s - L1 - L2)
      ey = yIn + 2 * up * R
      vx = -1
      vy = 0
    }
    // Banan
    const pts: [number, number][] = [[20, yIn], [cx, yIn]]
    for (let i = 0; i <= 60; i++) {
      const ang = (Math.PI * i) / 60
      pts.push([cx + R * Math.sin(ang), cyc - up * R * Math.cos(ang)])
    }
    pts.push([20, yIn + 2 * up * R])
    line(g, pts, c.faint, 1.4, [5, 4])
    dot(g, ex, ey, 6, c.blue)
    text(g, 'e⁻', ex - 6, ey - 10, { color: c.blue, size: 12 })
    arrow(g, ex, ey, ex + vx * 34, ey + vy * 34, c.accent, 2.2)
    if (ex > field.x - 1 && s >= L1 && s < L1 + L2) {
      // Kraften pekar mot cirkelns mitt
      const fx = cx - ex
      const fy = cyc - ey
      const fl = Math.hypot(fx, fy) || 1
      arrow(g, ex, ey, ex + (fx / fl) * 30, ey + (fy / fl) * 30, c.green, 2.2)
    }
    text(g, 'v', 10, h - 26, { color: c.accent, bold: true })
    text(g, 'hastighet', 22, h - 26, { color: c.dim, size: 12 })
    text(g, 'F', 10, h - 8, { color: c.green, bold: true })
    text(g, 'magnetisk kraft (vänster hand för elektroner)', 22, h - 8, { color: c.dim, size: 12 })
  },
}

// ---------------- Induktion ----------------
export const f3Induction: AnimSpec = {
  aspect: 0.6,
  mobileAspect: 0.95,
  speed: 1,
  sliders: [
    { key: 'v', label: 'Fart', min: 0, max: 3, step: 0.1, value: 1, unit: 'm/s', digits: 1 },
    { key: 'B', label: 'Flödestäthet B', min: 0.1, max: 1, step: 0.05, value: 0.5, unit: 'T', digits: 2 },
  ],
  choices: [
    {
      key: 'mode',
      label: 'Försök',
      value: 'stav',
      options: [
        { value: 'stav', label: 'Stav i magnetfält' },
        { value: 'magnet', label: 'Magnet in och ut ur spole' },
      ],
    },
  ],
  readout: (p) =>
    p.mode === 'magnet'
      ? ['u = −N · dΦ/dt: spänning bara när flödet ändras.', 'Snabbare rörelse eller starkare magnet → större spänning.', 'Lenz lag: spolen motverkar ändringen (stöter bort magneten på väg in, håller kvar den på väg ut).']
      : [`U = l · v · B = 0,20 · ${fmt(n(p, 'v'), 1)} · ${fmt(n(p, 'B'), 2)} V = ${sig(0.2 * n(p, 'v') * n(p, 'B'), 3)} V`, 'Elektronerna trycks nedåt (vänster hand): övre änden blir plus.'],
  draw(g, p, t) {
    const { c, w, h } = g
    if (p.mode === 'magnet') return drawMagnetCoil(g, p, t)
    const field = { x: 10, y: 10, w: w * 0.62, h: h - 50 }
    fieldMarks(g, field, true, 30)
    const v = n(p, 'v')
    const pxPerM = field.w / 2.2
    const x = field.x + 20 + ((t * v * pxPerM) % (field.w - 40))
    const y1 = field.y + 20
    const y2 = field.y + field.h - 20
    g.ctx.fillStyle = '#c8803a'
    g.ctx.fillRect(x - 7, y1, 14, y2 - y1)
    const U = 0.2 * v * n(p, 'B')
    const k = Math.round(clamp(U * 8, 0, 4))
    for (let i = 0; i < k; i++) {
      text(g, '+', x, y1 + 14 + i * 13, { color: c.red, bold: true, align: 'center' })
      text(g, '−', x, y2 - 6 - i * 13, { color: c.blue, bold: true, align: 'center' })
    }
    if (v > 0) arrow(g, x + 10, (y1 + y2) / 2, x + 10 + 18 + v * 14, (y1 + y2) / 2, c.green, 2.4)
    text(g, 'v', x + 18 + v * 14, (y1 + y2) / 2 - 8, { color: c.green, italic: true, bold: true })
    // Voltmetern
    const mx = w * 0.84
    const my = h * 0.42
    circle(g, mx, my, 38, c.fg, 2)
    const ang = -Math.PI / 2 + clamp(U / 1.5, 0, 1) * 1.2
    line(g, [[mx, my + 18], [mx + Math.cos(ang) * 30, my + 18 + Math.sin(ang) * 30]], c.red, 2.4)
    text(g, 'V', mx, my - 12, { color: c.dim, align: 'center', bold: true })
    text(g, `${sig(U, 3)} V`, mx, my + 60, { color: c.fg, align: 'center', bold: true })
    text(g, 'B in i papperet, stavens längd 20 cm', 10, h - 10, { color: c.dim, size: 12 })
  },
}

function drawMagnetCoil(g: G, p: Params, t: number) {
  const { c, w, h } = g
  const speed = n(p, 'v')
  const strength = n(p, 'B')
  // Magnetens läge: in, stilla, ut, stilla – en cykel på 8 s.
  const cyc = 8
  const s = t % cyc
  const travel = (u: number) => clamp(u, 0, 1)
  const dur = 1.6 / Math.max(0.2, speed)
  let pos: number // 0 = långt borta, 1 = inne i spolen
  if (s < 1) pos = 0
  else if (s < 1 + dur) pos = travel((s - 1) / dur)
  else if (s < 4) pos = 1
  else if (s < 4 + dur) pos = 1 - travel((s - 4) / dur)
  else pos = 0
  const flux = (q: number) => strength * (q * q * (3 - 2 * q)) // mjuk ökning
  // Spolen
  const cx = w * 0.3
  const cy = h * 0.3
  const r = h * 0.12
  for (let i = 0; i < 9; i++) {
    const x = cx - 50 + i * 12
    line(g, [[x - 4, cy + r], [x + 4, cy - r]], '#c8803a', 3)
  }
  // Magneten uppifrån höger
  const mx = cx + 160 - pos * 160
  g.ctx.fillStyle = c.red
  g.ctx.fillRect(mx - 30, cy - 10, 30, 20)
  g.ctx.fillStyle = c.faint
  g.ctx.fillRect(mx, cy - 10, 30, 20)
  text(g, 'N', mx - 15, cy + 5, { color: '#fff', bold: true, align: 'center' })
  text(g, 'S', mx + 15, cy + 5, { color: c.fg, bold: true, align: 'center' })
  // Graferna
  const box1 = { x: 40, y: h * 0.52, w: w - 60, h: h * 0.18 }
  const box2 = { x: 40, y: h * 0.76, w: w - 60, h: h * 0.2 }
  const A = axes(g, box1, [0, cyc], [0, 1.1], { x: 't', y: 'Φ' })
  const Bx = axes(g, box2, [0, cyc], [-1.5, 1.5], { x: 't', y: 'u' })
  const posAt = (q: number) => (q < 1 ? 0 : q < 1 + dur ? travel((q - 1) / dur) : q < 4 ? 1 : q < 4 + dur ? 1 - travel((q - 4) / dur) : 0)
  const ptsF: [number, number][] = []
  const ptsU: [number, number][] = []
  const dt = 0.02
  for (let q = 0; q <= s; q += dt) {
    ptsF.push([A.px(q), A.py(flux(posAt(q)))])
    const dphi = (flux(posAt(q + dt)) - flux(posAt(q))) / dt
    ptsU.push([Bx.px(q), Bx.py(clamp(-dphi * 1.6, -1.5, 1.5))])
  }
  line(g, ptsF, c.accent, 2.2)
  line(g, ptsU, c.blue, 2.2)
  text(g, 'flöde genom spolen', box1.x + box1.w, box1.y + 12, { color: c.accent, size: 11, align: 'right' })
  text(g, 'inducerad spänning', box2.x + box2.w, box2.y + 12, { color: c.blue, size: 11, align: 'right' })
}

// ---------------- Generatorn ----------------
export const f3Generator: AnimSpec = {
  aspect: 0.6,
  mobileAspect: 0.95,
  speed: 1,
  sliders: [
    { key: 'f', label: 'Varvtal f', min: 0.1, max: 1, step: 0.05, value: 0.3, unit: 'varv/s', digits: 2 },
    { key: 'N', label: 'Antal varv N', min: 1, max: 200, step: 1, value: 100, digits: 0 },
    { key: 'B', label: 'Flödestäthet B', min: 0.1, max: 1, step: 0.05, value: 0.5, unit: 'T', digits: 2 },
  ],
  readout: (p) => {
    const om = 2 * Math.PI * n(p, 'f')
    const A = 0.01
    const uhat = n(p, 'N') * n(p, 'B') * A * om
    return [`Φ = BA cos ωt,  A = 100 cm²`, `û = NBAω = ${sig(uhat, 3)} V`, `U = û/√2 = ${sig(uhat / Math.SQRT2, 3)} V`]
  },
  draw(g, p, t) {
    const { c, w, h } = g
    const om = 2 * Math.PI * n(p, 'f')
    const ang = om * t
    // Polerna och slingan sedd från sidan
    const cx = w * 0.2
    const cy = h * 0.5
    g.ctx.fillStyle = c.red
    g.ctx.fillRect(cx - 60, 10, 120, 26)
    g.ctx.fillStyle = c.faint
    g.ctx.fillRect(cx - 60, h - 36, 120, 26)
    text(g, 'N', cx, 29, { color: '#fff', bold: true, align: 'center' })
    text(g, 'S', cx, h - 17, { color: c.fg, bold: true, align: 'center' })
    for (let i = -2; i <= 2; i++) arrow(g, cx + i * 22, 42, cx + i * 22, h - 42, c.faint, 1)
    const L = 46
    const dx = L * Math.cos(ang)
    const dy = L * Math.sin(ang) * 0.85
    line(g, [[cx - dx, cy + dy], [cx + dx, cy - dy]], '#c8803a', 5)
    dot(g, cx, cy, 3, c.fg)
    // Graferna
    const box = { x: w * 0.42, y: 16, w: w * 0.54, h: h - 40 }
    const T = 1 / n(p, 'f')
    const span = 2 * T
    const A = axes(g, box, [0, span], [-1.25, 1.25], { x: 't', y: '' })
    const tt = t % span
    const ptsF: [number, number][] = []
    const ptsU: [number, number][] = []
    for (let i = 0; i <= 200; i++) {
      const s = (span * i) / 200
      ptsF.push([A.px(s), A.py(Math.cos(om * s))])
      ptsU.push([A.px(s), A.py(Math.sin(om * s))])
    }
    line(g, ptsF, c.faint, 1.3)
    line(g, ptsU, c.faint, 1.3)
    line(g, ptsF.slice(0, Math.round((tt / span) * 200) + 1), c.accent, 2.4)
    line(g, ptsU.slice(0, Math.round((tt / span) * 200) + 1), c.blue, 2.4)
    dot(g, A.px(tt), A.py(Math.cos(om * tt)), 5, c.accent)
    dot(g, A.px(tt), A.py(Math.sin(om * tt)), 5, c.blue)
    text(g, 'Φ (flöde)', box.x + 6, box.y + 12, { color: c.accent, size: 12 })
    text(g, 'u (spänning)', box.x + 80, box.y + 12, { color: c.blue, size: 12 })
    text(g, 'u = 0 när flödet är störst – u störst när flödet ändras snabbast', box.x, h - 6, { color: c.dim, size: 11 })
  },
}

// ---------------- Växelström i resistor, spole och kondensator ----------------
export const f3Ac: AnimSpec = {
  aspect: 0.55,
  mobileAspect: 0.9,
  speed: 0.5,
  sliders: [{ key: 'f', label: 'Frekvens f', min: 10, max: 500, step: 10, value: 50, unit: 'Hz', digits: 0 }],
  choices: [
    {
      key: 'comp',
      label: 'Komponent',
      value: 'L',
      options: [
        { value: 'R', label: 'Resistor 100 Ω' },
        { value: 'L', label: 'Spole 0,30 H' },
        { value: 'C', label: 'Kondensator 30 µF' },
      ],
    },
  ],
  readout: (p) => {
    const om = 2 * Math.PI * n(p, 'f')
    const comp = String(p.comp)
    const X = comp === 'R' ? 100 : comp === 'L' ? om * 0.3 : 1 / (om * 30e-6)
    const I = 10 / X
    const name = comp === 'R' ? 'R = 100 Ω' : comp === 'L' ? `X_L = ωL = ${sig(X, 3)} Ω` : `X_C = 1/(ωC) = ${sig(X, 3)} Ω`
    const phase = comp === 'R' ? 'Ström och spänning i fas.' : comp === 'L' ? 'Spänningen ligger π/2 FÖRE strömmen.' : 'Spänningen ligger π/2 EFTER strömmen.'
    return [name, `I = U/X = 10 V / ${sig(X, 3)} Ω = ${sig(I * 1000, 3)} mA`, phase]
  },
  draw(g, p, t) {
    const { c, w, h } = g
    const comp = String(p.comp)
    const shift = comp === 'R' ? 0 : comp === 'L' ? Math.PI / 2 : -Math.PI / 2
    const box = { x: 40, y: 18, w: w - 60, h: h - 50 }
    const A = axes(g, box, [0, 4 * Math.PI], [-1.3, 1.3], { x: 'ωt', y: '' })
    const ph = t * 2
    const ptsI: [number, number][] = []
    const ptsU: [number, number][] = []
    for (let i = 0; i <= 240; i++) {
      const x = (4 * Math.PI * i) / 240
      ptsI.push([A.px(x), A.py(0.75 * Math.sin(x - ph))])
      ptsU.push([A.px(x), A.py(1.15 * Math.sin(x - ph + shift))])
    }
    line(g, ptsU, c.red, 2.4)
    line(g, ptsI, c.blue, 2.4)
    for (let k = 1; k <= 4; k++) text(g, `${k === 1 ? '' : k}π`, A.px(k * Math.PI), A.py(0) + 15, { color: c.dim, size: 11, align: 'center' })
    text(g, 'spänning u', box.x + 6, box.y + 10, { color: c.red, size: 12 })
    text(g, 'ström i', box.x + 90, box.y + 10, { color: c.blue, size: 12 })
  },
}

// ---------------- Elektromagnetisk svängningskrets ----------------
export const f3Lc: AnimSpec = {
  aspect: 0.55,
  mobileAspect: 0.9,
  speed: 1,
  sliders: [
    { key: 'L', label: 'Induktans L', min: 1, max: 100, step: 1, value: 20, unit: 'mH', digits: 0 },
    { key: 'C', label: 'Kapacitans C', min: 1, max: 100, step: 1, value: 10, unit: 'µF', digits: 0 },
    TEMPO,
  ],
  readout: (p) => {
    const LC = n(p, 'L') * 1e-3 * n(p, 'C') * 1e-6
    return [`f = 1/(2π√(LC)) = ${sig(1 / (2 * Math.PI * Math.sqrt(LC)), 3)} Hz`, 'Animationen är kraftigt nedsaktad.']
  },
  draw(g, p, t) {
    const { c, w, h } = g
    const LC = n(p, 'L') * 1e-3 * n(p, 'C') * 1e-6
    const f = 1 / (2 * Math.PI * Math.sqrt(LC))
    // Visa en period på ungefär 1–4 s beroende på frekvensen.
    const vis = clamp(0.25 * Math.sqrt(f / 100), 0.15, 1)
    const ph = 2 * Math.PI * vis * t
    const q = Math.cos(ph)
    const i = -Math.sin(ph)
    // Kretsen
    const x1 = w * 0.12
    const x2 = w * 0.52
    const y1 = h * 0.2
    const y2 = h * 0.8
    const cy = (y1 + y2) / 2
    // Ledningarna, med glapp där kondensatorn (vänster) och spolen (höger) sitter
    line(g, [[x1, cy - 8], [x1, y1], [x2, y1], [x2, cy - 49]], c.dim, 2)
    line(g, [[x2, cy + 49], [x2, y2], [x1, y2], [x1, cy + 8]], c.dim, 2)
    // Kondensatorn till vänster
    line(g, [[x1 - 22, cy - 8], [x1 + 22, cy - 8]], c.fg, 3)
    line(g, [[x1 - 22, cy + 8], [x1 + 22, cy + 8]], c.fg, 3)
    const k = Math.round(Math.abs(q) * 4)
    for (let j = 0; j < k; j++) {
      const xx = x1 - 15 + j * 10
      text(g, q > 0 ? '+' : '−', xx, cy - 14, { color: q > 0 ? c.red : c.blue, bold: true, align: 'center', size: 12 })
      text(g, q > 0 ? '−' : '+', xx, cy + 24, { color: q > 0 ? c.blue : c.red, bold: true, align: 'center', size: 12 })
    }
    // Spolen till höger
    for (let j = 0; j < 6; j++) {
      const yy = cy - 40 + j * 16
      g.ctx.strokeStyle = '#c8803a'
      g.ctx.lineWidth = 3
      g.ctx.beginPath()
      g.ctx.arc(x2, yy, 9, -Math.PI / 2, Math.PI / 2)
      g.ctx.stroke()
    }
    // Strömpil
    if (Math.abs(i) > 0.08) {
      const len = 30 * Math.abs(i)
      const dir = i > 0 ? 1 : -1
      arrow(g, (x1 + x2) / 2 - (dir * len) / 2, y1, (x1 + x2) / 2 + (dir * len) / 2, y1, c.green, 2.6)
    }
    // Energistaplar
    const bx = w * 0.66
    const bh = h * 0.6
    const by = h * 0.82
    const eE = q * q
    const eB = i * i
    g.ctx.fillStyle = c.accent
    g.ctx.fillRect(bx, by - bh * eE, 40, bh * eE)
    g.ctx.fillStyle = c.blue
    g.ctx.fillRect(bx + 70, by - bh * eB, 40, bh * eB)
    line(g, [[bx - 6, by], [bx + 116, by]], c.dim, 1.4)
    text(g, 'elektrisk', bx + 20, by + 16, { color: c.accent, size: 11, align: 'center' })
    text(g, 'energi (C)', bx + 20, by + 29, { color: c.accent, size: 11, align: 'center' })
    text(g, 'magnetisk', bx + 90, by + 16, { color: c.blue, size: 11, align: 'center' })
    text(g, 'energi (L)', bx + 90, by + 29, { color: c.blue, size: 11, align: 'center' })
  },
}

// ---------------- Transformatorn ----------------
export const f3Transformer: AnimSpec = {
  aspect: 0.55,
  mobileAspect: 0.85,
  still: true,
  sliders: [
    { key: 'U1', label: 'Primärspänning U₁', min: 10, max: 400, step: 10, value: 230, unit: 'V', digits: 0 },
    { key: 'N1', label: 'Varv på primärspolen N₁', min: 50, max: 2000, step: 50, value: 1000, digits: 0 },
    { key: 'N2', label: 'Varv på sekundärspolen N₂', min: 10, max: 2000, step: 10, value: 50, digits: 0 },
  ],
  readout: (p) => {
    const r = n(p, 'N2') / n(p, 'N1')
    const U2 = n(p, 'U1') * r
    return [`U₂ = U₁ · N₂/N₁ = ${sig(U2, 3)} V`, `I₂/I₁ = N₁/N₂ = ${sig(1 / r, 3)}`, r < 1 ? 'Nertransformering: lägre spänning, större ström.' : r > 1 ? 'Upptransformering: högre spänning, mindre ström.' : 'Lika många varv: samma spänning.']
  },
  draw(g, p) {
    const { c, w, h } = g
    const cx = w * 0.45
    const cw = w * 0.42
    const ch = h * 0.7
    const x1 = cx - cw / 2
    const y1 = h * 0.12
    g.ctx.fillStyle = c.faint
    g.ctx.fillRect(x1, y1, cw, ch)
    g.ctx.clearRect(x1 + 26, y1 + 26, cw - 52, ch - 52)
    const coil = (x: number, turns: number, color: string) => {
      const k = clamp(Math.round(turns / 60), 2, 26)
      for (let j = 0; j < k; j++) {
        const yy = y1 + 30 + ((ch - 60) * j) / Math.max(1, k - 1)
        line(g, [[x - 22, yy + 4], [x + 22, yy - 4]], color, 3)
      }
    }
    coil(x1 + 13, n(p, 'N1'), '#c8803a')
    coil(x1 + cw - 13, n(p, 'N2'), '#c8803a')
    text(g, `N₁ = ${n(p, 'N1')}`, x1 - 30, y1 + ch / 2 - 10, { color: c.fg, align: 'right', size: 12 })
    text(g, `U₁ = ${n(p, 'U1')} V`, x1 - 30, y1 + ch / 2 + 8, { color: c.dim, align: 'right', size: 12 })
    const U2 = (n(p, 'U1') * n(p, 'N2')) / n(p, 'N1')
    text(g, `N₂ = ${n(p, 'N2')}`, x1 + cw + 30, y1 + ch / 2 - 10, { color: c.fg, size: 12 })
    text(g, `U₂ = ${sig(U2, 3)} V`, x1 + cw + 30, y1 + ch / 2 + 8, { color: c.accent, size: 12, bold: true })
    text(g, 'järnkärna', cx, y1 + ch + 18, { color: c.dim, align: 'center', size: 12 })
  },
}
