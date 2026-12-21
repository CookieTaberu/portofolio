/**
 * Acyclic Prerequisite DAG Validator & Remediation Engine.
 *
 * Detects cycles, identifies missing prerequisites for any learning target,
 * and computes shared root blockers to remediate weak targets efficiently.
 */

import { MASTERY_RANK, type MasteryRecord, type MasteryState } from './mastery';

export interface PrerequisiteEdge {
  /** Upstream foundational target required first. */
  prerequisiteId: string;
  /** Downstream target that depends on `prerequisiteId`. */
  targetId: string;
  /** Optional strength indicator. Default: 'required'. */
  strength?: 'required' | 'recommended';
}

export interface CycleReport {
  hasCycle: boolean;
  cycles: string[][];
  topologicalOrder: string[];
  nodesInCycle: string[];
}

export interface MissingPrerequisite {
  prerequisiteId: string;
  currentState: MasteryState;
  requiredState: MasteryState;
  strength: 'required' | 'recommended';
  depth: number;
  blockedTargetId: string;
}

export interface RemediationItem {
  prerequisiteId: string;
  currentState: MasteryState;
  unblocksTargets: string[];
  impactScore: number;
  reason: string;
}

function getStateFromMap(
  map: ReadonlyMap<string, MasteryState | MasteryRecord> | Record<string, MasteryState | MasteryRecord>,
  id: string
): MasteryState {
  const entry: MasteryState | MasteryRecord | undefined =
    map instanceof Map
      ? map.get(id)
      : (map as Record<string, MasteryState | MasteryRecord>)[id];
  if (!entry) return 'not_started';
  return typeof entry === 'string' ? entry : entry.state;
}

/**
 * Validate that prerequisite edges form a DAG (directed acyclic graph).
 * Returns topological order when acyclic, and concrete cycle paths when cyclic.
 */
export function detectCycles(edges: readonly PrerequisiteEdge[]): CycleReport {
  const adjacency = new Map<string, string[]>();
  const inDegree = new Map<string, number>();
  const allNodes = new Set<string>();

  for (const edge of edges) {
    allNodes.add(edge.prerequisiteId);
    allNodes.add(edge.targetId);
    if (!adjacency.has(edge.prerequisiteId)) adjacency.set(edge.prerequisiteId, []);
    adjacency.get(edge.prerequisiteId)!.push(edge.targetId);
    inDegree.set(edge.targetId, (inDegree.get(edge.targetId) ?? 0) + 1);
    if (!inDegree.has(edge.prerequisiteId)) inDegree.set(edge.prerequisiteId, 0);
  }

  // Kahn's algorithm for topological ordering & cycle detection.
  const queue: string[] = [];
  for (const node of allNodes) {
    if ((inDegree.get(node) ?? 0) === 0) queue.push(node);
  }

  const topologicalOrder: string[] = [];
  while (queue.length > 0) {
    const current = queue.shift()!;
    topologicalOrder.push(current);
    for (const next of adjacency.get(current) ?? []) {
      const deg = (inDegree.get(next) ?? 0) - 1;
      inDegree.set(next, deg);
      if (deg === 0) queue.push(next);
    }
  }

  if (topologicalOrder.length === allNodes.size) {
    return {
      hasCycle: false,
      cycles: [],
      topologicalOrder,
      nodesInCycle: [],
    };
  }

  // Extract concrete cycle paths via DFS coloring (0=unvisited, 1=visiting, 2=done).
  const color = new Map<string, 0 | 1 | 2>();
  const stack: string[] = [];
  const cycles: string[][] = [];
  const seenCycleKeys = new Set<string>();
  const nodesInCycleSet = new Set<string>();

  const dfs = (node: string) => {
    color.set(node, 1);
    stack.push(node);

    for (const next of adjacency.get(node) ?? []) {
      const c = color.get(next) ?? 0;
      if (c === 1) {
        const startIdx = stack.indexOf(next);
        if (startIdx >= 0) {
          const cycle = [...stack.slice(startIdx), next];
          const key = cycle.slice(0, -1).sort().join('->');
          if (!seenCycleKeys.has(key)) {
            seenCycleKeys.add(key);
            cycles.push(cycle);
            for (const n of cycle) nodesInCycleSet.add(n);
          }
        }
      } else if (c === 0) {
        dfs(next);
      }
    }

    stack.pop();
    color.set(node, 2);
  };

  for (const node of allNodes) {
    if ((color.get(node) ?? 0) === 0) dfs(node);
  }

  return {
    hasCycle: true,
    cycles,
    topologicalOrder,
    nodesInCycle: Array.from(nodesInCycleSet),
  };
}

/**
 * Find missing prerequisites for `targetId` whose mastery state is below `minState`.
 */
