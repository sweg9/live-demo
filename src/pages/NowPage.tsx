import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api, unwrap } from '../api/client'
import { useDevices } from '../api/hooks'
import { Icon } from '../components/Icon'
import { useOpenFailures, useRuns } from '../live/runs'
import { useLive } from '../live/LiveProvider'
import { acted, visitsOf } from '../live/live'
import { CONTROL_KIND_LABEL, CONTROL_KINDS, ROBOT_STATE, SITUATION_STATUS, STEP_LABEL, sentence } from '../live/labels'
import { LiveBar } from './LiveBar'
import { Notifications } from './Notifications'
import { MapView } from '../map/MapView'
import { robotPoint, spotStops, visitStops } from '../map/model'
import { useScene } from '../map/useScene'
import { useEffect, useState } from 'react'
import { START_FLOW, StoryView } from './StoryPage'

// Home: what is happening right now, as square tiles two per row (situation, robot, what waits
// for the resident, and the three control kinds NOVA maps). Each tile leads to the page that tells more.

export function NowPage() {
  // The flow starts from a click on the Home title (Layout), with no visible button: each click
  // starts it again from the beginning.
  const [run, setRun] = useState(0)
  useEffect(() => {
    const go = () => setRun((n) => n + 1)
    window.addEventListener(START_FLOW, go)
    return () => window.removeEventListener(START_FLOW, go)
  }, [])
  if (run) return <StoryView key={run} autoStart />
  return <Home />
}

function Home() {
  const live = useLive()
  const devices = useDevices()
  const map = useScene()
  const controls = useQuery({ queryKey: ['controls'], queryFn: () => unwrap(api.GET('/controls')) }).data ?? []
  const verified = new Set(map.mappings.filter((m) => m.status === 'Verified').map((m) => m.control_id))
  const runs = useRuns()
  const waiting = useOpenFailures()
  const situation = live.situations[0]
  const items = situation ? acted(situation) : []
  const active = items.filter((i) => !i.result)
  const finished = items.filter((i) => i.result)
  const robot = live.robot
  const task = robot.task
  const visits = situation ? visitsOf(live, situation.situation_id) : []

  return (
    <section className="home fg">
      <LiveBar />

      {/* The team's Figma design: one dark scene card, then plain sections divided by thin lines. */}
      {/* The most important thing on Home is the situation, so it is the largest text: no picture
          around it (toss-tech-design visual-style §2.3, §3.3). */}
      <Link to="/flow" className="fg-head fg-head-card" aria-label="Situation">
        <span className="fg-head-label">{situation ? `Situation · ${new Date(situation.received_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · ${situation.status === 'waiting_for_answer' ? 'Answer needed' : SITUATION_STATUS[situation.status]}` : 'No situation now'}</span>
        <span className="fg-head-title">{situation ? situation.summary : 'Waiting for a situation.'}</span>
        <span className="fg-head-more">See what runs<Icon name="chevron" size={16} /></span>
      </Link>

      <div className="fg-block">
        <div className="fg-row-head"><span className="fg-label">Needs you</span><span className="fg-small">{`${waiting} waiting`}</span></div>
        <div className="fg-cta">
          <div>
            <h2 className="fg-h2">{waiting ? `${waiting} ${waiting === 1 ? 'run waits' : 'runs wait'} for your choice` : 'Nothing is waiting for you'}</h2>
            <p className="fg-sub">Each one waits until you choose.</p>
          </div>
          <Link to="/failures" className="fg-pill" aria-label="Needs you">Review<Icon name="chevron" size={16} /></Link>
        </div>
      </div>

      <div className="fg-block">
        <div className="fg-row-head"><h2 className="fg-h3">Switches and strips</h2><span className="fg-small">{`${controls.length} found`}</span></div>
        <ul className="fg-list">
          {CONTROL_KINDS.map((kind) => {
            const mine = controls.filter((c) => c.kind === kind)
            const ok = mine.filter((c) => verified.has(c.control_id)).length
            return (
              <li key={kind}>
                <Link to="/mappings" className="fg-item" aria-label={`${CONTROL_KIND_LABEL[kind]}: ${ok} of ${mine.length} Verified`}>
                  <span className={`fg-icon${ok ? ' on' : ''}`}><Icon name={kind} size={22} /></span>
                  <span className="fg-item-text"><strong>{CONTROL_KIND_LABEL[kind]}</strong><span>{`${ok} of ${mine.length} verified`}</span></span>
                  <span className="fg-chev"><Icon name="chevron" size={18} /></span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>

      <Link to="/robot" className="fg-robot" aria-label="Robot">
        <span className="fg-robot-icon"><Icon name="robot" size={24} /></span>
        <span className="fg-item-text">
          <strong>{robot.ral.state === 'error' ? 'Error: check the robot' : task?.step ? STEP_LABEL[task.step] : ROBOT_STATE[robot.state]}</strong>
          <span>{task?.text ? <>{sentence(task.text)}{task.device_id && ` · ${devices.name(task.device_id)}`}</> : 'Waiting at the dock'}</span>
        </span>
      </Link>

      <div className="fg-block">
        <div className="fg-row-head"><h2 className="fg-h3">Home map</h2><Link className="fg-link" to="/mappings">Devices</Link></div>
        {map.scene ? (
          <MapView
            scene={map.scene}
            robot={robotPoint(map.scene, robot)}
            route={visits.some((v) => !['done', 'failed', 'cancelled'].includes(v.status)) ? visitStops(map.scene, visits) : spotStops(map.scene, robot.plan)}
            label="The robot and its route on the home map"
          />
        ) : (
          <p className="muted">{map.noMap ? 'The home map is not set up yet.' : map.error ? `Could not load the map: ${map.error.message}` : 'Loading the map…'}</p>
        )}
        <p className="fg-sub">Camera video never leaves the home (C-05).</p>
      </div>

      <div className="fg-row-head fg-sec"><h2 className="fg-h3">Running or waiting ({active.length})</h2></div>
      {active.length === 0 ? (
        <p className="empty">Nothing is running.</p>
      ) : (
        <ul className="tiles">
          {active.map((i) => {
            const last = live.runs[i.run_id]?.steps.at(-1)
            return (
              <li key={i.run_id} className="tile">
                <span className="chip">{last?.stage ?? 'S4'}</span>
                <strong>{i.name ?? devices.name(i.device_id)}</strong>
                <span>{last ? STEP_LABEL[last.step] : 'Waiting'}</span>
                {(last?.channel ?? i.wireless.channel) && <span className="muted small">{last?.channel ?? i.wireless.channel}</span>}
              </li>
            )
          })}
        </ul>
      )}

      <div className="fg-row-head fg-sec"><h2 className="fg-h3">Finished ({finished.length})</h2></div>
      {finished.length > 0 && (
        <ul className="list-card results">
          {finished.map((i) => {
            const run = live.runs[i.run_id]?.result ?? runs.byId.get(i.run_id)
            return (
              <li key={i.run_id} className={`result ${i.result}`}>
                <span className={`status-dot ${i.result}`} aria-hidden="true" />
                <div>
                  <strong>{i.name ?? devices.name(i.device_id)}</strong> <span className="badge">{i.result}</span>
                  <p>{run?.explanation ?? i.reason}</p>
                </div>
                <span className="muted small">{run?.channel}</span>
              </li>
            )
          })}
        </ul>
      )}

      <Notifications />
    </section>
  )
}
