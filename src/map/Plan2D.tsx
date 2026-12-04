import type { Scene } from './model'
import { ROOM_MAP_COLOURS as C, ZONE_COLOUR, zoneColour } from './PlanModel'

// The floor plan under the map's marks, as the map team's model draws it (room_map.glb) seen from
// above: the floor, its zones (room, corridor, door, no-go: each colour means something), walls and
// furniture as plain boxes. No textures, no details. Without walls in the map, it falls back to room outlines.

export function Plan2D({ scene }: { scene: Scene }) {
  const plan = scene.walls.length > 0
  return (
    <g className="plan">
      {scene.rooms.map((r, i) => (
        <rect key={i} className={plan ? 'floor' : 'room'} x={r.x} y={r.y} width={r.w} height={r.h} fill={plan ? (scene.zones.length ? C.floor : zoneColour(r.room)) : undefined} />
      ))}

      {scene.zones.map(({ kind, zone: z }, i) => (
        <rect key={`z-${i}`} className={`zone zone-${kind}`} x={z.x} y={z.y} width={z.w} height={z.h} fill={ZONE_COLOUR[kind]} />
      ))}

      {scene.furniture.map((f, i) => (
        <rect key={i} className={`f-box f-${f.kind}`} x={f.x} y={f.y} width={f.w} height={f.d} fill={C.furniture} />
      ))}

      {scene.walls.map(([x1, y1, x2, y2, t], i) => (
        <line key={i} className="wall" x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={t} />
      ))}

      {scene.doors.map(([x1, y1, x2, y2, t], i) => (
        <line key={`door-${i}`} className="door" x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={t * 0.6} />
      ))}

      {scene.rooms.map((r, i) =>
        r.label === false ? null : (
          <text key={i} className="room-label" x={r.x + 14} y={r.y + 28}>{r.room}</text>
        ),
      )}
    </g>
  )
}
