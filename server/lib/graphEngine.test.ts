import test from 'node:test';
import assert from 'node:assert/strict';
import type { Community, GraphNode, RelationshipEdge } from '../../src/types/darticle';
import {
  buildClusterGraph,
  buildFocusSubgraph,
  buildHierarchyGraph,
  classifyOrgEntityType,
  computeCurvedEdgePath,
  filterGraphData,
  findDocumentedConnection,
  resolveIntelligentLabels,
} from './graphEngine';

function makeNode(
  id: string,
  nodeType: GraphNode['nodeType'],
  domain = 'ai',
  label?: string
): GraphNode {
  return {
    id,
    label: label ?? id,
    labelEn: id,
    nodeType,
    domain,
    domains: [domain],
    verificationStatus: 'verified',
    x: 100,
    y: 100,
    degree: 1,
  };
}

function makeEdge(
  id: string,
  sourceId: string,
  targetId: string,
  relationshipType: string,
  status: RelationshipEdge['status'] = 'confirmed'
): RelationshipEdge {
  return {
    id,
    sourceId,
    targetId,
    sourceType: 'person',
    targetType: 'organization',
    relationshipType,
    relationshipLabelFa: `${relationshipType}-${id}`,
    status,
    evidenceSource: 'Test Registry',
    evidenceUrl: 'https://example.com/evidence',
    startDate: '2020-01-01',
    endDate: null,
    confidence: 0.95,
    notes: null,
  };
}

const SAMPLE_NODES: GraphNode[] = [
  makeNode('sam-altman', 'person', 'ai', 'سم آلتمن'),
  makeNode('paul-graham', 'person', 'startups', 'پل گراهام'),
  makeNode('peter-thiel', 'person', 'startups', 'پیتر تیل'),
  makeNode('jensen-huang', 'person', 'ai', 'جنسن هوانگ'),
  makeNode('patrick-collison', 'person', 'startups', 'پاتریک کالیسون'),
  makeNode('warren-buffett', 'person', 'finance', 'وارن بافت'),
  makeNode('charlie-munger', 'person', 'finance', 'چارلی مانگر'),
  makeNode('openai', 'organization', 'ai', 'اوپن‌ای‌آی'),
  makeNode('nvidia', 'organization', 'ai', 'انویدیا'),
  makeNode('stripe', 'organization', 'startups', 'استرایپ'),
  makeNode('sequoia', 'fund', 'startups', 'سکویا کپیتال'),
  makeNode('berkshire', 'organization', 'finance', 'برکشایر هاتاوی'),
  makeNode('ai-pioneers', 'community', 'ai', 'رهبران هوش مصنوعی'),
];

const SAMPLE_EDGES: RelationshipEdge[] = [
  makeEdge('e1', 'sam-altman', 'openai', 'co_founder', 'confirmed'),
  makeEdge('e2', 'paul-graham', 'sam-altman', 'mentor', 'confirmed'),
  makeEdge('e3', 'paul-graham', 'patrick-collison', 'investor', 'confirmed'),
  makeEdge('e4', 'patrick-collison', 'stripe', 'co_founder', 'confirmed'),
  makeEdge('e5', 'sequoia', 'stripe', 'investor', 'confirmed'),
  makeEdge('e6', 'sequoia', 'nvidia', 'investor', 'confirmed'),
  makeEdge('e7', 'jensen-huang', 'nvidia', 'founder', 'confirmed'),
  makeEdge('e8', 'peter-thiel', 'sam-altman', 'co_investor', 'documented'),
  makeEdge('e9', 'warren-buffett', 'charlie-munger', 'business_partner', 'confirmed'),
  makeEdge('e10', 'warren-buffett', 'berkshire', 'founder', 'confirmed'),
  makeEdge('e11', 'charlie-munger', 'berkshire', 'board_member', 'confirmed'),
  makeEdge('e12', 'sam-altman', 'ai-pioneers', 'community_member', 'confirmed'),
  makeEdge('e13', 'patrick-collison', 'peter-thiel', 'co_investor', 'inferred'),
];

const SAMPLE_COMMUNITIES: Community[] = [
  {
    id: 'ai-pioneers',
    name: 'Frontier AI Leaders',
    nameFa: 'رهبران هوش مصنوعی',
    descriptionFa: 'AI Cluster',
    domain: 'ai',
    memberPersonIds: ['sam-altman', 'jensen-huang'],
  },
  {
    id: 'value-investing',
    name: 'Value Investing',
    nameFa: 'سرمایه‌گذاری ارزشی',
    descriptionFa: 'Finance Cluster',
    domain: 'finance',
    memberPersonIds: ['warren-buffett', 'charlie-munger'],
  },
];

