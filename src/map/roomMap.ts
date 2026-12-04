// The zones of the map team's model (room_map.glb, 2026-11-29), in map cm (x = 252 + z·100,
// y = 767 − x·100). Each colour means something: the room zones, the corridor zones (lobby and
// hallway), the door zones and the no-go zones around furniture. Generated from the model's boxes.

export type Zone = { x: number; y: number; w: number; h: number }
export type ZoneKind = 'room' | 'corridor' | 'door' | 'nogo'

export const ROOM_ZONES: Zone[] = [
  { x: 357, y: 512, w: 302, h: 315 }, // zone_bottom_room_0
  { x: 452, y: 377, w: 207, h: 125 }, // zone_bottom_room_1
  { x: 45, y: 512, w: 302, h: 315 }, // zone_top_room_0
  { x: 45, y: 377, w: 202, h: 125 }, // zone_top_room_1
]

export const CORRIDOR_ZONES: Zone[] = [
  { x: 37, y: 167, w: 635, h: 200 }, // zone_corridor_0
  { x: 257, y: 377, w: 185, h: 125 }, // zone_entry_0
]

export const DOOR_ZONES: Zone[] = [
  { x: 430, y: 397, w: 34, h: 90 }, // door_bottom_room_entry
  { x: 235, y: 397, w: 34, h: 90 }, // door_top_room_entry
]

export const NOGO_ZONES: Zone[] = [
  { x: 349, y: 512, w: 116, h: 221 }, // nogo_bed_bottom_a
  { x: 546, y: 512, w: 121, h: 221 }, // nogo_bed_bottom_b
  { x: 37, y: 512, w: 118, h: 221 }, // nogo_bed_top_a
  { x: 234, y: 512, w: 121, h: 221 }, // nogo_bed_top_b
  { x: 349, y: 717, w: 116, h: 118 }, // nogo_desk_bottom_a
  { x: 549, y: 717, w: 118, h: 118 }, // nogo_desk_bottom_b
  { x: 37, y: 717, w: 113, h: 118 }, // nogo_desk_top_a
  { x: 234, y: 717, w: 121, h: 118 }, // nogo_desk_top_b
  { x: 599, y: 369, w: 68, h: 141 }, // nogo_wardrobe_bottom
  { x: 37, y: 369, w: 68, h: 141 }, // nogo_wardrobe_top
]

export const ZONES: { kind: ZoneKind; zone: Zone }[] = [
  ...ROOM_ZONES.map((zone) => ({ kind: 'room' as const, zone })),
  ...CORRIDOR_ZONES.map((zone) => ({ kind: 'corridor' as const, zone })),
  ...NOGO_ZONES.map((zone) => ({ kind: 'nogo' as const, zone })),
  ...DOOR_ZONES.map((zone) => ({ kind: 'door' as const, zone })),
]
