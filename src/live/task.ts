import type { Mapping } from '../api/client'
import type { PlanItem, Point, Situation } from '../api/proposed'
import type { MapControl, Scene } from '../map/model'
import { currentStep, type LiveState } from './live'
import { PRESS_TRACK } from './labels'

// The robot's job for one situation, device by device: where it goes (the press spot of the
// control in the Verified mapping, C-08), which control it works, and what it does by hand.
// Read from the situation, the live runs and the map only; nothing is guessed.

export type TaskState = 'waiting' | 'wireless_done' | 'not_acting' | 'queued' | 'working' | 'success' | 'failed'

export type TaskRow = {
  deviceId: string
  device: string
  room: string
  action: PlanItem['action']
  decision: PlanItem['decision']
  wireless: string
  control?: Pick<MapControl, 'id' | 'label' | 'kind' | 'room'>
  /** Where the robot stands to press, in map centimetres. */
  goTo?: Point
  goToRoom?: string
  /** Straight line from where the robot is now, in centimetres (not the path it drives). */
  distanceCm?: number
  /** What the robot does with its hand, in plain words; null when no press is needed. */
  manual: string | null
  state: TaskState
  /** Index in PRESS_TRACK of the step now (-1 before the robot starts). */
  step: number
  stepCount: number
}

const HAND: Record<MapControl['kind'], (action: string) => string> = {
  switch: (a) => `Press the wall switch once (turns it ${a})`,
  toggle: (a) => `Flip the toggle once (turns it ${a})`,
  power_strip: (a) => `Press the power strip's button once (turns it ${a})`,
}

const roomAt = (scene: Scene, p: Point) => scene.rooms.find((r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h)?.room

export function taskRows(situation: Situation, live: LiveState, scene: Scene | undefined, mappings: Mapping[], robotAt: Point | undefined): TaskRow[] {
  return situation.plan.map((item) => {
    const mapping = mappings.find((m) => m.mapping_id === item.mapping_id)
    const c = mapping && scene?.controls.find((x) => x.id === mapping.control_id)
    const goTo = c?.pressSpot
    const run = item.run_id ? live.runs[item.run_id] : undefined
    const now = run ? currentStep(run) : undefined
    const step = now ? PRESS_TRACK.indexOf(now as (typeof PRESS_TRACK)[number]) : -1
    const needsHand = item.method === 'press' || item.wireless.result === 'failure' || item.wireless.result === 'no_channel'
    const wirelessDone = item.wireless.result === 'success'

    let state: TaskState
    if (item.decision !== 'act' && !item.run_id) state = 'not_acting'
    else if (item.result === 'success') state = wirelessDone ? 'wireless_done' : 'success'
    else if (item.result) state = 'failed'
    else if (wirelessDone) state = 'wireless_done'
    else if (step >= 0) state = 'working'
    else if (needsHand) state = 'queued'
    else state = 'waiting'

    return {
      deviceId: item.device_id,
      device: item.name ?? item.device_id,
      room: item.room ?? '',
      action: item.action,
      decision: item.decision,
      wireless: item.wireless.channel ? `${item.wireless.channel} · ${item.wireless.result.replace('_', ' ')}` : 'no channel',
      control: c ? { id: c.id, label: c.label, kind: c.kind, room: c.room } : undefined,
      goTo,
      goToRoom: goTo && scene ? roomAt(scene, goTo) : undefined,
      distanceCm: goTo && robotAt ? Math.round(Math.hypot(goTo.x - robotAt.x, goTo.y - robotAt.y)) : undefined,
      manual: c && needsHand && !wirelessDone ? HAND[c.kind](item.action) : null,
      state,
      step: state === 'success' ? PRESS_TRACK.length - 1 : step,
      stepCount: PRESS_TRACK.length,
    }
  })
}
