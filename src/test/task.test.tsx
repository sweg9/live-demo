import type { Mapping } from '../api/client'
import type { PlanItem, Situation } from '../api/proposed'
import { initialLive, type LiveState } from '../live/live'
import { taskRows } from '../live/task'
import type { Scene } from '../map/model'

const scene = {
  rooms: [{ room: 'Entry A', x: 40, y: 370, w: 218, h: 150 }],
  controls: [{ id: 'c1', label: 'Switch 1', kind: 'switch', at: { x: 229, y: 379 }, pressSpot: { x: 229, y: 428 }, room: 'Entry A', role: '', caution: false }],
} as unknown as Scene
const mappings = [{ mapping_id: 'm1', control_id: 'c1', device_id: 'd1', status: 'Verified' }] as Mapping[]
const item = (over: Partial<PlanItem>): PlanItem => ({
  device_id: 'd1', name: 'Ceiling light', room: 'Room A', mapping_id: 'm1', action: 'off', decision: 'act', confidence: 0.9,
  method: 'press', wireless: { channel: 'IR', result: 'failure' }, run_id: null, result: null, ...over,
} as PlanItem)
const sit = (i: PlanItem) => ({ situation_id: 's', plan: [i] }) as unknown as Situation

describe('Robot job rows', () => {
  it('FR-09, C-08: goes to the press spot of the Verified control, with the distance from the robot', () => {
    const [r] = taskRows(sit(item({})), initialLive, scene, mappings, { x: 229, y: 528 })
    expect(r.goTo).toEqual({ x: 229, y: 428 })
    expect(r.goToRoom).toBe('Entry A')
    expect(r.distanceCm).toBe(100)
    expect(r.manual).toBe('Press the wall switch once (turns it off)')
    expect(r.state).toBe('queued')
  })

  it('FR-07: no press when wireless worked', () => {
    const [r] = taskRows(sit(item({ method: 'wireless', wireless: { channel: 'WIFI', result: 'success' }, result: 'success' })), initialLive, scene, mappings, undefined)
    expect(r.manual).toBeNull()
    expect(r.state).toBe('wireless_done')
  })

  it('FR-11: the step of the press comes from the live run', () => {
    const live: LiveState = { ...initialLive, runs: { r1: { run_id: 'r1', device_id: 'd1', situation_id: 's', steps: [{ step: 'gate' } as never] } } }
    const [r] = taskRows(sit(item({ run_id: 'r1' })), live, scene, mappings, undefined)
    expect(r.state).toBe('working')
    expect(r.step).toBe(1)
  })
})
