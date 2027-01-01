export interface NavNode {
  id: string;
  x: number;
  z: number;
  room: string;
  neighbors: string[];
  activity?: 'printer' | 'pantry' | 'meeting' | 'corridor' | 'desk';
}

export interface Point2D {
  x: number;
  z: number;
}

/**
 * Lightweight office waypoint navigation graph connecting all 10 rooms,
 * doorways (aligned precisely with each 2.0m door opening), main corridor,
 * shared printer, pantry, and meeting room.
 *
 * Shortest path uses fast Dijkstra on ~38 nodes (< 0.05ms, called only on
 * destination changes, never per frame).
 */
const RAW_NODES: Array<{
  id: string;
  x: number;
  z: number;
  room: string;
  neighbors: string[];
  activity?: NavNode['activity'];
}> = [
  // === MAIN CORRIDOR SPINE (Z = 0, completely clear of plants at (-14.8,0), (0,-1.7), (14.8,0)) ===
  { id: 'c_w1', x: -11.5, z: 0.0, room: 'corridor', neighbors: ['d_it', 'c_w2', 'd_mkt'] },
  { id: 'c_w2', x: -7.5, z: 0.0, room: 'corridor', neighbors: ['c_w1', 'c_w3'], activity: 'corridor' },
  { id: 'c_w3', x: -3.2, z: 0.0, room: 'corridor', neighbors: ['c_w2', 'd_fin', 'd_prt', 'c_mid'] },
  { id: 'c_mid', x: 0.0, z: 0.4, room: 'corridor', neighbors: ['c_w3', 'c_e1'], activity: 'corridor' },
  { id: 'c_e1', x: 2.8, z: 0.0, room: 'corridor', neighbors: ['c_mid', 'd_meet', 'c_e2'] },
  { id: 'c_e2', x: 5.0, z: 0.0, room: 'corridor', neighbors: ['c_e1', 'd_hrd', 'c_e3'], activity: 'corridor' },
  { id: 'c_e3', x: 9.0, z: 0.0, room: 'corridor', neighbors: ['c_e2', 'd_sup', 'c_e4'] },
  { id: 'c_e4', x: 12.5, z: 0.0, room: 'corridor', neighbors: ['c_e3', 'd_srv', 'c_e5'] },
  { id: 'c_e5', x: 13.7, z: 0.0, room: 'corridor', neighbors: ['c_e4', 'd_pan'] },

  // === DOORWAY THRESHOLDS (Exact center of 2.0m doors at Z = -2.2 and Z = +2.2) ===
  { id: 'd_it', x: -11.5, z: -2.2, room: 'it_support', neighbors: ['c_w1', 'it_hub'] },
  { id: 'd_fin', x: -3.0, z: -2.2, room: 'finance', neighbors: ['c_w3', 'fin_hub'] },
  { id: 'd_hrd', x: 5.0, z: -2.2, room: 'hrd', neighbors: ['c_e2', 'hrd_hub'] },
  { id: 'd_srv', x: 12.5, z: -2.2, room: 'server_room', neighbors: ['c_e4', 'srv_hub'] },

  { id: 'd_mkt', x: -11.0, z: 2.2, room: 'marketing', neighbors: ['c_w1', 'mkt_hub'] },
  { id: 'd_prt', x: -3.5, z: 2.2, room: 'printer_area', neighbors: ['c_w3', 'prt_hub'] },
  { id: 'd_meet', x: 2.8, z: 2.2, room: 'meeting_room', neighbors: ['c_e1', 'meet_hub'] },
  { id: 'd_sup', x: 9.0, z: 2.2, room: 'supervisor', neighbors: ['c_e3', 'sup_hub'] },
  { id: 'd_pan', x: 13.7, z: 2.2, room: 'pantry', neighbors: ['c_e5', 'pan_hub'] },

  // === IT SUPPORT ROOM ===
  { id: 'it_hub', x: -11.5, z: -4.2, room: 'it_support', neighbors: ['d_it', 'it_east', 'it_west'] },
  { id: 'it_east', x: -9.8, z: -6.2, room: 'it_support', neighbors: ['it_hub'] },
  { id: 'it_west', x: -13.4, z: -6.6, room: 'it_support', neighbors: ['it_hub'] },

  // === FINANCE DEPT ===
  { id: 'fin_hub', x: -3.0, z: -4.2, room: 'finance', neighbors: ['d_fin', 'fin_mid', 'fin_west', 'fin_east'] },
  { id: 'fin_mid', x: -3.0, z: -6.4, room: 'finance', neighbors: ['fin_hub'] },
  { id: 'fin_west', x: -4.0, z: -5.8, room: 'finance', neighbors: ['fin_hub', 'fin_mid'] },
  { id: 'fin_east', x: -1.9, z: -5.8, room: 'finance', neighbors: ['fin_hub', 'fin_mid'] },

  // === HRD DEPT ===
  { id: 'hrd_hub', x: 5.0, z: -4.2, room: 'hrd', neighbors: ['d_hrd', 'hrd_mid', 'hrd_west', 'hrd_east'] },
  { id: 'hrd_mid', x: 5.0, z: -6.4, room: 'hrd', neighbors: ['hrd_hub'] },
  { id: 'hrd_west', x: 3.9, z: -5.8, room: 'hrd', neighbors: ['hrd_hub', 'hrd_mid'] },
  { id: 'hrd_east', x: 6.1, z: -5.8, room: 'hrd', neighbors: ['hrd_hub', 'hrd_mid'] },

  // === SERVER ROOM ===
  { id: 'srv_hub', x: 12.5, z: -5.0, room: 'server_room', neighbors: ['d_srv', 'srv_rack'] },
  { id: 'srv_rack', x: 12.5, z: -7.2, room: 'server_room', neighbors: ['srv_hub'] },

  // === MARKETING DEPT ===
  { id: 'mkt_hub', x: -11.0, z: 4.5, room: 'marketing', neighbors: ['d_mkt', 'mkt_mid', 'mkt_w1', 'mkt_e1'] },
  { id: 'mkt_mid', x: -11.0, z: 8.6, room: 'marketing', neighbors: ['mkt_hub', 'mkt_w2', 'mkt_e2'] },
  { id: 'mkt_w1', x: -13.2, z: 5.8, room: 'marketing', neighbors: ['mkt_hub'] },
  { id: 'mkt_e1', x: -8.6, z: 5.8, room: 'marketing', neighbors: ['mkt_hub'] },
  { id: 'mkt_w2', x: -13.2, z: 8.9, room: 'marketing', neighbors: ['mkt_mid'] },
  { id: 'mkt_e2', x: -8.6, z: 8.9, room: 'marketing', neighbors: ['mkt_mid'] },

  // === SHARED PRINTER AREA ===
  { id: 'prt_hub', x: -3.5, z: 4.4, room: 'printer_area', neighbors: ['d_prt', 'prt_front', 'prt_side'] },
  { id: 'prt_front', x: -3.5, z: 5.9, room: 'printer_area', neighbors: ['prt_hub'], activity: 'printer' },
  { id: 'prt_side', x: -2.2, z: 7.2, room: 'printer_area', neighbors: ['prt_hub'], activity: 'printer' },

  // === MEETING ROOM ===
  { id: 'meet_hub', x: 2.8, z: 4.4, room: 'meeting_room', neighbors: ['d_meet', 'meet_w', 'meet_e', 'meet_n1', 'meet_n2'] },
  { id: 'meet_n1', x: 1.2, z: 4.9, room: 'meeting_room', neighbors: ['meet_hub', 'meet_w'], activity: 'meeting' },
  { id: 'meet_n2', x: 4.3, z: 4.9, room: 'meeting_room', neighbors: ['meet_hub', 'meet_e'], activity: 'meeting' },
  { id: 'meet_w', x: 0.35, z: 7.2, room: 'meeting_room', neighbors: ['meet_hub', 'meet_n1', 'meet_s1', 'meet_s'], activity: 'meeting' },
  { id: 'meet_e', x: 5.3, z: 7.2, room: 'meeting_room', neighbors: ['meet_hub', 'meet_n2', 'meet_s2', 'meet_s'], activity: 'meeting' },
  { id: 'meet_s1', x: 1.6, z: 9.8, room: 'meeting_room', neighbors: ['meet_w', 'meet_s'], activity: 'meeting' },
  { id: 'meet_s2', x: 4.0, z: 9.8, room: 'meeting_room', neighbors: ['meet_e', 'meet_s'], activity: 'meeting' },
  { id: 'meet_s', x: 2.8, z: 9.8, room: 'meeting_room', neighbors: ['meet_w', 'meet_e', 'meet_s1', 'meet_s2'], activity: 'meeting' },

  // === SUPERVISOR OFFICE ===
  { id: 'sup_hub', x: 9.0, z: 5.0, room: 'supervisor', neighbors: ['d_sup', 'sup_desk'] },
  { id: 'sup_desk', x: 9.0, z: 6.9, room: 'supervisor', neighbors: ['sup_hub'] },

  // === OFFICE PANTRY ===
  { id: 'pan_hub', x: 13.7, z: 4.4, room: 'pantry', neighbors: ['d_pan', 'pan_water', 'pan_counter'] },
  { id: 'pan_water', x: 14.3, z: 8.2, room: 'pantry', neighbors: ['pan_hub', 'pan_counter'], activity: 'pantry' },
  { id: 'pan_counter', x: 13.5, z: 9.8, room: 'pantry', neighbors: ['pan_hub', 'pan_water'], activity: 'pantry' },
];

