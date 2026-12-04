import type { Point } from '../api/proposed'

// "You came home" for the video, as a fixed timeline. First the robot enters Room B and finds what
// is there one by one (the switch, the two power strips, the ceiling light), each appearing on the
// map when it is found. Then the situation: the air conditioner goes on over WIFI, the light has
// no wireless channel, so the robot connects, drives to the switch and presses it. Everything on
// screen is worked out from the time since Start, so a take repeats exactly. Positions are the
// scan's (src/mocks/layout.ts).

/** Only Room B was scanned for the video, with its switch and two power strips mapped. */
export const SHOWN_CONTROLS = ['ctl-bed-ceiling', 'ctl-bed-strip', 'ctl-bed-strip-2']
export const SHOWN_DEVICES = ['dev-ceiling-b', 'dev-aircon-b']
/** Room B's air conditioner: a WIFI device the hub knows; it shows on the map once the robot has it in view. */
export const AIRCON_ID = 'dev-aircon-b'

export type Found = 'switch' | 'strip1' | 'strip2' | 'light'
export const FOUND_ID: Record<Found, string> = { switch: 'ctl-bed-ceiling', strip1: 'ctl-bed-strip', strip2: 'ctl-bed-strip-2', light: 'dev-ceiling-b' }
export const FOUND_ORDER: Found[] = ['switch', 'strip1', 'strip2', 'light']

const DOCK: Point = { x: 350, y: 440 }
const DOOR: Point = { x: 445, y: 457 }

type Phase = { key: string; ms: number; path?: readonly Point[]; finds?: Found }

// Mapping follows the team's scan video (IMG_7944, 30 s) second by second: the room until 9 s, the
// switch recognised at 12 s, power strip 1 at 16 s, power strip 2 at 19 s, the air conditioner in
// view 19.5–23.5 s, the ceiling light at 26 s, the switch linked to the light at 28 s, mapping done
// at 30 s. The rest (back to the dock, the situation) comes after the video.
export const PHASES = [
  { key: 'enter', ms: 9000, path: [DOCK, DOOR, { x: 500, y: 470 }, { x: 515, y: 600 }, { x: 500, y: 470 }] },
  { key: 'find_switch', ms: 3500, finds: 'switch' },
  { key: 'find_strip1', ms: 4000, path: [{ x: 500, y: 470 }, { x: 515, y: 560 }, { x: 515, y: 607 }], finds: 'strip1' },
  { key: 'find_strip2', ms: 3000, path: [{ x: 515, y: 607 }, { x: 515, y: 671 }], finds: 'strip2' },
  { key: 'look', ms: 4000, path: [{ x: 515, y: 671 }, { x: 540, y: 600 }] },
  { key: 'find_light', ms: 3000, path: [{ x: 540, y: 600 }, { x: 515, y: 700 }], finds: 'light' },
  { key: 'link', ms: 3500, path: [{ x: 515, y: 700 }, { x: 500, y: 520 }] },
  { key: 'back', ms: 3000, path: [{ x: 500, y: 520 }, { x: 500, y: 460 }, DOOR, DOCK] },
  { key: 'alert', ms: 2500 },
  { key: 'plan', ms: 3000 },
  { key: 'wireless', ms: 3500 },
  { key: 'connect', ms: 3000 },
  { key: 'move', ms: 7000, path: [DOCK, DOOR, { x: 484, y: 457 }, { x: 484, y: 430 }] },
  { key: 'press', ms: 4000 },
  { key: 'done', ms: 0 },
] as const satisfies readonly Phase[]

export type PhaseKey = (typeof PHASES)[number]['key']
export const STORY_MS = PHASES.reduce((n, p) => n + p.ms, 0)
/** The robot's drive to the switch, for the route on the map. */
export const ROUTE: Point[] = [...(PHASES.find((p) => p.key === 'move') as Phase).path!]

const segLen = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)
export const routeLength = (r: readonly Point[]) => r.slice(1).reduce((n, p, i) => n + segLen(r[i], p), 0)

