import type { HomeLayout } from '../api/proposed'

// The mock home for GET /map (HomeLayout, since 0.6.0): centimetres, x to the right, y down, seen from above
// with the scan's own handedness (not mirrored).
//
// Measured from the map team's LiDAR scan of two dorm rooms (2026-11-24). A scan point (x, y)
// in metres, z up, maps to these coordinates with a = 34.25°:
//   X = 100 · (x·cos a − y·sin a + 2.5139)
//   Y = 100 · (7.6875 − x·sin a − y·cos a)
// Rooms, walls and furniture were drafted by tools/scan_to_plan.py and then straightened by
// hand against the scan points: noise and rounded scan corners became square walls, and the
// gaps in the walls are the doors. Only numbers are kept here; the photo texture stays on the
// owner's computer (C-05).
//
// Controls, devices and the dock are ESTIMATES placed for the demo, not measured: switches beside
// the doors and under the windows, press spots in the aisles. The map team replaces them with
// the positions they mark on the scan.

export const layout: HomeLayout = {
  // Rooms, walls and furniture are the map team's model, room_map.glb (2026-11-29), box by box:
  // map x = 252 + z·100, map y = 767 − x·100 (glTF metres, y up). Walls are the floor-level wall
  // boxes (lintels over doors left out), furniture the bed, desk and wardrobe boxes with their heights.
  rooms: [
    { room: 'Room A', x: 40, y: 507, w: 312, h: 325 }, // floor_top_room_0
    { room: 'Room B', x: 352, y: 507, w: 312, h: 325 }, // floor_bottom_room_0
    { room: 'Entry A', x: 40, y: 372, w: 212, h: 135 }, // floor_top_room_1
    { room: 'Entry B', x: 447, y: 372, w: 217, h: 135 }, // floor_bottom_room_1
    { room: 'Lobby', x: 252, y: 372, w: 195, h: 135 }, // floor_entry_0
    { room: 'Hallway', x: 32, y: 162, w: 645, h: 210 }, // floor_corridor_0
  ],
  walls: [
    [352, 502, 352, 837, 10], // between_rooms_0
    [664, 367, 664, 837, 10], // bottom_0
    [442, 372, 669, 372, 10], // bottom_room_corr_0
    [447, 487, 447, 512, 10], // bottom_room_entry_0
    [447, 372, 447, 397, 10], // bottom_room_entry_2
    [442, 162, 677, 162, 10], // corridor_far_low_0
    [32, 162, 252, 162, 10], // corridor_far_top_0
    [347, 507, 452, 507, 10], // entry_side_0
    [35, 832, 669, 832, 10], // outer_left_0
    [40, 367, 40, 837, 10], // top_0
    [35, 372, 257, 372, 10], // top_room_corridor_0
    [252, 487, 252, 507, 10], // top_room_entry_0
    [252, 367, 252, 397, 10], // top_room_entry_2
    [247, 507, 357, 507, 10], // top_room_side_0
  ],
  furniture: [
    { kind: 'bed', x: 357, y: 520, w: 100, d: 205, h: 50 }, // bed_bottom_a
    { kind: 'bed', x: 554, y: 520, w: 105, d: 205, h: 50 }, // bed_bottom_b
    { kind: 'bed', x: 45, y: 520, w: 102, d: 205, h: 50 }, // bed_top_a
    { kind: 'bed', x: 242, y: 520, w: 105, d: 205, h: 50 }, // bed_top_b
    { kind: 'desk', x: 357, y: 725, w: 100, d: 102, h: 75 }, // desk_bottom_a
    { kind: 'desk', x: 557, y: 725, w: 102, d: 102, h: 75 }, // desk_bottom_b
    { kind: 'desk', x: 45, y: 725, w: 97, d: 102, h: 75 }, // desk_top_a
    { kind: 'desk', x: 242, y: 725, w: 105, d: 102, h: 75 }, // desk_top_b
    { kind: 'wardrobe', x: 607, y: 377, w: 52, d: 125, h: 200 }, // wardrobe_bottom
    { kind: 'wardrobe', x: 45, y: 377, w: 52, d: 125, h: 200 }, // wardrobe_top
  ],
  ceiling: 238, // the model's walls are 2.375 m high
  controls: [
    // Picked on the LiDAR scan (261124-175820.obj) by the Dashboard owner on 2026-11-29 and turned
    // into map cm with the scan's fit (34.25°): switches 126–129 cm high, power strips on the floor.
    // Room A's ceiling light switch: hallway wall inside Entry A, beside the door.
    { control_id: 'ctl-living-1', at: { x: 221, y: 382 }, press_spot: { x: 221, y: 430 }, spot_id: 'spot-living-1' },
    { control_id: 'ctl-living-2', at: { x: 243, y: 379 }, press_spot: { x: 243, y: 428 }, spot_id: 'spot-living-2' },
    { control_id: 'ctl-living-3', at: { x: 200, y: 832 }, press_spot: { x: 195, y: 775 }, spot_id: 'spot-living-3' },
    { control_id: 'ctl-bed-1', at: { x: 557, y: 785 }, press_spot: { x: 515, y: 785 }, spot_id: 'spot-bed-1' },
    // The power strips lie on the floor along the bed's side (the pick hit the bed edge, x 464):
    // drawn just beside it, and the robot stands in the gap between the two beds.
    { control_id: 'ctl-bed-strip', at: { x: 474, y: 607 }, press_spot: { x: 515, y: 607 }, spot_id: 'spot-bed-strip' },
    { control_id: 'ctl-bed-strip-2', at: { x: 474, y: 671 }, press_spot: { x: 515, y: 671 }, spot_id: 'spot-bed-strip-2' },
    { control_id: 'ctl-bed-2', at: { x: 501, y: 379 }, press_spot: { x: 501, y: 428 }, spot_id: 'spot-bed-2' },
    // Room B's ceiling light switch, at the same place as Room A's: hallway wall inside Entry B, beside the door.
    { control_id: 'ctl-bed-ceiling', at: { x: 484, y: 382 }, press_spot: { x: 484, y: 430 }, spot_id: 'spot-bed-ceiling' },
  ],
  // The air purifier is left off the map (Dashboard owner, 2026-11-27); they stay in the lists.
  devices: [
    { device_id: 'dev-ceiling', at: { x: 186, y: 692 } }, // picked on the scan, 244 cm high
    // The air conditioners, picked on the scan (2026-11-29): on the window wall of each room, 222 cm high.
    { device_id: 'dev-aircon', at: { x: 108, y: 811 } },
    { device_id: 'dev-aircon-b', at: { x: 430, y: 817 } },
    { device_id: 'dev-fan', at: { x: 175, y: 800 } },
    { device_id: 'dev-floor', at: { x: 228, y: 740 } },
    { device_id: 'dev-desk', at: { x: 600, y: 785 } },
    { device_id: 'dev-heater', at: { x: 530, y: 812 } },
    { device_id: 'dev-ceiling-b', at: { x: 517, y: 695 } }, // picked on the scan, 241 cm high
  ],
  dock: { x: 350, y: 440 },
}
