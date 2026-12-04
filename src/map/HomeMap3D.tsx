import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Bounds, Html, Line, OrbitControls, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import type { Point } from '../api/proposed'
import { highlighted, type Scene, type Selection, type Stop } from './model'
import { ROOM_MAP_URL, SHAPE_URL, TEXTURED_URL } from './urls'
import type { Zone } from './roomMap'

// The home in 3D with the same marks as the 2D plan. A 2D point (X, Y) in cm sits at
// (X/100, height, Y/100) here.
//
// Sources: `model` (default) is the map team's model, public/scan/room-map.glb, loaded as it is
// (its own boxes, zones and colours; only turned and moved into the map frame). `scan` is the raw LiDAR shape (public/scan/home-shape.glb, baked into the
// same frame by tools/scan-to-glb.mjs). `photo` is the textured scan, served only by the dev
// server on the owner's computer (C-05).

export type Source = 'model' | 'scan' | 'photo'

const CUT_HEIGHT = 1.8 // m: the raw scan is cut here, like a doll's house
const MARK_HEIGHT = 1.15 // m: devices float here (their real heights are not known)
// Controls at the heights measured on the scan (2026-11-29): wall switches at 126–129 cm, power
// strips on the floor.
const CONTROL_HEIGHT: Record<string, number> = { switch: 1.27, toggle: 1.27, power_strip: 0.03 }
const controlHeight = (kind: string) => CONTROL_HEIGHT[kind] ?? MARK_HEIGHT
// Devices whose height was measured on the scan: the air conditioners at 222 cm.
const DEVICE_HEIGHT: Record<string, number> = { air_conditioner: 2.22 }
const deviceHeight = (type: string) => DEVICE_HEIGHT[type] ?? MARK_HEIGHT
const UNIT_H = 0.3 // m, an air conditioner's body from top to bottom
const ROBOT_SPEED = 0.9 // m/s on screen; display only
const COLORS = { accent: '#4f7a22', unverified: '#a8670a', high: '#e5484d', control: '#141c17', caution: '#a8670a', route: '#747d73', robot: '#4f7a22' } // styles.css tokens

type Props = {
  scene: Scene
  selection?: Selection
  onSelect?: (s: Selection) => void
  robot?: Point
  route?: Stop[]
  label?: string
  source?: Source
  /** Seen from straight above with no rotation: the 2D view of the same model. */
  top?: boolean
  /** Which parts of the model to show, by their floor rectangle in map cm (all when absent). */
  reveal?: (r: Zone) => boolean
}

const at = (p: Point, y = MARK_HEIGHT) => new THREE.Vector3(p.x / 100, y, p.y / 100)