/** The point at a share 0..1 of the route's length. */
export function along(r: readonly Point[], share: number): Point {
  let left = Math.max(0, Math.min(1, share)) * routeLength(r)
  for (let i = 1; i < r.length; i++) {
    const d = segLen(r[i - 1], r[i])
    if (left <= d) {
      const k = d === 0 ? 0 : left / d
      return { x: Math.round(r[i - 1].x + (r[i].x - r[i - 1].x) * k), y: Math.round(r[i - 1].y + (r[i].y - r[i - 1].y) * k) }
    }
    left -= d
  }
  return r[r.length - 1]
}

/** For each point of the route, the share of the route's length driven when the robot is there. */
export const ROUTE_SHARES: number[] = ROUTE.map((_, i) => routeLength(ROUTE.slice(0, i + 1)) / routeLength(ROUTE))

const DRIVE = 0.6 // share of a finding phase spent driving; the rest is the recognition
const SEEN_AT = 0.85 // share of a finding phase when the item appears

export type StoryState = {
  t: number
  phase: PhaseKey
  index: number
  /** 0..1 inside the current phase. */
  progress: number
  found: Record<Found, boolean>
  mapped: boolean // the switch is linked to the light it runs
  scanning: boolean
  acOn: boolean
  lightOn: boolean
  robotAt: Point
  /** 0..1 along the drive to the switch. */
  travelled: number
  routeCm: number
  closed: boolean
}

export function storyAt(t: number): StoryState {
  let start = 0
  let index = PHASES.length - 1
  for (let i = 0; i < PHASES.length; i++) {
    if (PHASES[i].ms === 0 || t < start + PHASES[i].ms) {
      index = i
      break
    }
    start += PHASES[i].ms
  }
  const p: Phase = PHASES[index]
  const progress = p.ms ? Math.min(1, Math.max(0, (t - start) / p.ms)) : 1
  const at = (k: PhaseKey) => PHASES.findIndex((x) => x.key === k)
  const after = (k: PhaseKey) => index > at(k)
  const seen = (k: PhaseKey) => after(k) || (p.key === k && progress >= SEEN_AT)

  // Where the robot is: along the path of the current phase, else at the end of the last path.
  let robotAt = DOCK
  for (let i = 0; i <= index; i++) {
    const ph: Phase = PHASES[i]
    if (!ph.path) continue
    if (i < index) robotAt = ph.path[ph.path.length - 1]
    else robotAt = along(ph.path, ph.finds ? Math.min(1, progress / DRIVE) : progress)
  }

  const travelled = after('move') ? 1 : p.key === 'move' ? progress : 0
  return {
    t,
    phase: p.key as PhaseKey,
    index,
    progress,
    found: { switch: seen('find_switch'), strip1: seen('find_strip1'), strip2: seen('find_strip2'), light: seen('find_light') },
    mapped: after('link') || (p.key === 'link' && progress >= 0.43), // linked at 28 s of the video
    scanning: index < at('alert'),
    acOn: after('wireless') || (p.key === 'wireless' && progress >= 0.5),
    lightOn: after('press') || (p.key === 'press' && progress >= 0.7),
    robotAt,
    travelled,
    routeCm: Math.round(routeLength(ROUTE)),
    closed: p.key === 'done',
  }
}

/** How far the recognition itself is in a finding phase, 0..1 (0 while the robot still drives). */
export const recognising = (progress: number) => Math.max(0, Math.min(1, (progress - DRIVE) / (SEEN_AT - DRIVE)))

/** The robot's positions while it maps, every SAMPLE_MS up to time t: what it has seen so far. */
export const SAMPLE_MS = 250
export const MAPPING_MS = PHASES.slice(0, PHASES.findIndex((p) => p.key === 'alert')).reduce((n, p) => n + p.ms, 0)
export function visited(t: number): Point[] {
  const out: Point[] = []
  for (let at = 0; at <= Math.min(t, MAPPING_MS); at += SAMPLE_MS) out.push(storyAt(at).robotAt)
  return out
}

/** When the mapping is complete (30 s, the end of the scan video): the whole map shows from here. */
export const MAPPED_AT = PHASES.slice(0, PHASES.findIndex((p) => p.key === 'back')).reduce((n, p) => n + p.ms, 0)
