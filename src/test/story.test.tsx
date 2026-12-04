import { FOUND_ORDER, PHASES, ROUTE, STORY_MS, along, routeLength, storyAt } from '../live/story'

const start = (k: string) => PHASES.slice(0, PHASES.findIndex((p) => p.key === k)).reduce((n, p) => n + p.ms, 0)

describe('Coming home', () => {
  it('starts with nothing found and ends closed, with both devices on', () => {
    expect(storyAt(0)).toMatchObject({ phase: 'enter', scanning: true, acOn: false, lightOn: false, closed: false })
    expect(Object.values(storyAt(0).found).every((x) => !x)).toBe(true)
    expect(storyAt(STORY_MS)).toMatchObject({ phase: 'done', acOn: true, lightOn: true, closed: true, travelled: 1 })
  })

  it('FR-01, FR-02: finds the switch, the two power strips and the light in that order, then maps the switch to the light', () => {
    const order = FOUND_ORDER.map((k) => PHASES.findIndex((p) => p.key === `find_${k === 'switch' ? 'switch' : k}`))
    expect(order).toEqual([...order].sort((a, b) => a - b))
    const mid = storyAt(start('find_strip2') + 10)
    expect(mid.found).toEqual({ switch: true, strip1: true, strip2: false, light: false })
    expect(mid.mapped).toBe(false)
    expect(storyAt(start('back')).mapped).toBe(true)
  })

  it('FR-07: the air conditioner goes on over wireless before the robot moves; the light only after the press (C-04)', () => {
    const s = storyAt(start('move') + 10)
    expect(s.acOn).toBe(true)
    expect(s.lightOn).toBe(false)
    expect(storyAt(start('press') + 100).lightOn).toBe(false)
  })

  it('FR-09: the robot drives along the walls from the dock to the switch in Entry B', () => {
    expect(along(ROUTE, 0)).toEqual(ROUTE[0])
    expect(along(ROUTE, 1)).toEqual(ROUTE[ROUTE.length - 1])
    expect(Math.round(routeLength(ROUTE))).toBe(163)
  })
})

describe('Coming home follows the scan video (IMG_7944, 30 s)', () => {
  const at = (s: number) => storyAt(s * 1000)
  it('finds each item at the second the video shows it', () => {
    expect(at(11.9).found.switch).toBe(false)
    expect(at(12.1).found.switch).toBe(true) // switch at 12 s
    expect(at(15.8).found.strip1).toBe(false)
    expect(at(16.1).found.strip1).toBe(true) // power strip 1 at 16 s
    expect(at(19.1).found.strip2).toBe(true) // power strip 2 at 19 s
    expect(at(25.9).found.light).toBe(false)
    expect(at(26.1).found.light).toBe(true) // ceiling light at 26 s
    expect(at(27.9).mapped).toBe(false)
    expect(at(28.1).mapped).toBe(true) // switch linked to the light at 28 s
    expect(at(29.9).phase).toBe('link')
    expect(at(30.1).phase).toBe('back') // mapping done at 30 s
  })
})

describe('the mapping ends complete', () => {
  it('is complete when the scan video ends (30 s)', async () => {
    const { MAPPED_AT } = await import('../live/story')
    expect(MAPPED_AT).toBe(30000)
  })
})
