import type { Community, EntityType, GraphNode, RelationshipEdge, RelationshipStatus } from '../../src/types/darticle';
import { normalizeSearchText } from './engine';

export interface GraphFilterOptions {
  entityTypes?: EntityType[];
  relationshipTypes?: string[];
  verificationStatuses?: RelationshipStatus[];
  domains?: string[];
  searchQuery?: string;
}

export interface PositionedGraphNode extends GraphNode {
  tier?: number;
  clusterId?: string;
  hopDistance?: number;
  isClusterSummary?: boolean;
  collapsedCount?: number;
}

export interface LabelPlacement {
  nodeId: string;
  text: string;
  x: number;
  y: number;
  anchor: 'middle' | 'start' | 'end';
  dy: number;
  dx: number;
  visible: boolean;
  priority: number;
}

export interface PathDiscoveryResult {
  found: boolean;
  sourceId: string;
  targetId: string;
  shortestPathNodeIds: string[];
  shortestPathEdgeIds: string[];
  commonConnectionIds: string[];
  sharedOrganizationIds: string[];
  sharedCommunityIds: string[];
  mutualInvestmentOrgIds: string[];
  reasonFa: string;
}

const FUND_ORG_TYPES = new Set([
  'Venture Capital Firm',
  'Hedge Fund',
  'Investment Firm',
  'ETF',
  'Accelerator',
]);

export function classifyOrgEntityType(orgType: string): 'fund' | 'organization' {
  return FUND_ORG_TYPES.has(orgType) ? 'fund' : 'organization';
}

const RELATIONSHIP_FILTER_EQUIVALENTS: Record<string, string[]> = {
  founder: ['founder', 'co_founder', 'former_co_founder', 'family_co_founder'],
  co_founder: ['co_founder', 'former_co_founder', 'family_co_founder'],
  investor: ['investor', 'co_investor'],
  investee: ['investor', 'investee'],
  mentor: ['mentor'],
  mentee: ['mentee'],
  board_member: ['board_member'],
  current_employee: ['current_employee', 'ceo', 'executive'],
  former_employee: ['former_employee'],
  business_partner: ['business_partner', 'co_worker', 'public_collaboration'],
  co_investor: ['co_investor'],
  community_member: ['community_member'],
};

export function matchesRelationshipFilter(edgeType: string, selectedFilters: string[]): boolean {
  if (!selectedFilters || selectedFilters.length === 0) return true;
  for (const f of selectedFilters) {
    if (f === edgeType) return true;
    const eq = RELATIONSHIP_FILTER_EQUIVALENTS[f];
    if (eq && eq.includes(edgeType)) return true;
  }
  return false;
}

/**
 * Pure multi-dimensional filter for Knowledge Graph nodes & edges.
 */