export default function HomeMap3D({ scene, selection = null, onSelect, robot, route = [], label = 'Home map in 3D', source = 'model', top = false, reveal }: Props) {
  const hl = highlighted(scene, selection)
  const { x: minX, y: minY } = scene.origin
  const center = useMemo(() => new THREE.Vector3((minX + scene.size.w) / 200, 0, (minY + scene.size.h) / 200), [minX, minY, scene.size.w, scene.size.h])
  const span = Math.max(scene.size.w - minX, scene.size.h - minY) / 100
  const useModel = source === 'model'
  const pick = (s: Selection) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    onSelect?.(selection && s && selection.id === s.id ? null : s)
  }

  return (
    <div className="home-map-3d" role="img" aria-label={label}>
      <Canvas
        key={top ? 'top' : '3d'}
        dpr={[1, 2]}
        camera={top ? { position: [center.x, 60, center.z], fov: 12, near: 1, far: 200, up: [0, 0, -1] } : { position: [center.x + span * 0.12, span * 1.45, center.z + span * 0.6], fov: 40, near: 0.1, far: 100 }}
        gl={{ localClippingEnabled: true, antialias: true }}
        shadows
        onPointerMissed={() => onSelect?.(null)}
      >
        <color attach="background" args={['#f2f5ec']} />
        <hemisphereLight args={['#ffffff', '#d6dccf', 1.35]} />
        <Sun center={center} span={span} />
        {/* Bounds frames the whole home whatever the screen size, then the resident can orbit */}
        <Bounds fit={!top} clip={!top} margin={1.05}>
          {/* The whole plan's extent, invisible: the framing stays the same while a map is still
              being drawn (the coming-home flow reveals it piece by piece). */}
          <mesh position={[center.x, 0.5, center.z]} visible={false}>
            <boxGeometry args={[(scene.size.w - minX) / 100, 1, (scene.size.h - minY) / 100]} />
          </mesh>
          {useModel ? (
            <Suspense fallback={<Html center><span className="muted">Loading the model…</span></Html>}>
              <RoomMap reveal={reveal} />
            </Suspense>
          ) : (
            <Suspense fallback={<Html center><span className="muted">Loading the scan…</span></Html>}>
              <Scan url={source === 'photo' ? TEXTURED_URL : SHAPE_URL} textured={source === 'photo'} />
            </Suspense>
          )}
        </Bounds>

        {scene.links.map((l) => (
          <Line
            key={l.id}
            points={[at(l.from, controlHeight(scene.controls.find((c) => c.id === l.control)?.kind ?? '')), at(l.to)]}
            color={l.verified ? COLORS.accent : COLORS.unverified}
            lineWidth={hl.has(l.id) ? 5 : 2.5}
            dashed={!l.verified}
            dashSize={0.08}
            gapSize={0.06}
            transparent
            opacity={selection && !hl.has(l.id) ? 0.2 : 0.9}
          />
        ))}

        {scene.devices.map((d) => (
          <group key={d.id} position={d.box ? at({ x: d.box.x + d.box.w / 2, y: d.box.y + d.box.d / 2 }, deviceHeight(d.type)) : at(d.at, deviceHeight(d.type))} onClick={onSelect && pick({ kind: 'device', id: d.id })}>
            {d.box ? (
              <mesh castShadow>
                <boxGeometry args={[d.box.w / 100, UNIT_H, d.box.d / 100]} />
                <meshStandardMaterial color={hl.has(d.id) ? COLORS.accent : '#f4f5f2'} transparent opacity={selection && !hl.has(d.id) ? 0.4 : 1} />
              </mesh>
            ) : (
            <mesh>
              <sphereGeometry args={[hl.has(d.id) ? 0.13 : 0.1, 24, 16]} />
              <meshStandardMaterial color={d.risk === 'high' ? COLORS.high : COLORS.accent} transparent opacity={selection && !hl.has(d.id) ? 0.3 : 1} />
            </mesh>
            )}
            <Html position={[0, 0.22, 0]} center distanceFactor={6} zIndexRange={[10, 0]}>
              <span className={`tag3d${hl.has(d.id) ? ' on' : ''}`}>{d.name}</span>
            </Html>
          </group>
        ))}

        {scene.controls.map((c) => (
          <mesh key={c.id} position={at(c.at, controlHeight(c.kind))} onClick={onSelect && pick({ kind: 'control', id: c.id })}>
            <boxGeometry args={c.kind === 'power_strip' ? [0.08, 0.05, 0.3] : [0.12, 0.12, 0.12]} />
            <meshStandardMaterial color={c.caution ? COLORS.caution : COLORS.control} transparent opacity={selection && !hl.has(c.id) ? 0.3 : 1} />
          </mesh>
        ))}

        {robot && <Robot to={at(robot, 0)} />}
        {robot && route.filter((s) => !s.done).length > 0 && (
          <Line points={[at(robot, 0.03), ...route.filter((s) => !s.done).map((s) => at(s.at, 0.03))]} color={COLORS.route} lineWidth={3} dashed dashSize={0.05} gapSize={0.12} />
        )}
        {route.filter((s) => !s.via).map((s) => (
          <Html key={s.n} position={at(s.at, 0.05)} center distanceFactor={6} zIndexRange={[10, 0]}>
            <span className={`stop3d${s.done ? ' done' : ''}`} aria-label={`Visit ${s.n}`}>{s.n}</span>
          </Html>
        ))}

        {top ? <LookDown center={center} w={(scene.size.w - minX) / 100} h={(scene.size.h - minY) / 100} /> : <OrbitControls target={center} enablePan={false} minDistance={3} maxDistance={span * 2} maxPolarAngle={Math.PI * 0.45} makeDefault />}
      </Canvas>
    </div>
  )
}

/** Soft daylight from the south-east, aimed at the middle of the home, with shadows. */
function Sun({ center, span }: { center: THREE.Vector3; span: number }) {
  const ref = useRef<THREE.DirectionalLight>(null)
  const { scene } = useThree()
  useEffect(() => {
    const light = ref.current
    if (!light) return
    light.target.position.copy(center)
    scene.add(light.target)
    return () => {
      scene.remove(light.target)
    }
  }, [center, scene])
  return (
    <directionalLight
      ref={ref}
      position={[center.x + 3, 9, center.z + 5]}
      intensity={1.6}
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-camera-left={-span}
      shadow-camera-right={span}
      shadow-camera-top={span}
      shadow-camera-bottom={-span}
      shadow-bias={-0.0005}
    />
  )
}

