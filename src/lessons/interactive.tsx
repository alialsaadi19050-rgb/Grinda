// Övningar i genomgångarna utöver testfrågorna: en svår uppgift steg för steg (med nivå E, C
// eller A, ett fullständigt svar och hur det bedöms), sätt i ordning, hitta felet, para ihop och
// samma fråga på tre nivåer.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Answer, Grade, LessonBlock } from '../content/types.ts'
import { checkAnswer, type CheckStatus } from '../check/check.ts'
import { MathInput, type MathInputHandle } from '../check/MathInput.tsx'
import { inputKind } from '../exercise/AnswerPanel.tsx'
import { MathSpan, MathText } from '../ui/MathText.tsx'
import { Figures } from '../ui/Figure.tsx'
import { Check, Lightbulb } from '../design/icons.tsx'
import { updateSettings, useSettings } from '../settings/settings.ts'

type B<T extends LessonBlock['type']> = Extract<LessonBlock, { type: T }>

const GRADE_TITLE: Record<Grade, string> = {
  E: 'E-nivå: använda en metod du lärt dig',
  C: 'C-nivå: flera steg eller en metod du själv måste välja',
  A: 'A-nivå: generalisera, bevisa, motivera eller lösa ett nytt problem',
}

export function GradeBadge({ level }: { level: Grade }) {
  return (
    <span className={`ls-grade g-${level}`} title={GRADE_TITLE[level]}>
      {level}
    </span>
  )
}

function Solved() {
  return (
    <span className="ls-check-ok">
      <Check size={14} strokeWidth={3} /> Klarad
    </span>
  )
}

/** Svarsfältet med samma rättning som uppgifterna. `tools` hamnar bredvid knappen för mattefältet. */
export function AnswerBox({ answer, onCorrect, tools }: { answer: Answer; onCorrect: () => void; tools?: ReactNode }) {
  const settings = useSettings()
  const kind = inputKind(answer)
  const field = useRef<MathInputHandle>(null)
  const [result, setResult] = useState<{ status: CheckStatus; message: string; hint?: string } | null>(null)
  const mode = kind.mode === 'math' && settings.inputMode === 'text' ? 'text' : kind.mode === 'math' ? 'math' : 'text'

  const submit = (raw?: string) => {
    const r = checkAnswer(answer, raw ?? field.current?.plain() ?? '')
    setResult(r)
    if (r.status === 'correct') onCorrect()
  }

  return (
    <>
      {answer.type === 'choice' ? (
        <div className="ex-choices">
          {answer.options.map((o) => (
            <button key={o} className="ex-check" onClick={() => submit(o)}>
              <MathSpan text={o} />
            </button>
          ))}
        </div>
      ) : (
        <div className="ex-input-row">
          <div className="ex-input">
            <MathInput ref={field} mode={mode} label="Ditt svar" placeholder={kind.placeholder} symbols={kind.symbols} onEnter={() => submit()} onInput={() => result?.status === 'invalid' && setResult(null)} />
            {answer.type === 'number' && answer.noun && <span className="ex-unit">{answer.noun}</span>}
          </div>
          <button className="ex-check" onClick={() => submit()}>
            Kontrollera
          </button>
        </div>
      )}
      {result && <p className={`ex-msg ${result.status}`}>{result.status === 'correct' ? 'Rätt!' : result.message}</p>}
      {result?.hint && result.status !== 'correct' && <p className="ex-msg tip">{result.hint}</p>}
      <div className="ex-field-tools">
        {kind.mode === 'math' && (
          <button onClick={() => updateSettings({ inputMode: settings.inputMode === 'text' ? 'math' : 'text' })}>{settings.inputMode === 'text' ? 'Mattefält' : 'Vanlig text'}</button>
        )}
        {tools}
      </div>
    </>
  )
}

/** Samma ordning varje gång för samma text, men aldrig den rätta ordningen. */
function shuffled(count: number, seed: string): number[] {
  let h = 2166136261
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  let s = h >>> 0
  const rnd = () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const a = [...Array(count).keys()]
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  if (count > 1 && a.every((x, i) => x === i)) a.push(a.shift()!)
  return a
}

/* ---------------- Uppgift steg för steg ---------------- */

type StepState = 'open' | 'correct' | 'shown' | 'thought'