export function filterGraphData(
  allNodes: GraphNode[],
  allEdges: RelationshipEdge[],
  filters: GraphFilterOptions
): { nodes: GraphNode[]; edges: RelationshipEdge[]; matchedSearchIds: Set<string> } {
  const entitySet = filters.entityTypes && filters.entityTypes.length > 0 ? new Set(filters.entityTypes) : null;
  const relFilters = filters.relationshipTypes && filters.relationshipTypes.length > 0 ? filters.relationshipTypes : [];
  const statusSet =
    filters.verificationStatuses && filters.verificationStatuses.length > 0
      ? new Set(filters.verificationStatuses)
      : null;
  const domainSet = filters.domains && filters.domains.length > 0 ? new Set(filters.domains) : null;

  const nodePass = new Map<string, GraphNode>();
  for (const n of allNodes) {
    if (entitySet && !entitySet.has(n.nodeType)) continue;
    if (domainSet) {
      const nodeDomains = n.domains && n.domains.length > 0 ? n.domains : [n.domain];
      if (!nodeDomains.some((d) => domainSet.has(d))) continue;
    }
    nodePass.set(n.id, n);
  }

  const edges = allEdges.filter((e) => {
    if (!nodePass.has(e.sourceId) || !nodePass.has(e.targetId)) return false;
    if (statusSet && !statusSet.has(e.status)) return false;
    if (relFilters.length > 0 && !matchesRelationshipFilter(e.relationshipType, relFilters)) return false;
    return true;
  });

  const searchQ = filters.searchQuery ? normalizeSearchText(filters.searchQuery) : '';
  const matchedSearchIds = new Set<string>();
  if (searchQ) {
    for (const n of nodePass.values()) {
      const hay = normalizeSearchText(`${n.label} ${n.labelEn}`);
      if (hay.includes(searchQ)) matchedSearchIds.add(n.id);
    }
  }

  // Recompute local filtered degrees
  const deg = new Map<string, number>();
  for (const e of edges) {
    deg.set(e.sourceId, (deg.get(e.sourceId) ?? 0) + 1);
    deg.set(e.targetId, (deg.get(e.targetId) ?? 0) + 1);
  }

  const nodes = Array.from(nodePass.values()).map((n) => ({
    ...n,
    degree: deg.get(n.id) ?? 0,
  }));

  return { nodes, edges, matchedSearchIds };
}

/**
 * Focus Mode: Progressive disclosure centered on a single entity.
 * Initially reveals ONLY direct (1st-degree) neighbors; expands 2nd-degree branches
 * strictly for explicitly expanded node IDs.
 */
export function buildFocusSubgraph(
  nodes: GraphNode[],
  edges: RelationshipEdge[],
  centerId: string,
  expandedBranchIds: Set<string>,
  width = 960,
  height = 580
): {
  nodes: PositionedGraphNode[];
  edges: RelationshipEdge[];
  expandableBranchIds: Set<string>;
} {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const centerNode = nodeMap.get(centerId) ?? nodes[0];
  if (!centerNode) {
    return { nodes: [], edges: [], expandableBranchIds: new Set() };
  }

  const actualCenterId = centerNode.id;
  const directEdges = edges.filter((e) => e.sourceId === actualCenterId || e.targetId === actualCenterId);
  const directNeighborIds = new Set<string>();
  for (const e of directEdges) {
    directNeighborIds.add(e.sourceId === actualCenterId ? e.targetId : e.sourceId);
  }

  const visibleIds = new Set<string>([actualCenterId, ...directNeighborIds]);
  const branchParents = new Map<string, string>(); // 2nd-degree nodeId -> parent 1st-degree nodeId
  const expandableBranchIds = new Set<string>();

  for (const neighborId of directNeighborIds) {
    const neighborEdges = edges.filter(
      (e) =>
        (e.sourceId === neighborId || e.targetId === neighborId) &&
        e.sourceId !== actualCenterId &&
        e.targetId !== actualCenterId
    );
    const secondHopCandidates = neighborEdges
      .map((e) => (e.sourceId === neighborId ? e.targetId : e.sourceId))
      .filter((id) => nodeMap.has(id) && !visibleIds.has(id));

    if (secondHopCandidates.length > 0) {
      expandableBranchIds.add(neighborId);
    }

    if (expandedBranchIds.has(neighborId)) {
      for (const secId of secondHopCandidates) {
        visibleIds.add(secId);
        if (!branchParents.has(secId)) branchParents.set(secId, neighborId);
      }
    }
  }

  const visibleEdges = edges.filter((e) => visibleIds.has(e.sourceId) && visibleIds.has(e.targetId));

  // Concentric radial layout minimizing crossings
  const cx = width / 2;
  const cy = height / 2;
  const ring1Radius = Math.min(width, height) * 0.30;
  const ring2Radius = Math.min(width, height) * 0.44;

  const ring1List = Array.from(directNeighborIds).sort((a, b) => a.localeCompare(b));
  const posMap = new Map<string, { x: number; y: number; hop: number }>();
  posMap.set(actualCenterId, { x: cx, y: cy, hop: 0 });

  const parentAngles = new Map<string, number>();
  ring1List.forEach((id, idx) => {
    const angle = (idx / Math.max(1, ring1List.length)) * Math.PI * 2 - Math.PI / 2;
    parentAngles.set(id, angle);
    posMap.set(id, {
      x: Math.round(cx + Math.cos(angle) * ring1Radius * 1.18),
      y: Math.round(cy + Math.sin(angle) * ring1Radius * 0.92),
      hop: 1,
    });
  });

  // Group 2nd-degree nodes around their parent's angular sector
  const childrenByParent = new Map<string, string[]>();
  for (const [childId, parentId] of branchParents.entries()) {
    const arr = childrenByParent.get(parentId) ?? [];
    arr.push(childId);
    childrenByParent.set(parentId, arr);
  }

  for (const [parentId, children] of childrenByParent.entries()) {
    const baseAngle = parentAngles.get(parentId) ?? 0;
    const spread = Math.min(0.9, 0.28 * children.length);
    children.sort((a, b) => a.localeCompare(b)).forEach((childId, idx) => {
      const offset = children.length === 1 ? 0 : ((idx / (children.length - 1)) - 0.5) * spread;
      const angle = baseAngle + offset;
      posMap.set(childId, {
        x: Math.round(Math.max(68, Math.min(width - 68, cx + Math.cos(angle) * ring2Radius * 1.32))),
        y: Math.round(Math.max(58, Math.min(height - 58, cy + Math.sin(angle) * ring2Radius * 0.96))),
        hop: 2,
      });
    });
  }

  const positionedNodes: PositionedGraphNode[] = Array.from(visibleIds)
    .map((id) => nodeMap.get(id))
    .filter((n): n is GraphNode => Boolean(n))
    .map((n) => {
      const p = posMap.get(n.id) ?? { x: cx, y: cy, hop: 1 };
      return {
        ...n,
        x: p.x,
        y: p.y,
        hopDistance: p.hop,
      };
    });

  return { nodes: positionedNodes, edges: visibleEdges, expandableBranchIds };
}

