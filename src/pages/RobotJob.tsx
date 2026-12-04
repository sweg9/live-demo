import type { Situation } from '../api/proposed'
import { useLive } from '../live/LiveProvider'
import { visitsOf } from '../live/live'
import { PRESS_TRACK, STEP_LABEL } from '../live/labels'
import { taskRows, type TaskRow, type TaskState } from '../live/task'
import { MapView } from '../map/MapView'
import { deviceStops, robotPoint, visitStops } from '../map/model'
import { useScene } from '../map/useScene'

// For one situation: where the robot goes, which device and control, and what it does by hand.
// The map shows the robot, its stops and the device now worked on; the table gives the numbers.

const STATE: Record<TaskState, string> = {
  waiting: 'Waiting for wireless',
  wireless_done: 'Done over wireless',
  not_acting: 'Not acting',
  queued: 'Queued for the robot',
  working: 'Robot at work',
  success: 'Done by the robot',
  failed: 'Failed',
}

const KIND: Record<string, string> = { switch: 'Wall switch', toggle: 'Toggle', power_strip: 'Power strip' }

export function RobotJob({ situation }: { situation: Situation }) {
  const live = useLive()
  const map = useScene()
  const scene = map.scene
  const robotAt = scene ? robotPoint(scene, live.robot) : undefined
  const rows = taskRows(situation, live, scene, map.mappings, robotAt)
  const visits = visitsOf(live, situation.situation_id)
  const hand = rows.filter((r) => r.manual)
  const now = rows.find((r) => r.state === 'working') ?? hand.find((r) => r.state === 'queued')
  const route = scene ? (visits.length ? visitStops(scene, visits) : deviceStops(scene, map.mappings, hand.map((r) => r.deviceId))) : []

  return (
    <div className="job" aria-label="Robot job">
      <div className="job-map">
        {scene ? (
          <MapView scene={scene} robot={robotAt} route={route} selection={now ? { kind: 'device', id: now.deviceId } : null} label="Where the robot goes for this situation" />
        ) : (
          <p className="muted">{map.noMap ? 'The home map is not set up yet.' : 'Loading the map…'}</p>
        )}
      </div>
      <div className="job-list">
        <p className="job-sum mono">
          {rows.length} device{rows.length === 1 ? '' : 's'} · {hand.length} by hand · robot at {scene && robotAt ? `${roomAt(scene.rooms, robotAt) ?? 'dock'} (${robotAt.x}, ${robotAt.y})` : '—'}
        </p>
        <ol className="job-rows">
          {rows.map((r) => <Row key={r.deviceId} row={r} current={r === now} />)}
        </ol>
      </div>
    </div>
  )
}

function Row({ row: r, current }: { row: TaskRow; current: boolean }) {
  return (
    <li className={`job-row s-${r.state}${current ? ' now' : ''}`}>
      <div className="job-head">
        <strong>{r.device}</strong>
        <span className="muted small">{r.room}</span>
        <span className={`job-state s-${r.state}`}>{STATE[r.state]}</span>
      </div>
      <dl className="job-facts">
        <dt>Turn</dt><dd>{r.action} · {r.decision}</dd>
        <dt>Wireless</dt><dd className="mono">{r.wireless}</dd>
        <dt>Control</dt><dd>{r.control ? `${r.control.label} · ${KIND[r.control.kind]}${r.control.room ? ` · ${r.control.room}` : ''}` : 'Not on the map'}</dd>
        <dt>Go to</dt>
        <dd className="mono">{r.goTo ? `${r.goToRoom ?? ''} (${r.goTo.x}, ${r.goTo.y}) cm${r.distanceCm != null ? ` · ${(r.distanceCm / 100).toFixed(2)} m away` : ''}` : '—'}</dd>
        <dt>By hand</dt><dd>{r.manual ?? (r.state === 'wireless_done' ? 'Nothing: wireless worked' : r.state === 'not_acting' ? 'Nothing: waits for you' : '—')}</dd>
      </dl>
      {r.manual && <Progress row={r} />}
    </li>
  )
}

/** One segment per step of the press: move, gate, press, check, done. Plain, no animation. */
function Progress({ row: r }: { row: TaskRow }) {
  const label = r.step >= 0 ? STEP_LABEL[PRESS_TRACK[r.step]] : 'Not started'
  return (
    <div className="job-progress">
      <div className="seg" role="progressbar" aria-label={`${r.device}: press steps`} aria-valuemin={0} aria-valuemax={r.stepCount - 1} aria-valuenow={Math.max(r.step, 0)} aria-valuetext={label}>
        {PRESS_TRACK.map((s, i) => (
          <span key={s} className={i < r.step || r.state === 'success' ? 'past' : i === r.step ? (r.state === 'failed' ? 'bad' : 'now') : ''} title={STEP_LABEL[s]} />
        ))}
      </div>
      <span className="mono small">{Math.max(r.step, 0)}/{r.stepCount - 1} · {r.state === 'failed' ? 'Stopped' : label}</span>
    </div>
  )
}

const roomAt = (rooms: { room: string; x: number; y: number; w: number; h: number }[], p: { x: number; y: number }) =>
  rooms.find((r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h)?.room
