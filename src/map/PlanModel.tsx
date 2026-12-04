import { memo } from 'react'
import type { Scene } from './model'

// The 3D model of the home as the map team made it (room_map.glb): plain boxes in the model's own
// colours, no textures and no details. Floors are coloured by zone (rooms and entries blue, the
// lobby and the hallway green, doors yellow, no-go orange: roomMap.ts), walls are full height with
// a dark top, furniture is one box each. Drawn from the Scene, so the map can still appear piece by piece.

export const WALL_H = 2.375 // m, the model's walls
const CAP_H = 0.02 // m, the dark top of each wall
const m = (cm: number) => cm / 100

// room_map.glb's materials (baseColorFactor), as sRGB
export const ROOM_MAP_COLOURS = {
  wall: '#f3f2f0', wallTop: '#818489', furniture: '#ece3d7', floor: '#e7e6e3', room: '#c8daef', corridor: '#d1e6d1', nogo: '#f6c590', door: '#f9e795',
}
const C = ROOM_MAP_COLOURS
export const zoneColour = (room: string) => (/hall|lobby/i.test(room) ? C.corridor : C.room)
export const ZONE_COLOUR = { room: C.room, corridor: C.corridor, door: C.door, nogo: C.nogo } as const
const ZONE_Y = { room: 0.006, corridor: 0.006, nogo: 0.012, door: 0.008 } as const // the model's zone heights

// Memoised: pages re-render on every live event; the model only changes with the plan.
export const PlanModel = memo(function PlanModel({ scene }: { scene: Scene }) {
  return (
    <group>
      {scene.rooms.map((r, i) => (
        <mesh key={i} position={[m(r.x + r.w / 2), 0.003, m(r.y + r.h / 2)]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[m(r.w), m(r.h)]} />
          <meshStandardMaterial color={scene.zones.length ? C.floor : zoneColour(r.room)} roughness={0.9} />
        </mesh>
      ))}

      {scene.zones.map(({ kind, zone: z }, i) => (
        <mesh key={`z-${i}`} position={[m(z.x + z.w / 2), ZONE_Y[kind], m(z.y + z.h / 2)]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[m(z.w), m(z.h)]} />
          <meshStandardMaterial color={ZONE_COLOUR[kind]} roughness={0.9} />
        </mesh>
      ))}

      {scene.walls.map(([x1, y1, x2, y2, t], i) => {
        const horizontal = y1 === y2
        const len = m(Math.abs(x2 - x1) + Math.abs(y2 - y1))
        const size = (h: number): [number, number, number] => (horizontal ? [len, h, m(t)] : [m(t), h, len])
        const at = (y: number): [number, number, number] => [m((x1 + x2) / 2), y, m((y1 + y2) / 2)]
        return (
          <group key={i}>
            <mesh position={at(WALL_H / 2)} castShadow receiveShadow>
              <boxGeometry args={size(WALL_H)} />
              <meshStandardMaterial color={C.wall} roughness={0.95} />
            </mesh>
            <mesh position={at(WALL_H + CAP_H / 2)}>
              <boxGeometry args={size(CAP_H)} />
              <meshStandardMaterial color={C.wallTop} roughness={0.8} />
            </mesh>
          </group>
        )
      })}

      {scene.doors.map(([x1, y1, x2, y2, t], i) => {
        const horizontal = y1 === y2
        const len = m(Math.abs(x2 - x1) + Math.abs(y2 - y1))
        return (
          <mesh key={`door-${i}`} position={[m((x1 + x2) / 2), 0.006, m((y1 + y2) / 2)]}>
            <boxGeometry args={horizontal ? [len, 0.008, m(t * 3)] : [m(t * 3), 0.008, len]} />
            <meshStandardMaterial color={C.door} />
          </mesh>
        )
      })}

      {scene.furniture.map((f, i) => {
        const h = m(f.h ?? 75)
        return (
          <group key={`f-${i}`}>
            <mesh position={[m(f.x + f.w / 2), h / 2, m(f.y + f.d / 2)]} castShadow receiveShadow>
              <boxGeometry args={[m(f.w), h, m(f.d)]} />
              <meshStandardMaterial color={C.furniture} roughness={0.9} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
})
