import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Community, GraphNode, RelationshipEdge } from '../../src/types/darticle';
import {
  buildClusterGraph,
  buildFocusSubgraph,
  buildHierarchyGraph,
  computeCurvedEdgePath,
  findDocumentedConnection,
  resolveIntelligentLabels,
} from './graphEngine';

const NODES: GraphNode[] = [
  { id: 'warren-buffett', label: 'وارن بافت', labelEn: 'Warren Buffett', nodeType: 'person', domain: 'finance', verificationStatus: 'verified', organizations: [{ id: 'berkshire', name: 'Berkshire Hathaway', role: 'CEO', isCurrent: true }], x: 100, y: 100, degree: 2 },
  { id: 'charlie-munger', label: 'چارلی مانگر', labelEn: 'Charlie Munger', nodeType: 'person', domain: 'finance', verificationStatus: 'verified', organizations: [{ id: 'berkshire', name: 'Berkshire Hathaway', role: 'Vice Chairman', isCurrent: false }], x: 200, y: 100, degree: 2 },
  { id: 'berkshire', label: 'برکشایر هاتاوی', labelEn: 'Berkshire Hathaway', nodeType: 'organization', domain: 'finance', verificationStatus: 'verified', x: 150, y: 200, degree: 2 },
  { id: 'mohnish-pabrai', label: 'مونیش پابرای', labelEn: 'Mohnish Pabrai', nodeType: 'person', domain: 'finance', verificationStatus: 'verified', organizations: [], x: 300, y: 200, degree: 1 },
];

const EDGES: RelationshipEdge[] = [
  { id: 'e1', sourceId: 'warren-buffett', targetId: 'charlie-munger', sourceType: 'person', targetType: 'person', relationshipType: 'business_partner', relationshipLabelFa: 'شریک تجاری', status: 'confirmed', evidenceSource: 'Annual Letters', evidenceUrl: null, startDate: '1978', endDate: '2023', confidence: 1, notes: null },
  { id: 'e2', sourceId: 'warren-buffett', targetId: 'berkshire', sourceType: 'person', targetType: 'organization', relationshipType: 'founder', relationshipLabelFa: 'مدیرعامل', status: 'confirmed', evidenceSource: '10-K', evidenceUrl: null, startDate: '1970', endDate: null, confidence: 1, notes: null },
  { id: 'e3', sourceId: 'mohnish-pabrai', targetId: 'charlie-munger', sourceType: 'person', targetType: 'person', relationshipType: 'mentee', relationshipLabelFa: 'شاگرد فکری', status: 'confirmed', evidenceSource: 'Talks', evidenceUrl: null, startDate: '2007', endDate: '2023', confidence: 0.95, notes: null },
];

const COMMUNITIES: Community[] = [
  { id: 'value-investing-school', name: 'Berkshire & Value', nameFa: 'شبکه برکشایر', descriptionFa: 'سرمایه‌گذاری ارزشی', domain: 'finance', memberPersonIds: ['warren-buffett', 'charlie-munger', 'mohnish-pabrai'] },
];

describe('Darticle Knowledge Graph Engine', () => {
  it('builds progressive Focus subgraph with expandable 2nd-degree branches', () => {
    const collapsed = buildFocusSubgraph(NODES, EDGES, 'warren-buffett', new Set());
    assert.equal(collapsed.nodes.some((n) => n.id === 'mohnish-pabrai'), false);
    assert.ok(collapsed.expandableBranchIds.has('charlie-munger'));

    const expanded = buildFocusSubgraph(NODES, EDGES, 'warren-buffett', new Set(['charlie-munger']));
    assert.equal(expanded.nodes.some((n) => n.id === 'mohnish-pabrai'), true);
  });

  it('builds cluster, hierarchy, curved edges, collision-free labels, and BFS documented connection path', () => {
    const cluster = buildClusterGraph(NODES, EDGES, COMMUNITIES, new Set());
    assert.equal(cluster.nodes[0].isClusterSummary, true);

    const hier = buildHierarchyGraph(NODES, EDGES, 'warren-buffett');
    assert.ok(hier.nodes.length >= 2);
    assert.equal(hier.omittedUndirectedCount, 1); // business_partner omitted from directed hierarchy

    const conn = findDocumentedConnection(NODES, EDGES, COMMUNITIES, 'warren-buffett', 'mohnish-pabrai');
    assert.equal(conn.found, true);
    assert.equal(conn.shortestPathNodeIds.length, 3);
    assert.ok(conn.sharedCommunityIds.includes('value-investing-school'));

    const path = computeCurvedEdgePath(100, 100, 300, 200);
    assert.match(path.d, /^M 100 100 Q /);

    const labels = resolveIntelligentLabels(
      NODES.map((n, idx) => ({
        node: n,
        radius: 16,
        isSelected: idx === 0,
        isHovered: false,
        isNeighbor: idx === 1,
        isSearchHit: false,
        isPathNode: false,
      })),
      1
    );
    assert.equal(labels['warren-buffett'].visible, true);
    assert.equal(labels['charlie-munger'].visible, true);
  });
});