/** The 2D view: straight down at the home, north (map y up) at the top of the screen. */
function LookDown({ center, w, h }: { center: THREE.Vector3; w: number; h: number }) {
  const { camera, size } = useThree()
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    if (!size.width || !size.height) return
    cam.fov = 12 // narrow and high above: close to a true plan view
    const half = THREE.MathUtils.degToRad(cam.fov / 2)
    const fitH = (h * 1.2) / 2 / Math.tan(half)
    const fitW = (w * 1.2) / 2 / Math.tan(half) / (size.width / size.height)
    cam.up.set(0, 0, -1)
    cam.position.set(center.x, Math.max(fitH, fitW), center.z)
    cam.near = 1
    cam.far = 200
    cam.lookAt(center)
    cam.updateProjectionMatrix()
  }, [camera, center, w, h, size.width, size.height])
  return null
}

/** room_map.glb as the map team made it. Its glTF frame (metres, y up) turns into the map frame
 * with a quarter turn and a shift: map x = 252 + z·100, map y = 767 − x·100. Parts are hidden,
 * not changed, while `reveal` says the robot has not seen them yet. */
function RoomMap({ reveal }: { reveal?: (r: Zone) => boolean }) {
  const { scene } = useGLTF(ROOM_MAP_URL)
  const root = useMemo(() => scene.clone(true), [scene])
  const rects = useMemo(() => {
    const out = new Map<THREE.Object3D, Zone>()
    root.updateMatrixWorld(true)
    root.traverse((o) => {
      if (!(o as THREE.Mesh).isMesh) return
      const b = new THREE.Box3().setFromObject(o)
      const x1 = 252 + b.min.z * 100
      const x2 = 252 + b.max.z * 100
      const y1 = 767 - b.max.x * 100
      const y2 = 767 - b.min.x * 100
      out.set(o, { x: x1, y: y1, w: x2 - x1, h: y2 - y1 })
    })
    return out
  }, [root])
  useEffect(() => {
    for (const [o, r] of rects) o.visible = !reveal || reveal(r)
  }, [rects, reveal])
  return (
    <group rotation={[0, Math.PI / 2, 0]} position={[2.52, 0, 7.67]}>
      <primitive object={root} />
    </group>
  )
}

/** The scan, with everything above CUT_HEIGHT clipped away. */
function Scan({ url, textured }: { url: string; textured: boolean }) {
  const { scene } = useGLTF(url)
  const model = useMemo(() => {
    const root = scene.clone(true)
    const cut = new THREE.Plane(new THREE.Vector3(0, -1, 0), CUT_HEIGHT)
    root.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      const old = mesh.material as THREE.MeshStandardMaterial
      mesh.material = new THREE.MeshStandardMaterial({
        map: textured ? old.map : null,
        color: textured ? '#ffffff' : '#dde2d6',
        roughness: 1,
        metalness: 0,
        side: THREE.DoubleSide, // the scan is seen from inside the rooms
        clippingPlanes: [cut],
      })
    })
    return root
  }, [scene, textured])
  return <primitive object={model} />
}

/** The robot: a small cart that drives to its spot instead of jumping. */
function Robot({ to }: { to: THREE.Vector3 }) {
  const ref = useRef<THREE.Group>(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (ref.current && !ready) {
      ref.current.position.copy(to)
      setReady(true)
    }
  }, [to, ready])
  useFrame((_s, dt) => {
    const g = ref.current
    if (!g) return
    const d = to.clone().sub(g.position)
    const dist = d.length()
    if (dist < 0.005) return
    const step = Math.min(dist, ROBOT_SPEED * dt)
    g.position.addScaledVector(d.normalize(), step)
    g.rotation.y = Math.atan2(d.x, d.z)
  })
  return (
    <group ref={ref} name="robot">
      <mesh position={[0, 0.12, 0]}>
        <boxGeometry args={[0.36, 0.2, 0.46]} />
        <meshStandardMaterial color={COLORS.robot} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.32, 0.12]}>
        <boxGeometry args={[0.08, 0.22, 0.08]} />
        <meshStandardMaterial color="#c6ea8c" />
      </mesh>
    </group>
  )
}

useGLTF.preload(SHAPE_URL)