export function ProblemBlock({ block: b, solved, onSolved, exerciseLabel }: { block: B<'problem'>; solved: boolean; onSolved: () => void; exerciseLabel: (id: string) => string | null }) {
  const [started, setStarted] = useState(false)
  const [state, setState] = useState<StepState[]>(() => b.steps.map(() => 'open'))
  const [hint, setHint] = useState(-1)
  const [ticks, setTicks] = useState<boolean[]>([])
  const at = state.indexOf('open')
  const done = at === -1
  const current = useRef<HTMLLIElement>(null)
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!started) return
    ;(done ? end : current).current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [at, started, done])
  useEffect(() => {
    if (started && done) onSolved()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, done])

  const finish = (i: number, how: StepState) => {
    setHint(-1)
    setState((s) => s.map((x, j) => (j === i ? how : x)))
  }
  const restart = () => {
    setState(b.steps.map(() => 'open'))
    setTicks([])
    setStarted(true)
  }

  const graded = b.steps.filter((s) => s.answer).length
  const own = state.filter((s) => s === 'correct').length
  const kind = b.level === 'A' ? 'A-uppgift' : b.level === 'C' ? 'C-uppgift' : 'E-uppgift'
  const points = (['E', 'C', 'A'] as Grade[])
    .map((g) => {
      const all = (b.rubric ?? []).map((r, i) => ({ r, i })).filter(({ r }) => r.level === g)
      return all.length ? `${g}: ${all.filter(({ i }) => ticks[i]).length} av ${all.length}` : null
    })
    .filter(Boolean)

  return (
    <section className={`ls-problem g-${b.level} ${solved ? 'solved' : ''}`}>
      <header>
        <GradeBadge level={b.level} />
        <span className="ls-label">{kind} · steg för steg</span>
        {solved && <Solved />}
      </header>
      <h3>{b.title}</h3>
      <MathText className="ls-prompt" text={b.prompt} />
      <Figures figures={b.figures} />
      {b.why && (
        <details className="ls-why">
          <summary>Varför är det här en {kind}?</summary>
          <MathText text={b.why} />
        </details>
      )}

      {!started ? (
        <div className="ls-problem-start">
          <p>Försök själv först, med papper och penna. Kör du fast tar du ett steg i taget – varje steg rättas.</p>
          <button className="ls-btn small" onClick={() => setStarted(true)}>
            Lös steg för steg
          </button>
        </div>
      ) : (
        <ol className="ls-psteps">
          {b.steps.map((s, i) => {
            if (!done && i > at) return null
            const open = state[i] === 'open'
            return (
              <li key={i} ref={i === at ? current : undefined} className={state[i]}>
                <span className="ls-pstep-no" aria-hidden="true">
                  {state[i] === 'correct' ? <Check size={14} strokeWidth={3} /> : i + 1}
                </span>
                <div className="ls-pstep-body">
                  <MathText className="ls-pask" text={s.ask} />
                  {open && s.answer && (
                    <AnswerBox
                      key={`a${i}`}
                      answer={s.answer}
                      onCorrect={() => finish(i, 'correct')}
                      tools={
                        <>
                          {s.hint && (
                            <button onClick={() => setHint((h) => (h === i ? -1 : i))} aria-expanded={hint === i}>
                              <Lightbulb size={15} /> Ledtråd
                            </button>
                          )}
                          <button onClick={() => finish(i, 'shown')}>Visa steget</button>
                        </>
                      }
                    />
                  )}
                  {open && !s.answer && (
                    <div className="ls-pthink">
                      <span>Fundera själv en stund innan du tittar.</span>
                      {s.hint && (
                        <button className="ls-link" onClick={() => setHint((h) => (h === i ? -1 : i))} aria-expanded={hint === i}>
                          Ledtråd
                        </button>
                      )}
                      <button className="ls-btn small ghost" onClick={() => finish(i, 'thought')}>
                        Visa
                      </button>
                    </div>
                  )}
                  {open && hint === i && s.hint && <MathText className="ex-reveal hint" text={s.hint} />}
                  {!open && (
                    <div className="ls-pexplain">
                      {state[i] === 'shown' && <span className="ls-pshown">Visat</span>}
                      <MathText text={s.explain} />
                      <Figures figures={s.figures} />
                    </div>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      )}

      {started && done && (
        <div className="ls-problem-end" ref={end}>
          {graded > 0 && (
            <p className="ls-pscore">
              Du klarade {own} av {graded} steg på egen hand{own === graded ? ' – starkt!' : '. Gör om uppgiften om några dagar och se om du klarar fler.'}
            </p>
          )}
          {b.model && (
            <section className="ls-model">
              <span className="ls-label">Så här ser ett fullständigt svar ut</span>
              <MathText text={b.model} />
            </section>
          )}
          {b.rubric && (
            <section className="ls-rubric">
              <span className="ls-label">Så bedöms det – kryssa i det du själv hade med</span>
              <ul>
                {b.rubric.map((r, i) => (
                  <li key={i}>
                    <label>
                      <input type="checkbox" checked={!!ticks[i]} onChange={(e) => setTicks((t) => Object.assign([...t], { [i]: e.target.checked }))} />
                      <GradeBadge level={r.level} />
                      <MathSpan text={r.text} />
                    </label>
                  </li>
                ))}
              </ul>
              {ticks.some(Boolean) && <p className="ls-rubric-sum">Dina poäng: {points.join(' · ')}</p>}
            </section>
          )}
          <div className="ls-problem-actions">
            {b.practice
              ?.map((id) => ({ id, label: exerciseLabel(id) }))
              .filter((x) => x.label)
              .map((x) => (
                <a key={x.id} className="ls-btn small" href={`#/uppgift/${encodeURIComponent(x.id)}`}>
                  Prova {x.label} i boken
                </a>
              ))}
            <button className="ls-link" onClick={restart}>
              Gör om
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

/* ---------------- Sätt i ordning ---------------- */

export function OrderBlock({ block: b, solved, onSolved }: { block: B<'order'>; solved: boolean; onSolved: () => void }) {
  const order = useMemo(() => shuffled(b.items.length, b.prompt), [b])
  const [placed, setPlaced] = useState<number[]>([])
  const [wrong, setWrong] = useState<number | null>(null)
  const [misses, setMisses] = useState(0)
  const done = placed.length === b.items.length
  useEffect(() => {
    if (done) onSolved()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done])

  const pick = (i: number) => {
    if (i === placed.length) {
      setPlaced((p) => [...p, i])
      setWrong(null)
    } else {
      setWrong(i)
      setMisses((m) => m + 1)
    }
  }

  return (
    <section className={`ls-task ls-order ${done ? 'done' : ''}`}>
      <header>
        <span className="ls-label">Sätt i ordning</span>
        {b.title && <h3>{b.title}</h3>}
        {solved && <Solved />}
      </header>
      <MathText className="ls-prompt" text={b.prompt} />
      {placed.length > 0 && (
        <ol className="ls-order-done">
          {placed.map((i) => (
            <li key={i}>
              <MathSpan text={b.items[i]} />
            </li>
          ))}
        </ol>
      )}
      {!done && (
        <>
          <p className="ls-task-help">{placed.length === 0 ? 'Tryck på det som ska komma först.' : `Bra! Vad kommer sedan? (${placed.length} av ${b.items.length})`}</p>
          <div className="ls-pool">
            {order
              .filter((i) => !placed.includes(i))
              .map((i) => (
                <button key={`${i}-${wrong === i ? misses : 0}`} className={`ls-card ${wrong === i ? 'wrong' : ''}`} onClick={() => pick(i)}>
                  <MathSpan text={b.items[i]} />
                </button>
              ))}
          </div>
          {wrong !== null && <p className="ex-msg incorrect">Inte än – något annat måste komma före det.</p>}
        </>
      )}
      {done && (
        <>
          <p className="ex-msg correct">{misses ? `Rätt ordning! (${misses} fel på vägen)` : 'Rätt ordning på första försöket!'}</p>
          {b.explain && <MathText className="ex-reveal facit" text={b.explain} />}
          <button
            className="ls-link"
            onClick={() => {
              setPlaced([])
              setMisses(0)
            }}
          >
            Gör om
          </button>
        </>
      )}
    </section>
  )
}

/* ---------------- Hitta felet ---------------- */

export function SpotBlock({ block: b, solved, onSolved }: { block: B<'spot'>; solved: boolean; onSolved: () => void }) {
  const [tried, setTried] = useState<number[]>([])
  const [found, setFound] = useState(false)
  const [shown, setShown] = useState(false)
  const over = found || shown

  const pick = (i: number) => {
    if (over) return
    if (i === b.wrong) {
      setFound(true)
      onSolved()
    } else setTried((t) => (t.includes(i) ? t : [...t, i]))
  }

  return (
    <section className={`ls-task ls-spot ${found ? 'done' : ''}`}>
      <header>
        <span className="ls-label">Hitta felet</span>
        {b.title && <h3>{b.title}</h3>}
        {solved && <Solved />}
      </header>
      <MathText className="ls-prompt" text={b.prompt} />
      <ol className="ls-lines">
        {b.lines.map((l, i) => (
          <li key={i}>
            <button className={`ls-line ${over && i === b.wrong ? 'bad' : tried.includes(i) ? 'ok' : ''}`} onClick={() => pick(i)} disabled={over}>
              <span className="ls-line-no">{i + 1}</span>
              <MathSpan text={l} />
              {tried.includes(i) && <span className="ls-line-tag">stämmer</span>}
            </button>
          </li>
        ))}
      </ol>
      {!over && (
        <p className="ls-task-help">
          {tried.length ? 'Den raden stämmer. Leta vidare!' : 'Tryck på raden där det första felet görs.'}{' '}
          <button className="ls-link" onClick={() => setShown(true)}>
            Visa felet
          </button>
        </p>
      )}
      {over && (
        <>
          <p className={`ex-msg ${found ? 'correct' : 'info'}`}>{found ? `Rätt – felet görs på rad ${b.wrong + 1}!` : `Felet görs på rad ${b.wrong + 1}.`}</p>
          <MathText className="ex-reveal facit" text={b.explain} />
        </>
      )}
    </section>
  )
}

/* ---------------- Para ihop ---------------- */

export function MatchBlock({ block: b, solved, onSolved }: { block: B<'match'>; solved: boolean; onSolved: () => void }) {
  const right = useMemo(() => shuffled(b.pairs.length, `${b.prompt}→`), [b])
  const [sel, setSel] = useState<{ side: 'l' | 'r'; i: number } | null>(null)
  const [paired, setPaired] = useState<number[]>([])
  const [bad, setBad] = useState<{ l: number; r: number; n: number } | null>(null)
  const [misses, setMisses] = useState(0)
  const done = paired.length === b.pairs.length
  useEffect(() => {
    if (done) onSolved()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done])

  const choose = (side: 'l' | 'r', i: number) => {
    if (paired.includes(i)) return
    if (!sel || sel.side === side) {
      setSel(sel?.side === side && sel.i === i ? null : { side, i })
      return
    }
    const l = side === 'l' ? i : sel.i
    const r = side === 'r' ? i : sel.i
    setSel(null)
    if (l === r) {
      setPaired((p) => [...p, l])
      setBad(null)
    } else {
      setBad({ l, r, n: misses + 1 })
      setMisses((m) => m + 1)
    }
  }
  const cls = (side: 'l' | 'r', i: number) => {
    const no = paired.indexOf(i)
    if (no >= 0) return `ls-card paired p${no % 6}`
    if (sel?.side === side && sel.i === i) return 'ls-card picked'
    if (bad && (side === 'l' ? bad.l : bad.r) === i) return 'ls-card wrong'
    return 'ls-card'
  }
  const badge = (i: number) => (paired.includes(i) ? <span className="ls-pair-no">{paired.indexOf(i) + 1}</span> : null)

  return (
    <section className={`ls-task ls-match ${done ? 'done' : ''}`}>
      <header>
        <span className="ls-label">Para ihop</span>
        {b.title && <h3>{b.title}</h3>}
        {solved && <Solved />}
      </header>
      <MathText className="ls-prompt" text={b.prompt} />
      <div className="ls-match-cols">
        <div>
          {b.pairs.map((p, i) => (
            <button key={`l${i}-${bad?.l === i ? bad.n : 0}`} className={cls('l', i)} onClick={() => choose('l', i)} aria-pressed={sel?.side === 'l' && sel.i === i}>
              {badge(i)}
              {p.figure && <Figures figures={[p.figure]} />}
              {p.left && <MathSpan text={p.left} />}
            </button>
          ))}
        </div>
        <div>
          {right.map((i) => (
            <button key={`r${i}-${bad?.r === i ? bad.n : 0}`} className={cls('r', i)} onClick={() => choose('r', i)} aria-pressed={sel?.side === 'r' && sel.i === i}>
              {badge(i)}
              <MathSpan text={b.pairs[i].right} />
            </button>
          ))}
        </div>
      </div>
      {!done && <p className="ls-task-help">{bad ? 'De två hör inte ihop. Försök igen!' : sel ? 'Tryck på det som hör ihop med det du valde.' : 'Tryck på en sak i vänster kolumn och sedan på det som hör ihop med den.'}</p>}
      {done && (
        <>
          <p className="ex-msg correct">{misses ? `Alla par klara! (${misses} fel på vägen)` : 'Alla par rätt på första försöket!'}</p>
          {b.explain && <MathText className="ex-reveal facit" text={b.explain} />}
          <button
            className="ls-link"
            onClick={() => {
              setPaired([])
              setMisses(0)
              setBad(null)
            }}
          >
            Gör om
          </button>
        </>
      )}
    </section>
  )
}

/* ---------------- Samma fråga på tre nivåer ---------------- */

export function LadderBlock({ block: b }: { block: B<'ladder'> }) {
  const [open, setOpen] = useState<number[]>([])
  return (
    <section className="ls-ladder">
      <header>
        <span className="ls-label">Samma område – tre nivåer</span>
        <h3>{b.title}</h3>
      </header>
      <ol>
        {b.rungs.map((r, i) => (
          <li key={i} className={`g-${r.level}`}>
            <div className="ls-rung-head">
              <GradeBadge level={r.level} />
              <MathText text={r.prompt} />
            </div>
            {open.includes(i) ? (
              <div className="ls-rung-body">
                <MathText className="ls-rung-answer" text={r.answer} />
                <div className="ls-rung-note">
                  <b>Därför är det {r.level}-nivå:</b>
                  <MathText text={r.note} />
                </div>
              </div>
            ) : (
              <button className="ls-link" onClick={() => setOpen((o) => [...o, i])}>
                Visa lösningen och vad som gör den till {r.level}-nivå
              </button>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}
