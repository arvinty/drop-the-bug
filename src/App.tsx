import { useEffect, useRef, useState } from 'react'
import {
  demo,
  fresh,
  resolve,
  commandFor,
  queryText,
  tableOf,
  type Phase,
  type Run,
  type Level,
  type Resolution,
} from './engine'
import { fetchPublished, loadCreatureSprites } from './remote'
import { sound } from './sound'
import { celebrate, flight, reduced, trails } from './effects'
import { Relationships } from './Relationships'
import { mediaUrl } from './media'
import { Icon } from './Icon'
import './style.css'

const lessons = [
  'An evilllll virus has inflitrated your database!',
  'Lure it into the decoy db so you can kill it >:)',
  'The virus hates being selected, use an sql select below to attack it',
]
const practiceChoices = [401, 501, demo.turns[0].host]
const challenge = new URL('?challenge=drop-the-bug-v' + demo.version, location.href).href
const liveHint = 'Find the peeking virus and read its row.'
type Beat = 'idle' | 'hit' | 'miss' | 'flight' | 'snapping' | 'sealed' | 'falling' | 'clearing'
function Meter({
  label,
  value,
  max,
  tone,
}: {
  label: string
  value: number
  max: number
  tone: string
}) {
  return (
    <div
      className={'meter ' + tone}
      title={tone === 'mint' ? 'Five reads lead to the decoy' : 'Six corrupted rows end the run'}
    >
      <span>{label}</span>
      <div className="segments" aria-hidden="true">
        {Array.from({ length: max }, (_, i) => (
          <i className={i < value ? 'on' : ''} key={i} />
        ))}
      </div>
      <b>
        {value}
        <small> / {max}</small>
      </b>
      {tone === 'mint' && (
        <span className="meter-goal" aria-label="to the decoy">
          <Icon name="target" size={13} />
        </span>
      )}
    </div>
  )
}
function Creature({ pose }: { pose: string }) {
  return (
    <span className={'creature ' + pose} aria-hidden="true">
      <i
        className={
          'sprite ' +
          (pose === 'laugh'
            ? 'attack'
            : pose === 'hit'
              ? 'hurt'
              : pose === 'panic'
                ? 'walk'
                : pose === 'dying'
                  ? 'death'
                  : 'idle')
        }
      />
    </span>
  )
}
export default function App() {
  const nextLevel = useRef<Level>(demo)
  const [level, setLevel] = useState(demo)
  const [run, setRun] = useState(() => fresh(demo, 'intro')),
    current = useRef(run)
  const [beat, setBeat] = useState<Beat>('idle'),
    locked = useRef(false)
  const [target, setTarget] = useState<number>()
  const [upcoming, setUpcoming] = useState<Run>()
  const [impactRows, setImpactRows] = useState<number[]>([])
  const [guide, setGuide] = useState(0),
    [message, setMessage] = useState('Match the virus to a query below.')
  const [audio, setAudio] = useState(sound.enabled)
  const [share, setShare] = useState(false)
  const timers = useRef<number[]>([]),
    layer = useRef<HTMLDivElement>(null),
    help = useRef<HTMLDialogElement>(null)
  const result = useRef<HTMLHeadingElement>(null),
    deck = useRef<HTMLDivElement>(null)
  const phase = run.phase,
    ended = phase === 'won' || phase === 'lost',
    tutorial = phase === 'tutorial'
  const guided = tutorial
  const host = level.turns[run.turn]?.host ?? level.decoy
  const choices = upcoming?.choices ?? (tutorial ? practiceChoices : run.choices)
  const queryTurn = upcoming?.turn ?? run.turn
  const showDrop = phase === 'contained' || upcoming?.phase === 'contained'
  const refreshing = Boolean(upcoming) && !showDrop
  const showTableHint = (name: string) => phase === 'contained' && name === tableOf(level, host)
  const busy = beat !== 'idle'
  function commit(s: Run) {
    current.current = s
    setRun(s)
  }
  function later(fn: () => void, delay: number) {
    timers.current.push(window.setTimeout(fn, delay))
  }
  function cancel() {
    timers.current.forEach(clearTimeout)
    timers.current = []
    layer.current?.replaceChildren()
    locked.current = false
  }
  function reset(phase: Phase) {
    cancel()
    const l = nextLevel.current
    setLevel(l)
    commit(fresh(l, phase))
    setBeat('idle')
    setTarget(undefined)
    setUpcoming(undefined)
    setImpactRows([])
    setGuide(0)
    setShare(false)
    setMessage(liveHint)
  }
  function live() {
    reset('playing')
    later(() => deck.current?.focus({ preventScroll: true }), 0)
  }
  function replay() {
    sound.begin()
    live()
  }
  function practice() {
    if (locked.current || current.current.phase !== 'tutorial') return
    cancel()
    locked.current = true
    setMessage('Practice hit! Watch it flee.')
    setUpcoming(fresh(level))
    setTarget(level.turns[0].host)
    setBeat('hit')
    sound.scan(true)
    sound.voice(true)
    later(() => {
      setBeat('flight')
      if (layer.current) flight(layer.current, level.turns[0].host, level.turns[1].host)
    }, 280)
    later(live, reduced() ? 280 : 900)
  }
  function startTutorial() {
    help.current?.close()
    sound.begin()
    void sound.cue('confirm')
    reset('tutorial')
    window.scrollTo(0, 0)
    later(() => document.getElementById('tutorial-title')?.focus({ preventScroll: true }), 0)
    later(() => setGuide(1), 3000)
    later(() => setGuide(2), 6000)
    later(practice, 9050)
  }
  function finish(r: Resolution) {
    commit(r.next)
    setUpcoming(undefined)
    setImpactRows(r.kind === 'miss' ? r.to : [])
    setBeat('idle')
    setTarget(undefined)
    locked.current = false
    if (r.next.phase === 'contained') {
      setMessage('Virus contained. Use the final command to finish the hunt.')
      void sound.cue('lock')
    } else if (r.next.phase === 'lost') {
      setMessage('Six rows corrupted. The virus took over.')
      sound.quiet()
    } else if (r.kind === 'hit') {
      if (r.next.turn === 1)
        setMessage('Direct hit! Match the next filters to values in the table.')
      else if (r.next.turn === 3) setMessage('Direct hit! Follow inventory.order_id to orders.id.')
      else setMessage('Direct hit! Find its next hiding place.')
    } else if (r.kind === 'miss') setMessage('Empty read. Two rows corrupted. Look for the eyes.')
    else setMessage('Decoy dropped. Database clean.')
    if (r.next.phase === 'contained')
      later(
        () =>
          deck.current?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true }),
        0,
      )
  }
  function act(action: number | 'drop') {
    if (locked.current || help.current?.open) return
    if (current.current.phase === 'tutorial') {
      if (guide === 2 && action === level.turns[0].host) practice()
      return
    }
    const r = resolve(current.current, level, action)
    if (!r) return
    locked.current = true
    setTarget(r.target)
    setImpactRows([])
    const short = reduced()
    if (r.kind === 'drop') {
      sound.quiet()
      setBeat('snapping')
      setMessage('Closing the trap…')
      later(
        () => {
          setBeat('sealed')
          void sound.cue('lock')
        },
        short ? 60 : 230,
      )
      later(
        () => {
          setBeat('falling')
          if (layer.current) celebrate(layer.current, r.from)
          void sound.cue('victory')
        },
        short ? 140 : 690,
      )
      later(() => setBeat('clearing'), short ? 200 : 1120)
      later(() => finish(r), short ? 420 : 1580)
    } else {
      setUpcoming(r.next)
      sound.scan(r.kind === 'hit')
      setBeat(r.kind)
      setMessage(r.kind === 'hit' ? 'Direct hit!' : 'Empty scan…')
      later(
        () => {
          sound.voice(r.kind === 'hit')
        },
        short ? 10 : 100,
      )
      later(
        () => {
          if (r.kind === 'hit') {
            setBeat('flight')
            if (layer.current) flight(layer.current, r.from, r.to[0])
          } else if (layer.current) trails(layer.current, r.from, r.to)
        },
        short ? 75 : 300,
      )
      later(() => finish(r), short ? 210 : 865)
    }
  }
  useEffect(() => {
    let alive = true
    const spriteRequest = new AbortController()
    let releaseSprites: (() => void) | undefined
    void loadCreatureSprites(spriteRequest.signal).then((release) => {
      if (alive) releaseSprites = release
      else release?.()
    })
    void fetchPublished().then((l) => {
      if (l && alive) {
        nextLevel.current = l
        if (current.current.phase === 'intro') {
          setLevel(l)
          commit(fresh(l, 'intro'))
        }
      }
    })
    return () => {
      alive = false
      spriteRequest.abort()
      releaseSprites?.()
      cancel()
    }
  }, [])
  useEffect(() => {
    if (phase === 'won') window.scrollTo(0, 0)
    if (ended) result.current?.focus({ preventScroll: true })
  }, [ended, phase])
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || help.current?.open) return
      if ((phase === 'playing' || tutorial) && /^[123]$/.test(e.key)) {
        e.preventDefault()
        act(choices[Number(e.key) - 1])
      }
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  })
  async function shareLink(e: React.MouseEvent<HTMLAnchorElement>) {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault()
    try {
      await navigator.clipboard.writeText(challenge)
      setShare(true)
    } catch {
      window.prompt('Copy this challenge link', challenge)
    }
  }
  const soundButton = (
    <button className="sound" onClick={() => setAudio(sound.toggle())} aria-pressed={audio}>
      <Icon name={audio ? 'volume' : 'mute'} size={16} />
      <span>Sound {audio ? 'on' : 'off'}</span>
    </button>
  )
  const challengeLink = (
    <a href={challenge} onClick={shareLink}>
      <Icon name="share" size={14} />
      {share ? 'Challenge link copied' : 'Challenge a friend'}
    </a>
  )
  if (phase === 'intro') {
    return (
      <main className="landing">
        <h1 className="sr">Drop The Bug</h1>
        <img
          className="landing-art"
          src={mediaUrl('cover.png')}
          alt="A grinning green virus bursts through a database table"
          width={1672}
          height={941}
          fetchPriority="high"
        />
        <div className="landing-controls">
          <p>There is an evil bug in your database! Get him out of here!!</p>
          <button className="primary" onClick={startTutorial}>
            <Icon name="play" size={16} /> Start Game
          </button>
          {soundButton}
        </div>
      </main>
    )
  }
  if (phase === 'won') {
    return (
      <main className="victory-screen" aria-labelledby="victory-title" data-phase="won">
        <div className="victory-utilities">{soundButton}</div>
        <div className="victory-sparks" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="victory-panel">
          <img className="victory-star" src={mediaUrl('star.svg')} alt="" width={88} height={88} />
          <h1 id="victory-title" ref={result} tabIndex={-1}>
            VIRUS DELETED
          </h1>
          <p className="victory-message">Decoy dropped. Database clean.</p>
          <dl className="victory-score">
            <div>
              <dt>Missed {run.misses === 1 ? 'query' : 'queries'}</dt>
              <dd>{run.misses}</dd>
            </div>
            <div>
              <dt>Corrupted rows</dt>
              <dd>{run.misses * 2}</dd>
            </div>
          </dl>
          <button className="primary" onClick={replay}>
            <Icon name="play" size={16} /> Play again
          </button>
          <div className="victory-links">
            <button className="replayhelp" onClick={startTutorial}>
              Replay tutorial
            </button>
            {challengeLink}
          </div>
        </div>
      </main>
    )
  }
  return (
    <main data-lesson={guided ? guide : undefined}>
      <header className="topbar">
        <div className="brand">
          <span className="brandmark">
            <Icon name="cabinet" size={23} />
          </span>
          BYTECADE
          <span className="brand-divider" /> <span className="edition">DATABASE ARCADE</span>
        </div>
        <div className="utilities">
          {soundButton}
          <button
            className="help"
            aria-label="How to play"
            onClick={() => help.current?.showModal()}
          >
            ?
          </button>
        </div>
      </header>
      <section className="marquee" aria-labelledby="title">
        <div className="marquee-copy">
          <span className="eyebrow">
            <i /> SQL ARCADE <em>/</em> LEVEL 01
          </span>
          <h1 id="title">
            DROP THE <strong>BUG</strong>
          </h1>
          <p>Can you catch a bug with SQL?</p>
        </div>
        <span className="marquee-corner tl" />
        <span className="marquee-corner br" />
      </section>
      <section className={'cabinet ' + beat} aria-label="Game cabinet" data-phase={phase}>
        <div className="boardbar">
          <h2>
            <Icon name="database" size={19} /> Database board
          </h2>
          <div className="meters">
            <Meter label="Reads" value={run.turn} max={5} tone="mint" />
            <Meter label="Corruption" value={run.corrupted.length} max={6} tone="coral" />
          </div>
        </div>
        {guided && (
          <aside className="tutorial-popup" aria-label="Tutorial">
            <div>
              <span className="tutorial-kicker">Tutorial {guide + 1} / 3</span>
              <h3 id="tutorial-title" tabIndex={-1}>
                {lessons[guide]}
              </h3>
              {busy && <p>{message}</p>}
            </div>
            {tutorial && (
              <button className="skip-lesson" onClick={live}>
                Skip
              </button>
            )}
          </aside>
        )}
        <div className="boardwrap">
          <Relationships level={level} tables={run.tables} />
          <div className="board">
            {run.tables.map((t, index) => {
              const decoy = t.name === 'virus_decoy',
                inside = decoy && phase === 'contained'
              return (
                <div
                  key={t.name}
                  data-table={t.name}
                  className={
                    'socket ' +
                    (decoy ? 'hatch ' : '') +
                    (guided &&
                    (guide === 1
                      ? decoy
                      : (guide === 0 || busy) && t.rows.some((r) => r.id === host))
                      ? ' spotlight'
                      : '')
                  }
                >
                  {decoy && (
                    <span className="hatch-label" aria-hidden="true">
                      ▼ DISPOSAL HATCH ▼
                    </span>
                  )}
                  <article
                    className={
                      'tablecard tone' + index + (decoy ? ' decoy' : '') + (inside ? ' inside' : '')
                    }
                    aria-label={t.name + ' table'}
                  >
                    <div className="tabletitle">
                      <span className="tableicon">
                        <Icon name={decoy ? 'target' : 'table'} size={16} />
                      </span>
                      <h3 className={showTableHint(t.name) ? 'name-hint' : undefined}>{t.name}</h3>
                      <small>{decoy ? (inside ? 'VIRUS INSIDE' : '03 ROWS') : '03 ROWS'}</small>
                    </div>
                    <table aria-label={t.name}>
                      <thead>
                        <tr>
                          <th scope="col">
                            <span># </span>id
                          </th>
                          {t.columns.map((c, i) => (
                            <th scope="col" key={c} className={'col' + i}>
                              {c}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {t.rows.map((r) => {
                          const show = r.id === host,
                            damaged = beat !== 'clearing' && run.corrupted.includes(r.id)
                          return (
                            <tr
                              key={r.id}
                              data-row={r.id}
                              className={[
                                damaged ? 'damaged' : '',
                                impactRows.includes(r.id) ? 'corruption-impact' : '',
                                target === r.id && busy ? 'scanning' : '',
                                show ? 'hosting' : '',
                              ].join(' ')}
                            >
                              <th scope="row">{r.id}</th>
                              <td className="value">
                                {damaged ? (
                                  <strong className="corruption-label">CORRUPTED!</strong>
                                ) : (
                                  r.value
                                )}
                                <span data-anchor={r.id} className="anchor">
                                  {target === r.id && (beat === 'hit' || beat === 'flight') && (
                                    <span className="hit-callout" aria-hidden="true">
                                      Ouch!
                                    </span>
                                  )}
                                  {show && beat !== 'flight' && (
                                    <Creature
                                      pose={
                                        beat === 'hit'
                                          ? 'hit'
                                          : beat === 'miss' || phase === 'lost'
                                            ? 'laugh'
                                            : beat === 'sealed'
                                              ? 'dying'
                                              : inside
                                                ? 'panic'
                                                : 'peek'
                                      }
                                    />
                                  )}
                                </span>
                              </td>
                              <td className="statuscell">
                                {decoy && <i />}
                                {!damaged && r.status}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                    {decoy && (
                      <div className="trap-door">
                        <Icon name="lock" /> CONTAINED
                      </div>
                    )}
                  </article>
                </div>
              )
            })}
          </div>
          <div className="fx" ref={layer} aria-hidden="true" />
        </div>
        <div className={'resultline ' + (beat === 'miss' ? 'alert' : '')}>
          <span className="statusdot" />
          <span role="status" aria-live="polite">
            {guided ? <span className="sr">{message}</span> : message}
            <span className="sr">
              {(phase === 'playing' || tutorial || phase === 'contained') && !busy
                ? ' Eyes peek from ' + tableOf(level, host) + ', row ' + host + '.'
                : ''}
            </span>
          </span>
        </div>
      </section>
      <section className="deck" ref={deck} tabIndex={-1} aria-label="Command deck" aria-busy={busy}>
        <div className="deckhead">
          <h2>
            <Icon name="console" /> Command deck
          </h2>
          <span className={refreshing ? 'deck-updated' : undefined}>
            {refreshing
              ? 'NEW QUERIES'
              : busy
                ? 'RESOLVING COMMAND'
                : showDrop
                  ? 'FINAL COMMAND'
                  : ended
                    ? 'SESSION COMPLETE'
                    : 'SELECT A QUERY'}
          </span>
        </div>
        {ended ? (
          <div className={'result ' + phase}>
            <div>
              <h2 ref={result} tabIndex={-1}>
                DATABASE CORRUPTED
              </h2>
              <p>
                {run.misses} missed {run.misses === 1 ? 'query' : 'queries'} · {run.misses * 2}{' '}
                corrupted rows
              </p>
            </div>
            <button className="primary" onClick={replay}>
              <Icon name="play" size={15} />
              Retry
            </button>
            <button className="replayhelp" onClick={startTutorial}>
              Replay tutorial
            </button>
          </div>
        ) : showDrop ? (
          <button
            className={'dropbutton' + (upcoming ? ' command-arriving' : '')}
            disabled={busy}
            onClick={() => act('drop')}
          >
            <Icon name="drop" />
            DROP TABLE
          </button>
        ) : (
          <div className={'queries' + (refreshing ? ' refreshing' : '')}>
            {choices.map((id, i) => {
              const command = commandFor(level, queryTurn, id, upcoming?.corrupted ?? run.corrupted)
              const { lookup } = command
              return (
                <button
                  key={run.turn + '-' + id}
                  aria-label={queryText(command)}
                  disabled={
                    busy || run.spent.includes(id) || (tutorial && (guide !== 2 || id !== host))
                  }
                  className={
                    'query ' + (tutorial && !busy && guide === 2 && id === host ? 'practice' : '')
                  }
                  onClick={() => act(id)}
                >
                  <kbd>{i + 1}</kbd>
                  <code>
                    <span>
                      <b>SELECT</b> * <b>FROM</b> <em>{command.table}</em>
                    </span>
                    <span>
                      <b>WHERE</b> <strong>{command.predicate}</strong>
                      {!lookup && ';'}
                    </span>
                    {lookup && (
                      <span className="query-lookup">
                        <b>SELECT</b> {lookup.column} <b>FROM</b> <em>{lookup.table}</em>{' '}
                        <b>WHERE</b> id = <strong>{lookup.id}</strong>);
                      </span>
                    )}
                  </code>
                  {run.spent.includes(id) && <i className="spent">spent</i>}
                </button>
              )
            })}
          </div>
        )}
      </section>
      <footer>
        <span className="keyboard">
          <kbd>1</kbd>
          <kbd>2</kbd>
          <kbd>3</kbd> to run a query
        </span>
        {challengeLink}
      </footer>
      <dialog
        ref={help}
        onClick={(e) => {
          if (e.target === help.current) help.current?.close()
        }}
      >
        <h2>How to play</h2>
        <p>
          Look for the face peeking from a row. Read the SQL to work out which row it selects. Later
          queries use cell values or look up a row in another table. Use the buttons or keys 1, 2
          and 3.
        </p>
        <p>
          Five reads chase the virus into the amber decoy. Drop that table to win. Each miss
          corrupts two rows. Six corrupted rows end the run.
        </p>
        <button className="primary" onClick={() => help.current?.close()}>
          Got it
        </button>
      </dialog>
    </main>
  )
}
