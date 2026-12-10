import { mediaUrl } from './media'

export function preference(key: string) {
  try {
    return localStorage.getItem('dtb.' + key)
  } catch {
    return null
  }
}
export function remember(key: string, value: string) {
  try {
    localStorage.setItem('dtb.' + key, value)
  } catch {
    /* Private storage is optional. */
  }
}
type Cue = 'confirm' | 'scan' | 'error' | 'lock' | 'victory'
const music = new Audio(mediaUrl('curious.mp3'))
music.loop = true
music.preload = 'metadata'
let fallback: HTMLAudioElement | undefined
const files = new Map<Cue, Promise<ArrayBuffer | undefined>>()
for (const name of ['confirm', 'scan', 'error', 'lock', 'victory'] as Cue[]) {
  files.set(
    name,
    fetch(mediaUrl(name + (name === 'victory' ? '.mp3' : '.wav')))
      .then((r) => (r.ok ? r.arrayBuffer() : undefined))
      .catch(() => undefined),
  )
}
let ctx: AudioContext | undefined, master: GainNode, bed: GainNode
let enabled = preference('sound') !== 'off',
  started = false,
  ambient = true
if (typeof AudioContext === 'undefined') {
  for (const name of ['squeal', 'chuckle']) void fetch(mediaUrl(name + '.wav')).catch(() => {})
}
let duckTimer: number | undefined
let generation = 0
function mediaCue(name: Cue | 'squeal' | 'chuckle') {
  const el = (fallback ??= new Audio())
  const path = mediaUrl(name + (name === 'victory' ? '.mp3' : '.wav'))
  if (el.getAttribute('src') !== path) el.src = path
  el.volume = name === 'victory' ? 0.45 : 0.37
  if (el.currentTime > 0) el.currentTime = 0
  void el.play().catch(() => {})
}
const buffers = new Map<Cue, Promise<AudioBuffer | undefined>>()
const voices = new Set<AudioScheduledSourceNode>()
function track(node: AudioScheduledSourceNode) {
  voices.add(node)
  node.onended = () => {
    voices.delete(node)
    node.disconnect()
  }
}
function mix(value: number, speed = 0.06) {
  if (!ctx) {
    music.volume = value
    return
  }
  bed.gain.cancelScheduledValues(ctx.currentTime)
  bed.gain.setTargetAtTime(value, ctx.currentTime, speed)
}
export const sound = {
  get enabled() {
    return enabled
  },
  begin() {
    started = true
    ambient = true
    this.stopEffects()
    if (!enabled) return
    try {
      if (!ctx && typeof AudioContext !== 'undefined') {
        ctx = new AudioContext()
        master = ctx.createGain()
        master.connect(ctx.destination)
        bed = ctx.createGain()
        bed.gain.value = 0.14
        ctx.createMediaElementSource(music).connect(bed)
        bed.connect(master)
        for (const [id, file] of files) {
          buffers.set(
            id,
            file.then((bytes) => bytes && ctx!.decodeAudioData(bytes)).catch(() => undefined),
          )
        }
      }
      if (ctx) {
        master.gain.value = 1
        void ctx.resume().catch(() => {})
      }
      mix(0.14)
      void music.play().catch(() => {})
    } catch {
      /* Visual cues accompany every sound. */
    }
  },
  toggle() {
    enabled = !enabled
    remember('sound', enabled ? 'on' : 'off')
    if (!enabled) {
      if (ctx) master.gain.value = 0
      music.pause()
      this.stopEffects()
    } else if (started) {
      const wasAmbient = ambient
      this.begin()
      if (!wasAmbient) this.quiet()
    }
    return enabled
  },
  quiet() {
    ambient = false
    clearTimeout(duckTimer)
    mix(0, 0.045)
  },
  stopEffects() {
    generation++
    clearTimeout(duckTimer)
    fallback?.pause()
    for (const n of voices) {
      try {
        n.stop()
      } catch {
        /* ended */
      }
    }
    voices.clear()
  },
  scan(hit: boolean) {
    if (!enabled || !started) return
    if (ctx) void this.cue('scan')
    else mediaCue(hit ? 'squeal' : 'chuckle')
  },
  async cue(name: Cue) {
    if (!enabled || !started) return
    if (!ctx) {
      mediaCue(name)
      return
    }
    const token = generation
    const buffer = await buffers.get(name)
    if (!enabled || token !== generation) return
    if (!buffer) {
      mediaCue(name)
      return
    }
    const src = ctx.createBufferSource()
    src.buffer = buffer
    const vol = ctx.createGain()
    vol.gain.value = name === 'victory' ? 0.45 : 0.37
    src.connect(vol)
    vol.connect(master)
    track(src)
    src.start()
  },
  voice(hurt: boolean) {
    if (!enabled || !started) return
    mix(0.045)
    if (!ctx) {
      clearTimeout(duckTimer)
      if (ambient) duckTimer = window.setTimeout(() => mix(0.14), 440)
      return
    }
    if (!hurt) void this.cue('error')
    if (ambient) bed.gain.setTargetAtTime(0.14, ctx.currentTime + 0.44, 0.11)
    const notes = hurt
      ? [[0, 1100, 285, 0.22]]
      : [
          [0, 240, 138, 0.09],
          [0.12, 282, 155, 0.1],
          [0.25, 220, 96, 0.15],
        ]
    for (const [offset, from, to, length] of notes) {
      const osc = ctx.createOscillator(),
        env = ctx.createGain(),
        start = ctx.currentTime + offset
      osc.type = hurt ? 'triangle' : 'square'
      osc.frequency.setValueAtTime(from, start)
      osc.frequency.exponentialRampToValueAtTime(to, start + length)
      env.gain.setValueAtTime(0.001, start)
      env.gain.exponentialRampToValueAtTime(hurt ? 0.23 : 0.058, start + 0.013)
      env.gain.exponentialRampToValueAtTime(0.001, start + length)
      osc.connect(env)
      env.connect(master)
      track(osc)
      osc.start(start)
      osc.stop(start + length + 0.01)
    }
  },
}