export class OfficeNavGraph {
  private nodes: Map<string, NavNode> = new Map();
  private byActivity: Map<string, NavNode[]> = new Map();

  constructor() {
    for (const n of RAW_NODES) {
      this.nodes.set(n.id, { ...n, neighbors: [...n.neighbors] });
      if (n.activity) {
        const list = this.byActivity.get(n.activity) ?? [];
        list.push(this.nodes.get(n.id)!);
        this.byActivity.set(n.activity, list);
      }
    }
    // Ensure bidirectional links
    for (const n of this.nodes.values()) {
      for (const nbId of n.neighbors) {
        const nb = this.nodes.get(nbId);
        if (nb && !nb.neighbors.includes(n.id)) {
          nb.neighbors.push(n.id);
        }
      }
    }
  }

  getNode(id: string): NavNode | undefined {
    return this.nodes.get(id);
  }

  getActivityNodes(activity: NonNullable<NavNode['activity']>): NavNode[] {
    return this.byActivity.get(activity) ?? [];
  }

  findNearestNode(x: number, z: number): NavNode {
    let best: NavNode | null = null;
    let bestD = Infinity;
    for (const n of this.nodes.values()) {
      const d = (n.x - x) * (n.x - x) + (n.z - z) * (n.z - z);
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    return best!;
  }

  findPath(startId: string, goalId: string): Point2D[] {
    const start = this.nodes.get(startId);
    const goal = this.nodes.get(goalId);
    if (!start || !goal) return [];
    if (startId === goalId) return [{ x: goal.x, z: goal.z }];

    const dist = new Map<string, number>();
    const prev = new Map<string, string>();
    const visited = new Set<string>();

    for (const id of this.nodes.keys()) dist.set(id, Infinity);
    dist.set(startId, 0);

    while (visited.size < this.nodes.size) {
      let curId: string | null = null;
      let curDist = Infinity;
      for (const [id, d] of dist.entries()) {
        if (!visited.has(id) && d < curDist) {
          curDist = d;
          curId = id;
        }
      }
      if (!curId || curDist === Infinity) break;
      if (curId === goalId) break;
      visited.add(curId);

      const curNode = this.nodes.get(curId)!;
      for (const nbId of curNode.neighbors) {
        if (visited.has(nbId)) continue;
        const nb = this.nodes.get(nbId);
        if (!nb) continue;
        const stepCost = Math.hypot(nb.x - curNode.x, nb.z - curNode.z);
        const alt = curDist + stepCost;
        if (alt < (dist.get(nbId) ?? Infinity)) {
          dist.set(nbId, alt);
          prev.set(nbId, curId);
        }
      }
    }

    if (!prev.has(goalId)) return [];
    const path: Point2D[] = [];
    let walk: string | undefined = goalId;
    while (walk) {
      const node = this.nodes.get(walk)!;
      path.push({ x: node.x, z: node.z });
      walk = prev.get(walk);
    }
    path.reverse();
    return path;
  }

  get nodeCount(): number {
    return this.nodes.size;
  }
}