/**
 * Cluster Mode: Organizes entities around explicit curated communities.
 * Does NOT invent membership from weak/unrelated links.
 * Clusters can be expanded or collapsed individually.
 */
export function buildClusterGraph(
  nodes: GraphNode[],
  edges: RelationshipEdge[],
  communities: Community[],
  expandedClusterIds: Set<string>,
  width = 960,
  height = 580
): {
  nodes: PositionedGraphNode[];
  edges: RelationshipEdge[];
  clusterHubs: Array<{ id: string; label: string; x: number; y: number; radius: number; memberCount: number; expanded: boolean; domain: string }>;
} {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const activeCommunities = communities.filter((c) =>
    c.memberPersonIds.some((pid) => nodeMap.has(pid))
  );

  if (activeCommunities.length === 0) {
    return { nodes: [], edges: [], clusterHubs: [] };
  }

  const cols = Math.min(3, activeCommunities.length);
  const rows = Math.ceil(activeCommunities.length / cols);
  const cellW = (width - 120) / cols;
  const cellH = (height - 100) / rows;

  const positioned: PositionedGraphNode[] = [];
  const clusterHubs: Array<{
    id: string;
    label: string;
    x: number;
    y: number;
    radius: number;
    memberCount: number;
    expanded: boolean;
    domain: string;
  }> = [];

  const nodeToClusters = new Map<string, string[]>();
  const placedNodeIds = new Set<string>();

  activeCommunities.forEach((comm, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const hubX = Math.round(60 + cellW * (col + 0.5));
    const hubY = Math.round(55 + cellH * (row + 0.5));
    const members = comm.memberPersonIds.filter((pid) => nodeMap.has(pid));
    const isExpanded = expandedClusterIds.has(comm.id);

    clusterHubs.push({
      id: comm.id,
      label: comm.nameFa,
      x: hubX,
      y: hubY,
      radius: isExpanded ? Math.min(cellW, cellH) * 0.45 : 40,
      memberCount: members.length,
      expanded: isExpanded,
      domain: comm.domain,
    });

    for (const mId of members) {
      const list = nodeToClusters.get(mId) ?? [];
      list.push(comm.id);
      nodeToClusters.set(mId, list);
    }

    if (!isExpanded) {
      positioned.push({
        id: `cluster:${comm.id}`,
        label: comm.nameFa,
        labelEn: comm.name,
        nodeType: 'community',
        domain: comm.domain,
        verificationStatus: 'verified',
        shortBioFa: comm.descriptionFa,
        x: hubX,
        y: hubY,
        degree: members.length,
        memberCount: members.length,
        clusterId: comm.id,
        isClusterSummary: true,
        collapsedCount: members.length,
      });
    } else if (members.length > 8) {
      // Split large clusters cleanly into 2 well-spaced concentric rings to avoid node/label overlap
      const innerCount = Math.min(5, Math.floor(members.length * 0.36));
      const outerCount = members.length - innerCount;
      const innerR = Math.min(cellW, cellH) * 0.17;
      const outerR = Math.min(cellW, cellH) * 0.37;

      members.forEach((pid, mIdx) => {
        if (placedNodeIds.has(pid)) return;
        const n = nodeMap.get(pid)!;
        const isInner = mIdx < innerCount;
        const ringIdx = isInner ? mIdx : mIdx - innerCount;
        const ringTotal = isInner ? innerCount : outerCount;
        const r = isInner ? innerR : outerR;
        const angleOffset = isInner ? 0.35 : -Math.PI / 2;
        const angle = (ringIdx / Math.max(1, ringTotal)) * Math.PI * 2 + angleOffset;
        placedNodeIds.add(pid);
        positioned.push({
          ...n,
          x: Math.round(Math.max(58, Math.min(width - 58, hubX + Math.cos(angle) * r))),
          y: Math.round(Math.max(54, Math.min(height - 54, hubY + Math.sin(angle) * r))),
          clusterId: comm.id,
        });
      });
    } else {
      const orbitR = Math.min(cellW, cellH) * 0.33;
      members.forEach((pid, mIdx) => {
        if (placedNodeIds.has(pid)) return;
        const n = nodeMap.get(pid)!;
        const angle = (mIdx / Math.max(1, members.length)) * Math.PI * 2 - Math.PI / 2;
        placedNodeIds.add(pid);
        positioned.push({
          ...n,
          x: Math.round(Math.max(58, Math.min(width - 58, hubX + Math.cos(angle) * orbitR))),
          y: Math.round(Math.max(54, Math.min(height - 54, hubY + Math.sin(angle) * orbitR))),
          clusterId: comm.id,
        });
      });
    }
  });

  // Resolve edges between visible cluster summaries and expanded members
  const visibleMap = new Map(positioned.map((n) => [n.id, n]));
  const clusterEdges: RelationshipEdge[] = [];
  const seenBridgeKeys = new Set<string>();

  for (const e of edges) {
    if (e.relationshipType === 'community_member') continue;
    const srcDirect = visibleMap.has(e.sourceId) ? e.sourceId : null;
    const tgtDirect = visibleMap.has(e.targetId) ? e.targetId : null;
    const srcCluster = (nodeToClusters.get(e.sourceId) ?? [])[0];
    const tgtCluster = (nodeToClusters.get(e.targetId) ?? [])[0];

    const resolvedSrc = srcDirect ?? (srcCluster && visibleMap.has(`cluster:${srcCluster}`) ? `cluster:${srcCluster}` : null);
    const resolvedTgt = tgtDirect ?? (tgtCluster && visibleMap.has(`cluster:${tgtCluster}`) ? `cluster:${tgtCluster}` : null);

    if (!resolvedSrc || !resolvedTgt || resolvedSrc === resolvedTgt) continue;

    if (resolvedSrc.startsWith('cluster:') || resolvedTgt.startsWith('cluster:')) {
      const key = [resolvedSrc, resolvedTgt].sort().join('--');
      if (seenBridgeKeys.has(key)) continue;
      seenBridgeKeys.add(key);
      clusterEdges.push({
        ...e,
        id: `bridge-${key}`,
        sourceId: resolvedSrc,
        targetId: resolvedTgt,
        relationshipLabelFa: `ارتباط مستند بین‌خوشه‌ای (${e.relationshipLabelFa})`,
      });
    } else {
      clusterEdges.push(e);
    }
  }

  return { nodes: positioned, edges: clusterEdges, clusterHubs };
}