test('classifyOrgEntityType distinguishes funds from operating companies', () => {
  assert.equal(classifyOrgEntityType('Venture Capital Firm'), 'fund');
  assert.equal(classifyOrgEntityType('Hedge Fund'), 'fund');
  assert.equal(classifyOrgEntityType('Public Company'), 'organization');
  assert.equal(classifyOrgEntityType('Institution'), 'organization');
});

test('filterGraphData supports multi-axis filtering across entity type, relationship type, status, domain, and search', () => {
  const fundOnly = filterGraphData(SAMPLE_NODES, SAMPLE_EDGES, { entityTypes: ['fund', 'organization'] });
  assert.equal(fundOnly.nodes.some((n) => n.id === 'sequoia'), true);
  assert.equal(fundOnly.nodes.some((n) => n.id === 'sam-altman'), false);
  // Edges remain between sequoia and stripe / nvidia
  assert.equal(fundOnly.edges.length, 2);

  const inferredOnly = filterGraphData(SAMPLE_NODES, SAMPLE_EDGES, { verificationStatuses: ['inferred'] });
  assert.deepEqual(
    inferredOnly.edges.map((e) => e.id),
    ['e13']
  );

  const financeDomain = filterGraphData(SAMPLE_NODES, SAMPLE_EDGES, { domains: ['finance'] });
  assert.equal(financeDomain.nodes.every((n) => n.domain === 'finance'), true);
  assert.equal(financeDomain.edges.length, 3);

  const searchRes = filterGraphData(SAMPLE_NODES, SAMPLE_EDGES, { searchQuery: 'سکویا' });
  assert.equal(searchRes.matchedSearchIds.has('sequoia'), true);
});

test('buildFocusSubgraph shows only direct connections initially and supports 2nd-degree expansion & collapse', () => {
  const initial = buildFocusSubgraph(SAMPLE_NODES, SAMPLE_EDGES, 'sam-altman', new Set());
  const initialIds = new Set(initial.nodes.map((n) => n.id));
  assert.equal(initialIds.has('sam-altman'), true);
  assert.equal(initialIds.has('openai'), true);
  assert.equal(initialIds.has('paul-graham'), true);
  assert.equal(initialIds.has('peter-thiel'), true);
  // 2nd-degree patrick-collison and global warren-buffett must NOT be shown initially
  assert.equal(initialIds.has('patrick-collison'), false);
  assert.equal(initialIds.has('warren-buffett'), false);
  assert.equal(initial.expandableBranchIds.has('paul-graham'), true);

  // Expand paul-graham's 2nd-degree branch -> reveals patrick-collison
  const expanded = buildFocusSubgraph(
    SAMPLE_NODES,
    SAMPLE_EDGES,
    'sam-altman',
    new Set(['paul-graham'])
  );
  const expandedIds = new Set(expanded.nodes.map((n) => n.id));
  assert.equal(expandedIds.has('patrick-collison'), true);

  // Collapse branch -> hides patrick-collison again
  const collapsed = buildFocusSubgraph(SAMPLE_NODES, SAMPLE_EDGES, 'sam-altman', new Set());
  assert.equal(collapsed.nodes.some((n) => n.id === 'patrick-collison'), false);
});

test('buildClusterGraph groups curated clusters cleanly with individual expand/collapse', () => {
  const collapsed = buildClusterGraph(SAMPLE_NODES, SAMPLE_EDGES, SAMPLE_COMMUNITIES, new Set());
  assert.equal(collapsed.nodes.length, 2);
  assert.equal(collapsed.nodes.every((n) => n.isClusterSummary), true);
  assert.equal(collapsed.nodes.find((n) => n.clusterId === 'ai-pioneers')?.collapsedCount, 2);

  const partial = buildClusterGraph(
    SAMPLE_NODES,
    SAMPLE_EDGES,
    SAMPLE_COMMUNITIES,
    new Set(['ai-pioneers'])
  );
  assert.equal(partial.nodes.some((n) => n.id === 'sam-altman'), true);
  assert.equal(partial.nodes.some((n) => n.id === 'jensen-huang'), true);
  assert.equal(partial.nodes.some((n) => n.id === 'cluster:value-investing'), true);
});

