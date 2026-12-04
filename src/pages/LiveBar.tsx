import { useLive } from '../live/LiveProvider'

// Connection state of the live updates.
export function LiveBar() {
  const { connected } = useLive()
  return (
    <div className="live-bar">
      <span className={`dot ${connected ? 'on' : 'off'}`} />
      {connected ? 'Live' : 'Not connected: the lists may be out of date'}
    </div>
  )
}