const DIRECTED_PARENT_TO_CHILD = new Set([
  'founder',
  'co_founder',
  'former_co_founder',
  'ceo',
  'investor',
  'mentor',
  'board_member',
  'current_employee',
  'former_employee',
]);

const DIRECTED_CHILD_TO_PARENT = new Set(['mentee', 'investee']);

/**
 * Hierarchy Mode: Builds semantic layered DAG ONLY for directional relationships
 * (Founders -> Companies, Investors -> Funds/Companies, Mentors -> Mentees, Boards/Employees).
 * Undirected peers are NOT forced into artificial hierarchy.
 */
export function buildHierarchyGraph(
  nodes: GraphNode[],
  edges: RelationshipEdge[],
  focusRootId?: string | null,
  width = 960,
  height = 580
): {
  nodes: PositionedGraphNode[];
  edges: RelationshipEdge[];
  omittedUndirectedCount: number;
} {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const directedEdges: RelationshipEdge[] = [];
  let omittedUndirectedCount = 0;

  for (const e of edges) {
    if (!nodeMap.has(e.sourceId) || !nodeMap.has(e.targetId)) continue;
    if (DIRECTED_PARENT_TO_CHILD.has(e.relationshipType)) {
      directedEdges.push(e);
    } else if (DIRECTED_CHILD_TO_PARENT.has(e.relationshipType)) {
      directedEdges.push(e);
    } else {
      omittedUndirectedCount++;
    }
  }

  // Optionally scope around focusRootId's connected directed component so hierarchy stays readable
  let activeEdges = directedEdges;
  if (focusRootId && nodeMap.has(focusRootId)) {
    const comp = new Set<string>([focusRootId]);
    let changed = true;
    let depth = 0;
    while (changed && depth < 3) {
      changed = false;
      depth++;
      for (const e of directedEdges) {
        if (comp.has(e.sourceId) && !comp.has(e.targetId)) {
          comp.add(e.targetId);
          changed = true;
        }
        if (comp.has(e.targetId) && !comp.has(e.sourceId)) {
          comp.add(e.sourceId);
          changed = true;
        }
      }
    }
    const scoped = directedEdges.filter((e) => comp.has(e.sourceId) && comp.has(e.targetId));
    if (scoped.length > 0) activeEdges = scoped;
  }

  const activeNodeIds = new Set<string>();
  for (const e of activeEdges) {
    activeNodeIds.add(e.sourceId);
    activeNodeIds.add(e.targetId);
  }

  // Assign semantic tiers:
  // Tier 0: Founders / Investors / Mentors (people leading or backing)
  // Tier 1: Organizations & Funds
  // Tier 2: Board / Employees / Mentees / Investees
  const tierMap = new Map<string, number>();
  for (const id of activeNodeIds) {
    const n = nodeMap.get(id)!;
    if (n.nodeType === 'organization' || n.nodeType === 'fund') {
      tierMap.set(id, 1);
    } else {
      const leads = activeEdges.some(
        (e) =>
          e.sourceId === id &&
          ['founder', 'co_founder', 'ceo', 'investor', 'mentor'].includes(e.relationshipType)
      );
      const reportsOrMentee = activeEdges.some(
        (e) =>
          (e.sourceId === id && ['former_employee', 'current_employee', 'mentee', 'board_member'].includes(e.relationshipType)) ||
          (e.targetId === id && ['mentor', 'investor'].includes(e.relationshipType))
      );
      if (leads && !reportsOrMentee) tierMap.set(id, 0);
      else if (reportsOrMentee && !leads) tierMap.set(id, 2);
      else tierMap.set(id, 0);
    }
  }

  const tiers: [string[], string[], string[]] = [[], [], []];
  for (const [id, tier] of tierMap.entries()) {
    tiers[Math.max(0, Math.min(2, tier))].push(id);
  }

  const tierY = [102, Math.round(height * 0.50), height - 102];
  const positioned: PositionedGraphNode[] = [];
  tiers.forEach((ids, tierIdx) => {
    const sorted = [...ids].sort((a, b) => a.localeCompare(b));
    const stepX = (width - 110) / Math.max(1, sorted.length);
    sorted.forEach((id, idx) => {
      const n = nodeMap.get(id)!;
      const x = sorted.length === 1 ? width / 2 : Math.round(55 + stepX * (idx + 0.5));
      const stagger = sorted.length > 7 && idx % 2 === 1 ? (tierIdx === 2 ? -22 : 22) : 0;
      positioned.push({
        ...n,
        x,
        y: Math.round(tierY[tierIdx] + stagger),
        tier: tierIdx,
      });
    });
  });

  return { nodes: positioned, edges: activeEdges, omittedUndirectedCount };
}