export function getMissingPrerequisites(
  targetId: string,
  masteryMap:
    | ReadonlyMap<string, MasteryState | MasteryRecord>
    | Record<string, MasteryState | MasteryRecord>,
  edges: readonly PrerequisiteEdge[],
  opts?: {
    minState?: MasteryState;
    includeTransitive?: boolean;
    includeRecommended?: boolean;
  }
): MissingPrerequisite[] {
  const minState: MasteryState = opts?.minState ?? 'developing';
  const minRank = MASTERY_RANK[minState];
  const includeTransitive = opts?.includeTransitive ?? false;
  const includeRecommended = opts?.includeRecommended ?? false;

  const incoming = new Map<string, PrerequisiteEdge[]>();
  for (const edge of edges) {
    if (!includeRecommended && edge.strength === 'recommended') continue;
    if (!incoming.has(edge.targetId)) incoming.set(edge.targetId, []);
    incoming.get(edge.targetId)!.push(edge);
  }

  const missing: MissingPrerequisite[] = [];
  const visited = new Set<string>([targetId]);
  const queue: Array<{ node: string; depth: number }> = [{ node: targetId, depth: 0 }];

  while (queue.length > 0) {
    const { node, depth } = queue.shift()!;
    for (const edge of incoming.get(node) ?? []) {
      const prereqId = edge.prerequisiteId;
      if (visited.has(prereqId)) continue;
      visited.add(prereqId);

      const currentState = getStateFromMap(masteryMap, prereqId);
      const isDeficient =
        currentState === 'needs_review' || MASTERY_RANK[currentState] < minRank;

      if (isDeficient) {
        missing.push({
          prerequisiteId: prereqId,
          currentState,
          requiredState: minState,
          strength: edge.strength ?? 'required',
          depth: depth + 1,
          blockedTargetId: targetId,
        });
      }

      if (includeTransitive) {
        queue.push({ node: prereqId, depth: depth + 1 });
      }
    }
  }

  return missing.sort((a, b) => b.depth - a.depth || MASTERY_RANK[a.currentState] - MASTERY_RANK[b.currentState]);
}

/**
 * Given a set of weak target IDs, trace their prerequisites and rank the shared
 * foundational blockers that unblock the most struggling items first.
 */
export function getPrerequisiteRemediation(
  weakTargetIds: readonly string[],
  edges: readonly PrerequisiteEdge[],
  masteryMap?:
    | ReadonlyMap<string, MasteryState | MasteryRecord>
    | Record<string, MasteryState | MasteryRecord>,
  minState: MasteryState = 'developing'
): RemediationItem[] {
  const unblocks = new Map<string, Set<string>>();
  const incoming = new Map<string, PrerequisiteEdge[]>();

  for (const edge of edges) {
    if (!incoming.has(edge.targetId)) incoming.set(edge.targetId, []);
    incoming.get(edge.targetId)!.push(edge);
  }

  for (const weakId of weakTargetIds) {
    const visited = new Set<string>([weakId]);
    const queue = [weakId];

    while (queue.length > 0) {
      const current = queue.shift()!;
      for (const edge of incoming.get(current) ?? []) {
        const prereq = edge.prerequisiteId;
        if (visited.has(prereq)) continue;
        visited.add(prereq);

        const state = masteryMap ? getStateFromMap(masteryMap, prereq) : 'not_started';
        const needsWork =
          !masteryMap || state === 'needs_review' || MASTERY_RANK[state] < MASTERY_RANK[minState];

        if (needsWork) {
          if (!unblocks.has(prereq)) unblocks.set(prereq, new Set());
          unblocks.get(prereq)!.add(weakId);
        }

        queue.push(prereq);
      }
    }
  }

  const items: RemediationItem[] = [];
  for (const [prereqId, targets] of unblocks.entries()) {
    const currentState = masteryMap ? getStateFromMap(masteryMap, prereqId) : 'not_started';
    const targetList = Array.from(targets);
    const urgencyBonus =
      currentState === 'needs_review' ? 2 : currentState === 'not_started' ? 1.5 : 1;

    items.push({
      prerequisiteId: prereqId,
      currentState,
      unblocksTargets: targetList,
      impactScore: Math.round(targetList.length * urgencyBonus * 10) / 10,
      reason: `Strengthening ${prereqId} (${currentState}) unblocks ${targetList.length} weak target${targetList.length === 1 ? '' : 's'}: ${targetList.slice(0, 3).join(', ')}${targetList.length > 3 ? '…' : ''}.`,
    });
  }

  return items.sort((a, b) => b.impactScore - a.impactScore || b.unblocksTargets.length - a.unblocksTargets.length);
}
