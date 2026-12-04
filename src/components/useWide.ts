import { useSyncExternalStore } from 'react'

// Desktop or phone. Must match the breakpoint in styles.css. Where matchMedia does not exist
// (tests), it counts as desktop.
// The dashboard is a phone app at every width (2026-11-29): no browser matches this, so the phone
// layout (tab bar, pause and sign-out under Menu) is used everywhere; tests keep the desktop path.
export const WIDE = '(min-width: 100000px)'

const subscribe = (cb: () => void) => {
  const m = globalThis.matchMedia?.(WIDE)
  m?.addEventListener('change', cb)
  return () => m?.removeEventListener('change', cb)
}

export const useWide = () => useSyncExternalStore(subscribe, () => globalThis.matchMedia?.(WIDE).matches ?? true)