/**
 * Find Connection Mode: BFS shortest documented path + shared organizations,
 * shared communities, common direct connections, and mutual investments.
 */
export function findDocumentedConnection(
  nodes: GraphNode[],
  edges: RelationshipEdge[],
  communities: Community[],
  sourceId: string,
  targetId: string
): PathDiscoveryResult {
  const base: PathDiscoveryResult = {
    found: false,
    sourceId,
    targetId,
    shortestPathNodeIds: [],
    shortestPathEdgeIds: [],
    commonConnectionIds: [],
    sharedOrganizationIds: [],
    sharedCommunityIds: [],
    mutualInvestmentOrgIds: [],
    reasonFa: 'بین این دو موجودیت مسیر مستند و تاییدشده‌ای یافت نشد.',
  };

  if (!sourceId || !targetId || sourceId === targetId) {
    return {
      ...base,
      reasonFa: 'لطفاً دو موجودیت متفاوت را برای کشف مسیر ارتباط انتخاب کنید.',
    };
  }

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  if (!nodeMap.has(sourceId) || !nodeMap.has(targetId)) {
    return {
      ...base,
      reasonFa: 'یکی از دو موجودیت انتخاب‌شده با فیلترهای فعلی در گراف فعال نیست.',
    };
  }

  // Adjacency list over documented interpersonal/institutional relationship edges
  // (shared communities are reported separately via sharedCommunityIds)
  const adj = new Map<string, Array<{ nextId: string; edge: RelationshipEdge }>>();
  for (const e of edges) {
    if (e.relationshipType === 'community_member') continue;
    if (!nodeMap.has(e.sourceId) || !nodeMap.has(e.targetId)) continue;
    const listA = adj.get(e.sourceId) ?? [];
    listA.push({ nextId: e.targetId, edge: e });
    adj.set(e.sourceId, listA);

    const listB = adj.get(e.targetId) ?? [];
    listB.push({ nextId: e.sourceId, edge: e });
    adj.set(e.targetId, listB);
  }

  // BFS shortest path
  const queue: string[] = [sourceId];
  const visited = new Set<string>([sourceId]);
  const parent = new Map<string, { prevId: string; edgeId: string }>();

  let reached = false;
  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr === targetId) {
      reached = true;
      break;
    }
    for (const step of adj.get(curr) ?? []) {
      if (!visited.has(step.nextId)) {
        visited.add(step.nextId);
        parent.set(step.nextId, { prevId: curr, edgeId: step.edge.id });
        queue.push(step.nextId);
      }
    }
  }

  const shortestPathNodeIds: string[] = [];
  const shortestPathEdgeIds: string[] = [];
  if (reached) {
    let cur = targetId;
    shortestPathNodeIds.unshift(cur);
    while (cur !== sourceId) {
      const p = parent.get(cur);
      if (!p) break;
      shortestPathEdgeIds.unshift(p.edgeId);
      shortestPathNodeIds.unshift(p.prevId);
      cur = p.prevId;
    }
  }

  // Common direct connections, shared organizations, mutual investments
  const neighborsA = new Set((adj.get(sourceId) ?? []).map((x) => x.nextId));
  const neighborsB = new Set((adj.get(targetId) ?? []).map((x) => x.nextId));
  const commonConnectionIds = Array.from(neighborsA).filter((id) => neighborsB.has(id));

  const orgIdsA = new Set((nodeMap.get(sourceId)?.organizations ?? []).map((o) => o.id));
  const orgIdsB = new Set((nodeMap.get(targetId)?.organizations ?? []).map((o) => o.id));
  const sharedOrganizationIds = Array.from(
    new Set([
      ...commonConnectionIds.filter((id) => {
        const t = nodeMap.get(id)?.nodeType;
        return t === 'organization' || t === 'fund';
      }),
      ...Array.from(orgIdsA).filter((id) => orgIdsB.has(id)),
    ])
  );

  const mutualInvestmentOrgIds = commonConnectionIds.filter((id) => {
    const eA = (adj.get(sourceId) ?? []).find((x) => x.nextId === id)?.edge;
    const eB = (adj.get(targetId) ?? []).find((x) => x.nextId === id)?.edge;
    const invTypes = new Set(['investor', 'co_investor', 'investee', 'board_member', 'founder', 'co_founder']);
    return eA && eB && (invTypes.has(eA.relationshipType) || invTypes.has(eB.relationshipType));
  });

  const sharedCommunityIds = communities
    .filter((c) => c.memberPersonIds.includes(sourceId) && c.memberPersonIds.includes(targetId))
    .map((c) => c.id);

  const found =
    reached ||
    commonConnectionIds.length > 0 ||
    sharedOrganizationIds.length > 0 ||
    sharedCommunityIds.length > 0;

  return {
    found,
    sourceId,
    targetId,
    shortestPathNodeIds,
    shortestPathEdgeIds,
    commonConnectionIds,
    sharedOrganizationIds,
    sharedCommunityIds,
    mutualInvestmentOrgIds,
    reasonFa: found
      ? reached
        ? `کوتاه‌ترین مسیر مستند با ${shortestPathEdgeIds.length} پیوند یافت شد.`
        : 'ارتباط غیرمستقیم از طریق نهاد یا جامعه فکری مشترک یافت شد.'
      : 'هیچ مسیر تاییدشده یا ارتباط مستندی میان این دو موجودیت در داده‌های فعلی یافت نشد.',
  };
}