test('buildHierarchyGraph tiers directional relationships and omits undirected peer/community edges', () => {
  const hier = buildHierarchyGraph(SAMPLE_NODES, SAMPLE_EDGES, 'warren-buffett');
  const tMap = new Map(hier.nodes.map((n) => [n.id, n.tier]));
  assert.equal(tMap.get('warren-buffett'), 0);
  assert.equal(tMap.get('berkshire'), 1);
  assert.equal(tMap.get('charlie-munger'), 2);
  // e8 (co_investor), e9 (business_partner), e12 (community_member), e13 (co_investor) omitted
  assert.equal(hier.omittedUndirectedCount, 4);
});

test('findDocumentedConnection discovers shortest documented path and handles disconnected entities explicitly', () => {
  const pathRes = findDocumentedConnection(
    SAMPLE_NODES,
    SAMPLE_EDGES,
    SAMPLE_COMMUNITIES,
    'jensen-huang',
    'sam-altman'
  );
  assert.equal(pathRes.found, true);
  assert.equal(pathRes.shortestPathNodeIds[0], 'jensen-huang');
  assert.equal(pathRes.shortestPathNodeIds[pathRes.shortestPathNodeIds.length - 1], 'sam-altman');
  assert.deepEqual(pathRes.sharedCommunityIds, ['ai-pioneers']);

  const disconnected = findDocumentedConnection(
    SAMPLE_NODES,
    SAMPLE_EDGES,
    SAMPLE_COMMUNITIES,
    'warren-buffett',
    'jensen-huang'
  );
  assert.equal(disconnected.found, false);
  assert.equal(disconnected.shortestPathNodeIds.length, 0);
  assert.ok(disconnected.reasonFa.length > 10);
});

test('resolveIntelligentLabels avoids bounding-box collisions and hides low-priority labels when zoomed out', () => {
  const tightNodes = [
    makeNode('center', 'person', 'ai', 'مرکز گراف'),
    makeNode('near-low', 'person', 'ai', 'گره فرعی نزدیک'),
  ];
  tightNodes[0].x = 400;
  tightNodes[0].y = 300;
  tightNodes[1].x = 405;
  tightNodes[1].y = 305;

  const res = resolveIntelligentLabels(
    [
      {
        node: tightNodes[0],
        radius: 18,
        isSelected: true,
        isHovered: false,
        isNeighbor: false,
        isSearchHit: false,
        isPathNode: false,
      },
      {
        node: tightNodes[1],
        radius: 12,
        isSelected: false,
        isHovered: false,
        isNeighbor: false,
        isSearchHit: false,
        isPathNode: false,
      },
    ],
    0.7
  );

  assert.equal(res['center'].visible, true);
  assert.equal(res['near-low'].visible, false);

  const curveA = computeCurvedEdgePath(100, 100, 400, 300, 0, 2);
  const curveB = computeCurvedEdgePath(100, 100, 400, 300, 1, 2);
  assert.notEqual(curveA.d, curveB.d);
});

test('Large graph performance: 250 nodes & 600 edges filter, focus, and resolve labels under 100ms', () => {
  const nodes: GraphNode[] = [];
  const edges: RelationshipEdge[] = [];
  for (let i = 0; i < 250; i++) {
    nodes.push(
      makeNode(
        `n-${i}`,
        i % 5 === 0 ? 'organization' : i % 7 === 0 ? 'fund' : 'person',
        i % 3 === 0 ? 'ai' : i % 3 === 1 ? 'finance' : 'startups',
        `موجودیت ${i}`
      )
    );
  }
  for (let i = 0; i < 600; i++) {
    const src = nodes[i % 250].id;
    const tgt = nodes[(i * 7 + 3) % 250].id;
    if (src !== tgt) {
      edges.push(makeEdge(`edge-${i}`, src, tgt, i % 2 === 0 ? 'investor' : 'co_investor'));
    }
  }

  const t0 = performance.now();
  const filtered = filterGraphData(nodes, edges, { domains: ['ai', 'startups'] });
  const focused = buildFocusSubgraph(filtered.nodes, filtered.edges, 'n-0', new Set(['n-3']));
  resolveIntelligentLabels(
    focused.nodes.map((n, idx) => ({
      node: n,
      radius: 14,
      isSelected: idx === 0,
      isHovered: false,
      isNeighbor: idx > 0,
      isSearchHit: false,
      isPathNode: false,
    })),
    1.0
  );
  const elapsedMs = performance.now() - t0;
  assert.ok(elapsedMs < 100, `Expected <100ms for 250 nodes & 600 edges, got ${elapsedMs.toFixed(2)}ms`);
});