/**
 * Computes curved quadratic Bezier SVG path to avoid edge overlap and improve readability.
 */
export function computeCurvedEdgePath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  pairIndex = 0,
  pairTotal = 1
): { d: string; midX: number; midY: number } {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));
  const nx = -dy / dist;
  const ny = dx / dist;

  // Gentle consistent arc even for single edges, fanned for parallel edges
  const baseCurve = pairTotal > 1 ? (pairIndex - (pairTotal - 1) / 2) * 34 : Math.min(26, dist * 0.08);
  const cx = (x1 + x2) / 2 + nx * baseCurve;
  const cy = (y1 + y2) / 2 + ny * baseCurve;

  // Quadratic midpoint at t=0.5
  const midX = 0.25 * x1 + 0.5 * cx + 0.25 * x2;
  const midY = 0.25 * y1 + 0.5 * cy + 0.25 * y2;

  return {
    d: `M ${x1} ${y1} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2} ${y2}`,
    midX,
    midY,
  };
}

/**
 * Intelligent Label Management & Bounding-Box Collision Detection.
 * Ensures selected, hovered, path-highlighted, and 1st-degree nodes remain visible
 * while gracefully hiding lower-priority labels when zoomed out or colliding.
 */
export function resolveIntelligentLabels(
  items: Array<{
    node: PositionedGraphNode;
    radius: number;
    isSelected: boolean;
    isHovered: boolean;
    isNeighbor: boolean;
    isSearchHit: boolean;
    isPathNode: boolean;
  }>,
  zoom: number
): Record<string, LabelPlacement> {
  const scored = items.map((it) => {
    let priority = 15;
    if (it.isSelected) priority = 100;
    else if (it.isHovered || it.isSearchHit || it.isPathNode) priority = 92;
    else if (it.node.isClusterSummary) priority = 88;
    else if (it.isNeighbor) priority = 75;
    else if (it.node.nodeType === 'organization' || it.node.nodeType === 'fund') priority = 55;
    else if (it.node.degree >= 3) priority = 40;

    return { ...it, priority };
  });

  // Sort descending by priority so critical labels reserve space first
  scored.sort((a, b) => b.priority - a.priority || b.node.degree - a.node.degree);

  const placedBoxes: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  const out: Record<string, LabelPlacement> = {};
  const scaleFactor = Math.max(0.75, zoom);

  for (const item of scored) {
    const forceShow = item.priority >= 88;
    // Hide low-priority labels when zoomed out
    if (!forceShow && zoom < 0.82 && item.priority < 70) {
      out[item.node.id] = {
        nodeId: item.node.id,
        text: item.node.label,
        x: item.node.x,
        y: item.node.y,
        anchor: 'middle',
        dy: item.radius + 15,
        dx: 0,
        visible: false,
        priority: item.priority,
      };
      continue;
    }

    const estW = (Math.max(4, item.node.label.length) * 6.8 + 10) / scaleFactor;
    const estH = 16 / scaleFactor;

    const candidates: Array<{ dx: number; dy: number; anchor: 'middle' | 'start' | 'end' }> = [
      { dx: 0, dy: item.radius + 15, anchor: 'middle' },
      { dx: 0, dy: -(item.radius + 8), anchor: 'middle' },
      { dx: item.radius + 8, dy: 4, anchor: 'start' },
      { dx: -(item.radius + 8), dy: 4, anchor: 'end' },
    ];

    let chosen: { dx: number; dy: number; anchor: 'middle' | 'start' | 'end' } | null = null;
    for (const cand of candidates) {
      const cx =
        cand.anchor === 'middle'
          ? item.node.x + cand.dx
          : cand.anchor === 'start'
          ? item.node.x + cand.dx + estW / 2
          : item.node.x + cand.dx - estW / 2;
      const cy = item.node.y + cand.dy - 4;
      const box = {
        x1: cx - estW / 2,
        y1: cy - estH / 2,
        x2: cx + estW / 2,
        y2: cy + estH / 2,
      };

      const collides = placedBoxes.some(
        (b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2)
      );
      if (!collides) {
        chosen = cand;
        placedBoxes.push(box);
        break;
      }
    }

    if (!chosen && forceShow) {
      chosen = candidates[0];
      placedBoxes.push({
        x1: item.node.x - estW / 2,
        y1: item.node.y + chosen.dy - estH,
        x2: item.node.x + estW / 2,
        y2: item.node.y + chosen.dy,
      });
    }

    out[item.node.id] = {
      nodeId: item.node.id,
      text: item.node.label,
      x: item.node.x,
      y: item.node.y,
      anchor: chosen?.anchor ?? 'middle',
      dy: chosen?.dy ?? item.radius + 15,
      dx: chosen?.dx ?? 0,
      visible: Boolean(chosen),
      priority: item.priority,
    };
  }

  return out;
}
