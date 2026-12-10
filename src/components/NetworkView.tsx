import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Compass,
  ExternalLink,
  Filter,
  GitBranch,
  Layers,
  Minus,
  Network,
  Plus,
  RotateCcw,
  Route,
  Save,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import {
  buildClusterGraph,
  buildFocusSubgraph,
  buildHierarchyGraph,
  computeCurvedEdgePath,
  filterGraphData,
  findDocumentedConnection,
  resolveIntelligentLabels,
  type PositionedGraphNode,
} from '../../server/lib/graphEngine';
import type {
  Community,
  EntityType,
  ExplorationMode,
  GraphNode,
  Person,
  RelationshipEdge,
  RelationshipStatus,
} from '../types/darticle';

interface NetworkResponse {
  nodes: GraphNode[];
  edges: RelationshipEdge[];
  communities: Community[];
  savedPositions?: Record<string, { x: number; y: number }>;
}

interface NetworkViewProps {
  allPeople: Person[];
  isAuthed: boolean;
  onRequireAuth: () => void;
  onSelectPerson: (personId: string) => void;
}

const SVG_W = 960;
const SVG_H = 580;

const ENTITY_TYPE_LABELS: Record<EntityType, string> = {
  person: 'شخص',
  organization: 'سازمان / شرکت',
  fund: 'صندوق سرمایه‌گذاری',
  community: 'جامعه فکری',
};

const DOMAIN_LABELS: Record<string, string> = {
  ai: 'هوش مصنوعی',
  finance: 'بازارهای مالی',
  startups: 'استارتاپ‌ها',
  technology: 'فناوری',
};

const RELATIONSHIP_TYPE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'founder', label: 'بنیان‌گذار' },
  { value: 'co_founder', label: 'هم‌بنیان‌گذار' },
  { value: 'investor', label: 'سرمایه‌گذار' },
  { value: 'investee', label: 'سرمایه‌پذیر' },
  { value: 'mentor', label: 'مربی' },
  { value: 'mentee', label: 'شاگرد' },
  { value: 'board_member', label: 'عضو هیئت‌مدیره' },
  { value: 'current_employee', label: 'همکار / مدیر فعلی' },
  { value: 'former_employee', label: 'همکار / مدیر پیشین' },
  { value: 'business_partner', label: 'شریک تجاری' },
  { value: 'co_investor', label: 'هم‌سرمایه‌گذار' },
  { value: 'community_member', label: 'عضویت جامعه' },
];

const RELATIONSHIP_TYPE_FA: Record<string, string> = Object.fromEntries(
  RELATIONSHIP_TYPE_OPTIONS.map((o) => [o.value, o.label])
);

const STATUS_LABELS: Record<RelationshipStatus, string> = {
  confirmed: 'تاییدشده',
  documented: 'مستند / گزارش‌شده',
  inferred: 'استنباطی',
};

function getInitials(labelEn: string, labelFa: string): string {
  const words = labelEn.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  if (words.length === 1 && words[0].length >= 2) return words[0].slice(0, 2).toUpperCase();
  return labelFa.slice(0, 2);
}

function getNodeColor(node: PositionedGraphNode): string {
  if (node.isPersonal || node.verificationStatus === 'unverified') return '#D97706';
  if (node.nodeType === 'organization') return '#0F766E';
  if (node.nodeType === 'fund') return '#4F46E5';
  if (node.nodeType === 'community') return '#6D28D9';
  if (node.domain === 'finance') return '#92400E';
  if (node.domain === 'ai') return '#2563EB';
  return '#334155';
}

function isDirectedRelationship(relType: string): boolean {
  return [
    'founder',
    'co_founder',
    'former_co_founder',
    'ceo',
    'investor',
    'investee',
    'mentor',
    'mentee',
    'board_member',
    'current_employee',
    'former_employee',
  ].includes(relType);
}

export function NetworkView({
  allPeople,
  isAuthed,
  onRequireAuth,
  onSelectPerson,
}: NetworkViewProps) {
  // Data layer state (Global vs Personal Overlay)
  const [layerMode, setLayerMode] = useState<'global' | 'personal'>('global');
  const [rawGraph, setRawGraph] = useState<NetworkResponse>({ nodes: [], edges: [], communities: [] });
  const [loading, setLoading] = useState(true);

  // Exploration Modes
  const [explorationMode, setExplorationMode] = useState<ExplorationMode>('focus');
  const [focusEntityId, setFocusEntityId] = useState<string>('sam-altman');
  const [focusHistory, setFocusHistory] = useState<string[]>([]);
  const [expandedBranches, setExpandedBranches] = useState<Set<string>>(() => new Set());
  const [expandedClusters, setExpandedClusters] = useState<Set<string>>(
    () => new Set(['ai-pioneers', 'value-investing-school'])
  );

  // Find Connection Mode state
  const [pathSourceId, setPathSourceId] = useState<string>('jensen-huang');
  const [pathTargetId, setPathTargetId] = useState<string>('sam-altman');

  // Multi-dimensional filters
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);
  const [entityTypeFilters, setEntityTypeFilters] = useState<EntityType[]>([]);
  const [relTypeFilters, setRelTypeFilters] = useState<string[]>([]);
  const [statusFilters, setStatusFilters] = useState<RelationshipStatus[]>([]);
  const [domainFilter, setDomainFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Selection & hover
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>('sam-altman');
  const [selectedEdge, setSelectedEdge] = useState<RelationshipEdge | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  // Viewport: zoom, pan, and custom dragged offsets
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [customPositions, setCustomPositions] = useState<Record<string, { x: number; y: number }>>({});
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [panningStart, setPanningStart] = useState<{ x: number; y: number; origX: number; origY: number } | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Modals / forms for Personal Overlay & Global Proposal
  const [showPersonalModal, setShowPersonalModal] = useState(false);
  const [showProposalModal, setShowProposalModal] = useState(false);
  const [customPersonName, setCustomPersonName] = useState('');
  const [edgeSourceId, setEdgeSourceId] = useState('warren-buffett');
  const [edgeTargetId, setEdgeTargetId] = useState('howard-marks');
  const [edgeRelTypeInput, setEdgeRelTypeInput] = useState('co_investor');
  const [edgeLabelFa, setEdgeLabelFa] = useState('');
  const [edgeEvidenceUrl, setEdgeEvidenceUrl] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  async function loadGraph() {
    setLoading(true);
    try {
      const data = await apiFetch<NetworkResponse>(`/api/v1/networks?mode=${layerMode}`);
      setRawGraph(data);
      if (layerMode === 'personal' && data.savedPositions) {
        setCustomPositions(data.savedPositions);
      } else {
        setCustomPositions({});
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadGraph();
  }, [layerMode]);

  // 1. Apply immediate client-side filtering without page reload
  const filtered = useMemo(() => {
    return filterGraphData(rawGraph.nodes, rawGraph.edges, {
      entityTypes: entityTypeFilters,
      relationshipTypes: relTypeFilters,
      verificationStatuses: statusFilters,
      domains: domainFilter === 'all' ? [] : [domainFilter],
      searchQuery,
    });
  }, [rawGraph.nodes, rawGraph.edges, entityTypeFilters, relTypeFilters, statusFilters, domainFilter, searchQuery]);

  // 2. Build exploration mode view model
  const activeViewModel = useMemo(() => {
    if (explorationMode === 'focus') {
      const res = buildFocusSubgraph(
        filtered.nodes,
        filtered.edges,
        focusEntityId,
        expandedBranches,
        SVG_W,
        SVG_H
      );
      return {
        nodes: res.nodes,
        edges: res.edges,
        expandableBranchIds: res.expandableBranchIds,
        clusterHubs: [] as ReturnType<typeof buildClusterGraph>['clusterHubs'],
        omittedUndirectedCount: 0,
        pathResult: null,
      };
    }

    if (explorationMode === 'cluster') {
      const res = buildClusterGraph(
        filtered.nodes,
        filtered.edges,
        rawGraph.communities,
        expandedClusters,
        SVG_W,
        SVG_H
      );
      return {
        nodes: res.nodes,
        edges: res.edges,
        expandableBranchIds: new Set<string>(),
        clusterHubs: res.clusterHubs,
        omittedUndirectedCount: 0,
        pathResult: null,
      };
    }

    if (explorationMode === 'hierarchy') {
      const res = buildHierarchyGraph(
        filtered.nodes,
        filtered.edges,
        selectedNodeId ?? focusEntityId,
        SVG_W,
        SVG_H
      );
      return {
        nodes: res.nodes,
        edges: res.edges,
        expandableBranchIds: new Set<string>(),
        clusterHubs: [] as ReturnType<typeof buildClusterGraph>['clusterHubs'],
        omittedUndirectedCount: res.omittedUndirectedCount,
        pathResult: null,
      };
    }

    // Find Connection Mode ('path')
    const pathResult = findDocumentedConnection(
      filtered.nodes,
      filtered.edges,
      rawGraph.communities,
      pathSourceId,
      pathTargetId
    );

    const nodeMap = new Map(filtered.nodes.map((n) => [n.id, n]));
    const visibleIds = new Set<string>([
      pathSourceId,
      pathTargetId,
      ...pathResult.shortestPathNodeIds,
      ...pathResult.commonConnectionIds,
      ...pathResult.sharedOrganizationIds,
    ]);
    // Also add 1st-degree hints for both endpoints when no path exists so context is visible
    if (!pathResult.found) {
      for (const e of filtered.edges) {
        if (e.relationshipType === 'community_member') continue;
        if (e.sourceId === pathSourceId) visibleIds.add(e.targetId);
        if (e.targetId === pathSourceId) visibleIds.add(e.sourceId);
        if (e.sourceId === pathTargetId) visibleIds.add(e.targetId);
        if (e.targetId === pathTargetId) visibleIds.add(e.sourceId);
      }
    }

    const activePathNodes: PositionedGraphNode[] = [];
    const pathChain = pathResult.shortestPathNodeIds;
    if (pathChain.length >= 2) {
      pathChain.forEach((id, idx) => {
        const n = nodeMap.get(id);
        if (!n) return;
        const x = Math.round(110 + ((SVG_W - 220) * idx) / (pathChain.length - 1));
        const y = Math.round(SVG_H * 0.44 + (idx % 2 === 0 ? -18 : 18));
        activePathNodes.push({ ...n, x, y, hopDistance: idx });
      });
    } else {
      const src = nodeMap.get(pathSourceId);
      const tgt = nodeMap.get(pathTargetId);
      if (src) activePathNodes.push({ ...src, x: 220, y: SVG_H / 2, hopDistance: 0 });
      if (tgt && tgt.id !== pathSourceId) activePathNodes.push({ ...tgt, x: SVG_W - 220, y: SVG_H / 2, hopDistance: 0 });
    }

    const placedSet = new Set(activePathNodes.map((n) => n.id));
    const extras = Array.from(visibleIds).filter((id) => !placedSet.has(id) && nodeMap.has(id));
    extras.forEach((id, idx) => {
      const n = nodeMap.get(id)!;
      const row = idx % 2 === 0 ? 115 : SVG_H - 95;
      const x = Math.round(140 + ((SVG_W - 280) * (idx + 0.5)) / Math.max(1, extras.length));
      activePathNodes.push({ ...n, x, y: row, hopDistance: 1 });
      placedSet.add(id);
    });

    const activePathEdges = filtered.edges.filter(
      (e) =>
        e.relationshipType !== 'community_member' &&
        placedSet.has(e.sourceId) &&
        placedSet.has(e.targetId)
    );

    return {
      nodes: activePathNodes,
      edges: activePathEdges,
      expandableBranchIds: new Set<string>(),
      clusterHubs: [] as ReturnType<typeof buildClusterGraph>['clusterHubs'],
      omittedUndirectedCount: 0,
      pathResult,
    };
  }, [
    explorationMode,
    filtered.nodes,
    filtered.edges,
    focusEntityId,
    expandedBranches,
    expandedClusters,
    selectedNodeId,
    pathSourceId,
    pathTargetId,
    rawGraph.communities,
  ]);

  // Apply user dragged positions on top of computed layout positions
  const renderedNodes = useMemo(() => {
    return activeViewModel.nodes.map((n) => {
      const override = customPositions[n.id];
      return override ? { ...n, x: override.x, y: override.y } : n;
    });
  }, [activeViewModel.nodes, customPositions]);

  // Compute direct neighbors of selectedNode for intelligent label priority
  const selectedNeighborIds = useMemo(() => {
    const activeCenter = selectedNodeId ?? (explorationMode === 'focus' ? focusEntityId : null);
    const set = new Set<string>();
    if (!activeCenter) return set;
    for (const e of activeViewModel.edges) {
      if (e.sourceId === activeCenter) set.add(e.targetId);
      if (e.targetId === activeCenter) set.add(e.sourceId);
    }
    return set;
  }, [activeViewModel.edges, selectedNodeId, explorationMode, focusEntityId]);

  const pathHighlightNodes = useMemo(
    () => new Set(activeViewModel.pathResult?.shortestPathNodeIds ?? []),
    [activeViewModel.pathResult]
  );
  const pathHighlightEdges = useMemo(
    () => new Set(activeViewModel.pathResult?.shortestPathEdgeIds ?? []),
    [activeViewModel.pathResult]
  );

  // Intelligent collision-aware labels
  const labelPlacements = useMemo(() => {
    return resolveIntelligentLabels(
      renderedNodes.map((node) => {
        const radius =
          node.isClusterSummary
            ? 24
            : node.nodeType === 'community'
            ? 17
            : node.nodeType === 'organization' || node.nodeType === 'fund'
            ? 15
            : node.id === focusEntityId && explorationMode === 'focus'
            ? 19
            : Math.min(18, 11 + Math.min(5, node.degree) * 1.1);
        return {
          node,
          radius,
          isSelected: selectedNodeId === node.id || (explorationMode === 'focus' && focusEntityId === node.id),
          isHovered: hoveredNodeId === node.id,
          isNeighbor: selectedNeighborIds.has(node.id),
          isSearchHit: filtered.matchedSearchIds.has(node.id),
          isPathNode: pathHighlightNodes.has(node.id),
        };
      }),
      zoom
    );
  }, [
    renderedNodes,
    selectedNodeId,
    focusEntityId,
    explorationMode,
    hoveredNodeId,
    selectedNeighborIds,
    filtered.matchedSearchIds,
    pathHighlightNodes,
    zoom,
  ]);

  // Precompute parallel edge counts for curved edge bundling
  const edgeGeometry = useMemo(() => {
    const posMap = new Map(renderedNodes.map((n) => [n.id, n]));
    const pairBuckets = new Map<string, RelationshipEdge[]>();
    for (const e of activeViewModel.edges) {
      if (!posMap.has(e.sourceId) || !posMap.has(e.targetId)) continue;
      const key = [e.sourceId, e.targetId].sort().join('--');
      const list = pairBuckets.get(key) ?? [];
      list.push(e);
      pairBuckets.set(key, list);
    }

    return activeViewModel.edges
      .map((edge) => {
        const src = posMap.get(edge.sourceId);
        const tgt = posMap.get(edge.targetId);
        if (!src || !tgt) return null;
        const key = [edge.sourceId, edge.targetId].sort().join('--');
        const bucket = pairBuckets.get(key) ?? [edge];
        const idx = bucket.findIndex((b) => b.id === edge.id);
        const curve = computeCurvedEdgePath(src.x, src.y, tgt.x, tgt.y, Math.max(0, idx), bucket.length);
        return { edge, src, tgt, ...curve };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [activeViewModel.edges, renderedNodes]);

  // Helper navigation actions
  function focusOnEntity(entityId: string) {
    if (entityId.startsWith('cluster:')) {
      const cid = entityId.replace('cluster:', '');
      toggleCluster(cid);
      return;
    }
    if (focusEntityId !== entityId) {
      setFocusHistory((prev) => [...prev.slice(-9), focusEntityId]);
      setFocusEntityId(entityId);
    }
    setExplorationMode('focus');
    setSelectedNodeId(entityId);
    setSelectedEdge(null);
    setExpandedBranches(new Set());
  }

  function goBackFocusView() {
    if (focusHistory.length === 0) return;
    const prevId = focusHistory[focusHistory.length - 1];
    setFocusHistory((prev) => prev.slice(0, -1));
    setFocusEntityId(prevId);
    setSelectedNodeId(prevId);
    setSelectedEdge(null);
    setExpandedBranches(new Set());
  }

  function toggleBranchExpand(branchNodeId: string) {
    setExpandedBranches((prev) => {
      const next = new Set(prev);
      if (next.has(branchNodeId)) next.delete(branchNodeId);
      else next.add(branchNodeId);
      return next;
    });
  }

  function toggleCluster(clusterId: string) {
    setExpandedClusters((prev) => {
      const next = new Set(prev);
      if (next.has(clusterId)) next.delete(clusterId);
      else next.add(clusterId);
      return next;
    });
  }

  function handlePointerDownBg(e: React.PointerEvent<SVGSVGElement>) {
    if (e.target !== svgRef.current && (e.target as Element).getAttribute('data-bg-canvas') !== 'true') {
      return;
    }
    setPanningStart({ x: e.clientX, y: e.clientY, origX: pan.x, origY: pan.y });
  }

  function handlePointerMove(e: React.PointerEvent<SVGSVGElement>) {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();

    if (draggingNodeId) {
      const svgX = ((e.clientX - rect.left) / rect.width) * SVG_W;
      const svgY = ((e.clientY - rect.top) / rect.height) * SVG_H;
      const worldX = (svgX - pan.x) / zoom;
      const worldY = (svgY - pan.y) / zoom;
      setCustomPositions((prev) => ({
        ...prev,
        [draggingNodeId]: {
          x: Math.round(Math.max(44, Math.min(SVG_W - 44, worldX))),
          y: Math.round(Math.max(40, Math.min(SVG_H - 40, worldY))),
        },
      }));
      return;
    }

    if (panningStart) {
      const dx = ((e.clientX - panningStart.x) / rect.width) * SVG_W;
      const dy = ((e.clientY - panningStart.y) / rect.height) * SVG_H;
      setPan({ x: Math.round(panningStart.origX + dx), y: Math.round(panningStart.origY + dy) });
    }
  }

  function handlePointerUp() {
    setDraggingNodeId(null);
    setPanningStart(null);
  }

  async function handleSavePersonalLayout() {
    if (!isAuthed) {
      onRequireAuth();
      return;
    }
    const merged: Record<string, { x: number; y: number }> = { ...customPositions };
    for (const n of renderedNodes) {
      merged[n.id] = { x: n.x, y: n.y };
    }
    await apiFetch('/api/v1/networks/personal', {
      method: 'PUT',
      body: JSON.stringify({ nodePositions: merged }),
    });
    setLayerMode('personal');
    setFeedbackMsg('چیدمان شخصی شما بدون تغییر در گراف جهانی در حساب کاربری ذخیره شد.');
  }

  async function handleAddPersonalNodeAndEdge(e: React.FormEvent) {
    e.preventDefault();
    if (!isAuthed) {
      onRequireAuth();
      return;
    }
    if (!customPersonName.trim() || !edgeLabelFa.trim()) return;
    const newId = `unv-${Date.now()}`;
    await apiFetch('/api/v1/networks/personal', {
      method: 'PUT',
      body: JSON.stringify({
        addedNode: {
          id: newId,
          label: customPersonName.trim(),
          nodeType: 'person',
          unverified: true,
        },
        addedEdge: {
          sourceId: edgeSourceId,
          targetId: newId,
          sourceType: 'person',
          targetType: 'person',
          relationshipType: 'personal_note',
          relationshipLabelFa: edgeLabelFa.trim(),
          status: 'inferred',
          evidenceSource: 'یادداشت شخصی کاربر',
          evidenceUrl: null,
          startDate: null,
          endDate: null,
          confidence: 0.7,
          notes: 'افزوده‌شده صرفاً در لایه شخصی کاربر.',
        },
      }),
    });
    setCustomPersonName('');
    setEdgeLabelFa('');
    setShowPersonalModal(false);
    setLayerMode('personal');
    setFocusEntityId(edgeSourceId);
    setSelectedNodeId(newId);
    await loadGraph();
    setFeedbackMsg('گره تاییدنشده و رابطه شخصی فقط در لایه شبکه شما ذخیره شد و بر گراف جهانی اثر نگذاشت.');
  }

  async function handleProposeGlobal(e: React.FormEvent) {
    e.preventDefault();
    if (!isAuthed) {
      onRequireAuth();
      return;
    }
    if (!edgeLabelFa.trim()) return;
    await apiFetch('/api/v1/networks/propose-relationship', {
      method: 'POST',
      body: JSON.stringify({
        sourceId: edgeSourceId,
        targetId: edgeTargetId,
        relationshipType: edgeRelTypeInput,
        relationshipLabelFa: edgeLabelFa.trim(),
        evidenceUrl: edgeEvidenceUrl.trim() || undefined,
      }),
    });
    setEdgeLabelFa('');
    setEdgeEvidenceUrl('');
    setShowProposalModal(false);
    setFeedbackMsg('پیشنهاد رابطه جدید با منبع مدرک به صف بررسی تحریریه دارتیکل ارسال شد.');
  }

  function clearAllFilters() {
    setEntityTypeFilters([]);
    setRelTypeFilters([]);
    setStatusFilters([]);
    setDomainFilter('all');
    setSearchQuery('');
  }

  const activeFilterCount =
    entityTypeFilters.length +
    relTypeFilters.length +
    statusFilters.length +
    (domainFilter !== 'all' ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  const selectedNode = useMemo(() => {
    const id = selectedNodeId ?? (explorationMode === 'focus' ? focusEntityId : null);
    if (!id) return null;
    return (
      renderedNodes.find((n) => n.id === id) ??
      rawGraph.nodes.find((n) => n.id === id) ??
      null
    );
  }, [renderedNodes, rawGraph.nodes, selectedNodeId, explorationMode, focusEntityId]);

  const selectedNodeRelationships = useMemo(() => {
    if (!selectedNode) return [];
    const nodeNameMap = new Map(rawGraph.nodes.map((n) => [n.id, n]));
    return filtered.edges
      .filter((e) => e.sourceId === selectedNode.id || e.targetId === selectedNode.id)
      .map((edge) => {
        const otherId = edge.sourceId === selectedNode.id ? edge.targetId : edge.sourceId;
        const other = nodeNameMap.get(otherId);
        return { edge, otherId, other };
      })
      .slice(0, 10);
  }, [selectedNode, filtered.edges, rawGraph.nodes]);

  const rawNodeMap = useMemo(() => new Map(rawGraph.nodes.map((n) => [n.id, n])), [rawGraph.nodes]);

  const quickSearchSuggestions = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return filtered.nodes.filter((n) => filtered.matchedSearchIds.has(n.id)).slice(0, 6);
  }, [searchQuery, filtered.nodes, filtered.matchedSearchIds]);

  const sortedSelectableNodes = useMemo(
    () =>
      [...rawGraph.nodes]
        .filter((n) => n.nodeType !== 'community')
        .sort((a, b) => b.degree - a.degree || a.label.localeCompare(b.label, 'fa')),
    [rawGraph.nodes]
  );

  return (
    <div className="space-y-5">
      {/* Header & Global vs Personal Layer Switch */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-[#E5E0D8] dark:border-[#1F2937]">
        <div>
          <h1 className="text-2xl font-bold text-[#18181B] dark:text-[#F3F4F6]">
            کاوشگر شبکه دانش و روابط مستند
          </h1>
          <p className="text-sm text-[#57534E] dark:text-[#9CA3AF] mt-1">
            کشف تدریجی پیوندهای تاییدشده میان متفکران، سازمان‌ها، صندوق‌ها و جوامع فکری بدون شلوغی بصری.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <div className="flex items-center gap-1 p-1 bg-[#F1EDE5] dark:bg-[#182235] rounded-lg max-w-full overflow-x-auto">
            <button
              type="button"
              onClick={() => setLayerMode('global')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                layerMode === 'global'
                  ? 'bg-white dark:bg-[#111827] text-[#18181B] dark:text-[#F3F4F6] shadow-xs'
                  : 'text-[#57534E] dark:text-[#9CA3AF]'
              }`}
            >
              گراف تاییدشده جهانی
            </button>
            <button
              type="button"
              onClick={() => {
                if (!isAuthed) {
                  onRequireAuth();
                  return;
                }
                setLayerMode('personal');
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                layerMode === 'personal'
                  ? 'bg-white dark:bg-[#111827] text-[#18181B] dark:text-[#F3F4F6] shadow-xs'
                  : 'text-[#57534E] dark:text-[#9CA3AF]'
              }`}
            >
              لایه شبکه شخصی من
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowProposalModal(false);
              setShowPersonalModal((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-[#E5E0D8] dark:border-[#374151] bg-white dark:bg-[#111827] hover:bg-[#F1EDE5] dark:hover:bg-[#182235] whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>گره/رابطه شخصی</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowPersonalModal(false);
              setShowProposalModal((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-blue-700 text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            <span>پیشنهاد رابطه جهانی</span>
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-xs text-blue-900 dark:text-blue-200 flex items-center justify-between gap-2">
          <span>{feedbackMsg}</span>
          <button type="button" onClick={() => setFeedbackMsg(null)} className="underline shrink-0">
            بستن
          </button>
        </div>
      )}

      {/* Personal Node Modal Form */}
      {showPersonalModal && (
        <form
          onSubmit={handleAddPersonalNodeAndEdge}
          className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
        >
          <div className="min-w-0">
            <label className="block text-xs mb-1" htmlFor="p-node-name">
              نام فرد یا نهاد جدید (تاییدنشده)
            </label>
            <input
              id="p-node-name"
              value={customPersonName}
              onChange={(e) => setCustomPersonName(e.target.value)}
              placeholder="مثلاً: پژوهشگر مستقل"
              className="w-full min-w-0 px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
            />
          </div>
          <div className="min-w-0">
            <label className="block text-xs mb-1" htmlFor="p-node-src">
              متصل به
            </label>
            <select
              id="p-node-src"
              value={edgeSourceId}
              onChange={(e) => setEdgeSourceId(e.target.value)}
              className="w-full min-w-0 max-w-full px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
            >
              {allPeople.slice(0, 45).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nameFa}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-0">
            <label className="block text-xs mb-1" htmlFor="p-edge-lbl">
              عنوان رابطه شخصی
            </label>
            <input
              id="p-edge-lbl"
              value={edgeLabelFa}
              onChange={(e) => setEdgeLabelFa(e.target.value)}
              placeholder="مثلاً: همکار پژوهشی"
              className="w-full min-w-0 px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#18181B] dark:bg-blue-700 text-white"
          >
            ذخیره در شبکه شخصی
          </button>
        </form>
      )}

      {/* Propose Global Relationship Form */}
      {showProposalModal && (
        <form
          onSubmit={handleProposeGlobal}
          className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3 items-end"
        >
          <div className="min-w-0">
            <label className="block text-xs mb-1" htmlFor="g-src">
              موجودیت مبدا
            </label>
            <select
              id="g-src"
              value={edgeSourceId}
              onChange={(e) => setEdgeSourceId(e.target.value)}
              className="w-full min-w-0 max-w-full px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
            >
              {allPeople.slice(0, 50).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nameFa}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-0">
            <label className="block text-xs mb-1" htmlFor="g-tgt">
              موجودیت مقصد
            </label>
            <select
              id="g-tgt"
              value={edgeTargetId}
              onChange={(e) => setEdgeTargetId(e.target.value)}
              className="w-full min-w-0 max-w-full px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
            >
              {allPeople.slice(0, 50).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nameFa}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-0">
            <label className="block text-xs mb-1" htmlFor="g-type">
              دسته‌بندی رابطه
            </label>
            <select
              id="g-type"
              value={edgeRelTypeInput}
              onChange={(e) => setEdgeRelTypeInput(e.target.value)}
              className="w-full min-w-0 max-w-full px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
            >
              {RELATIONSHIP_TYPE_OPTIONS.filter((o) => o.value !== 'community_member').map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-0">
            <label className="block text-xs mb-1" htmlFor="g-lbl">
              توضیح کوتاه رابطه
            </label>
            <input
              id="g-lbl"
              value={edgeLabelFa}
              onChange={(e) => setEdgeLabelFa(e.target.value)}
              placeholder="مثلاً: سرمایه‌گذار مشترک"
              className="w-full min-w-0 px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
            />
          </div>
          <div className="min-w-0">
            <label className="block text-xs mb-1" htmlFor="g-url">
              نشانی منبع/مدرک
            </label>
            <input
              id="g-url"
              dir="ltr"
              value={edgeEvidenceUrl}
              onChange={(e) => setEdgeEvidenceUrl(e.target.value)}
              placeholder="https://..."
              className="w-full min-w-0 px-3 py-2 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
            />
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-700 text-white">
            ارسال به صف تحریریه
          </button>
        </form>
      )}

      {/* 4 Primary Exploration Modes + Layout/Search Toolbar */}
      <div className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Mode Switcher — crisp single-line tabs */}
          <div role="tablist" aria-label="حالت‌های کاوش شبکه" className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'focus', label: 'نمای تمرکز', icon: Compass },
              { id: 'cluster', label: 'خوشه‌ای', icon: Layers },
              { id: 'hierarchy', label: 'سلسله‌مراتبی', icon: Network },
              { id: 'path', label: 'کشف مسیر', icon: Route },
            ].map((m) => {
              const Icon = m.icon;
              const active = explorationMode === m.id;
              return (
                <button
                  key={m.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  data-testid={`mode-tab-${m.id}`}
                  onClick={() => {
                    setExplorationMode(m.id as ExplorationMode);
                    setSelectedEdge(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#18181B] dark:bg-blue-700 text-white'
                      : 'bg-[#F9F7F3] dark:bg-[#0B0F17] text-[#57534E] dark:text-[#9CA3AF] hover:text-[#18181B] dark:hover:text-[#F3F4F6] border border-[#E5E0D8] dark:border-[#1F2937]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          {/* Search + Quick Domain + Advanced Filters Toggle + Layout Selector */}
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <div className="relative w-full sm:w-48 min-w-0">
              <Search className="w-3.5 h-3.5 text-[#78716C] absolute right-2.5 top-2.5 pointer-events-none" />
              <input
                aria-label="جستجو درون گراف"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجو و پرش به گره..."
                className="pr-8 pl-3 py-1.5 w-full text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
              />
              {quickSearchSuggestions.length > 0 && (
                <div className="absolute right-0 left-0 mt-1 z-30 max-h-60 overflow-y-auto bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#374151] rounded-lg shadow-lg">
                  {quickSearchSuggestions.map((hit) => (
                    <button
                      key={hit.id}
                      type="button"
                      onClick={() => {
                        focusOnEntity(hit.id);
                        setSearchQuery('');
                      }}
                      className="w-full text-right px-3 py-2 text-xs hover:bg-[#F1EDE5] dark:hover:bg-[#182235] flex items-center justify-between gap-2"
                    >
                      <span className="font-medium text-[#18181B] dark:text-[#F3F4F6] truncate min-w-0">{hit.label}</span>
                      <span className="text-[10px] text-[#78716C] shrink-0">{ENTITY_TYPE_LABELS[hit.nodeType]}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <select
              aria-label="فیلتر حوزه در گراف"
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17] max-w-full min-w-0"
            >
              <option value="all">همه حوزه‌ها</option>
              <option value="ai">هوش مصنوعی</option>
              <option value="finance">بازارهای مالی</option>
              <option value="startups">استارتاپ‌ها</option>
              <option value="technology">فناوری</option>
            </select>

            <button
              type="button"
              data-testid="toggle-filters-btn"
              onClick={() => setShowFiltersPanel((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg border whitespace-nowrap shrink-0 ${
                showFiltersPanel || activeFilterCount > 0
                  ? 'border-blue-600 text-blue-700 dark:text-blue-400 bg-blue-50/70 dark:bg-blue-950/30'
                  : 'border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>فیلترها</span>
              {activeFilterCount > 0 && (
                <span className="tabular-nums font-bold">({activeFilterCount})</span>
              )}
            </button>

            <select
              aria-label="انتخاب چیدمان گراف"
              value={explorationMode}
              onChange={(e) => setExplorationMode(e.target.value as ExplorationMode)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17] max-w-full min-w-0"
            >
              <option value="focus">چیدمان شعاعی</option>
              <option value="cluster">چیدمان خوشه‌ای</option>
              <option value="hierarchy">چیدمان سلسله‌مراتبی</option>
              <option value="path">چیدمان مسیر</option>
            </select>
          </div>
        </div>

        {/* Dedicated Multi-Dimensional Filter Panel */}
        {showFiltersPanel && (
          <div
            data-testid="advanced-filters-panel"
            className="pt-3 border-t border-[#E5E0D8] dark:border-[#1F2937] grid grid-cols-1 md:grid-cols-3 gap-4 text-xs"
          >
            {/* Entity Type */}
            <div className="space-y-2">
              <div className="font-semibold text-[#18181B] dark:text-[#F3F4F6] flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                <span>نوع موجودیت</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(['person', 'organization', 'fund', 'community'] as EntityType[]).map((et) => {
                  const checked = entityTypeFilters.includes(et);
                  return (
                    <label
                      key={et}
                      className="flex items-center gap-1.5 cursor-pointer py-1 px-2 rounded hover:bg-[#F1EDE5] dark:hover:bg-[#182235]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setEntityTypeFilters((prev) =>
                            checked ? prev.filter((x) => x !== et) : [...prev, et]
                          )
                        }
                      />
                      <span>{ENTITY_TYPE_LABELS[et]}</span>
                    </label>
                  );
                })}
              </div>

              <div className="font-semibold text-[#18181B] dark:text-[#F3F4F6] pt-2">وضعیت اعتبارسنجی رابطه</div>
              <div className="flex flex-wrap gap-3">
                {(['confirmed', 'documented', 'inferred'] as RelationshipStatus[]).map((st) => {
                  const checked = statusFilters.includes(st);
                  return (
                    <label key={st} className="flex items-center gap-1.5 cursor-pointer py-0.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setStatusFilters((prev) =>
                            checked ? prev.filter((x) => x !== st) : [...prev, st]
                          )
                        }
                      />
                      <span>{STATUS_LABELS[st]}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Relationship Types */}
            <div className="md:col-span-2 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#18181B] dark:text-[#F3F4F6]">
                  نوع رابطه مستند (۱۲ دسته)
                </span>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    <X className="w-3 h-3" />
                    <span>پاک‌کردن همه فیلترها</span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5">
                {RELATIONSHIP_TYPE_OPTIONS.map((opt) => {
                  const checked = relTypeFilters.includes(opt.value);
                  return (
                    <label
                      key={opt.value}
                      className="flex items-center gap-1.5 cursor-pointer py-1 px-2 rounded hover:bg-[#F1EDE5] dark:hover:bg-[#182235]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setRelTypeFilters((prev) =>
                            checked ? prev.filter((x) => x !== opt.value) : [...prev, opt.value]
                          )
                        }
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Mode-specific contextual toolbar */}
        {explorationMode === 'focus' && (
          <div className="pt-2.5 border-t border-[#E5E0D8]/70 dark:border-[#1F2937] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              {focusHistory.length > 0 && (
                <button
                  type="button"
                  data-testid="focus-back-btn"
                  onClick={goBackFocusView}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17] font-medium hover:bg-[#F1EDE5] dark:hover:bg-[#182235]"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  <span>بازگشت به نمای قبل</span>
                </button>
              )}
              <span className="text-[#57534E] dark:text-[#9CA3AF]">موجودیت مرکزی:</span>
              <select
                aria-label="انتخاب موجودیت مرکزی"
                value={focusEntityId}
                onChange={(e) => focusOnEntity(e.target.value)}
                className="px-2.5 py-1 rounded-md border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17] font-medium max-w-full min-w-0"
              >
                {sortedSelectableNodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label} ({ENTITY_TYPE_LABELS[n.nodeType]})
                  </option>
                ))}
              </select>
              {expandedBranches.size > 0 && (
                <button
                  type="button"
                  onClick={() => setExpandedBranches(new Set())}
                  className="text-blue-700 dark:text-blue-400 hover:underline px-2"
                >
                  بستن همه شاخه‌های ۲-درجه ({expandedBranches.size})
                </button>
              )}
            </div>
            <div className="text-[11px] text-[#78716C] dark:text-[#9CA3AF]">
              ابتدا فقط پیوندهای مستقیم نمایش داده می‌شوند؛ برای گسترش درجه دوم روی نشانه + گره کلیک کنید.
            </div>
          </div>
        )}

        {explorationMode === 'cluster' && (
          <div className="pt-2.5 border-t border-[#E5E0D8]/70 dark:border-[#1F2937] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[#57534E] dark:text-[#9CA3AF]">خوشه‌ها:</span>
              {rawGraph.communities.map((c) => {
                const open = expandedClusters.has(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    data-testid={`cluster-toggle-${c.id}`}
                    onClick={() => toggleCluster(c.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] ${
                      open
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 font-medium'
                        : 'border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17] text-[#57534E] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {open ? <Minus className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                    <span>{c.nameFa}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <button
                type="button"
                onClick={() => setExpandedClusters(new Set(rawGraph.communities.map((c) => c.id)))}
                className="text-blue-700 dark:text-blue-400 hover:underline"
              >
                باز کردن همه
              </button>
              <button
                type="button"
                onClick={() => setExpandedClusters(new Set())}
                className="text-[#57534E] dark:text-[#9CA3AF] hover:underline"
              >
                جمع‌کردن همه
              </button>
            </div>
          </div>
        )}

        {explorationMode === 'hierarchy' && (
          <div className="pt-2.5 border-t border-[#E5E0D8]/70 dark:border-[#1F2937] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="text-[#57534E] dark:text-[#9CA3AF]">
              سلسله‌مراتب معنایی فقط برای روابط جهت‌دار (بنیان‌گذار ← شرکت، سرمایه‌گذار ← صندوق/شرکت، مربی ← شاگرد) ترسیم می‌شود.
            </div>
            {activeViewModel.omittedUndirectedCount > 0 && (
              <div className="text-[11px] text-[#78716C] dark:text-[#9CA3AF] tabular-nums">
                {activeViewModel.omittedUndirectedCount} پیوند هم‌سطح یا عضویت برای جلوگیری از سلسله‌مراتب مصنوعی مستثنی شد.
              </div>
            )}
          </div>
        )}

        {explorationMode === 'path' && (
          <div className="pt-2.5 border-t border-[#E5E0D8]/70 dark:border-[#1F2937] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
              <label htmlFor="path-src" className="text-[#57534E] dark:text-[#9CA3AF]">
                موجودیت اول:
              </label>
              <select
                id="path-src"
                value={pathSourceId}
                onChange={(e) => setPathSourceId(e.target.value)}
                className="px-2.5 py-1 rounded-md border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17] max-w-full min-w-0"
              >
                {sortedSelectableNodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label}
                  </option>
                ))}
              </select>

              <span className="text-[#78716C]">←</span>

              <label htmlFor="path-tgt" className="text-[#57534E] dark:text-[#9CA3AF]">
                موجودیت دوم:
              </label>
              <select
                id="path-tgt"
                value={pathTargetId}
                onChange={(e) => setPathTargetId(e.target.value)}
                className="px-2.5 py-1 rounded-md border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17] max-w-full min-w-0"
              >
                {sortedSelectableNodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setPathSourceId('jensen-huang');
                  setPathTargetId('sam-altman');
                }}
                className="text-blue-700 dark:text-blue-400 hover:underline"
              >
                جنسن هوانگ ↔ سم آلتمن
              </button>
              <button
                type="button"
                onClick={() => {
                  setPathSourceId('peter-thiel');
                  setPathTargetId('stripe');
                }}
                className="text-blue-700 dark:text-blue-400 hover:underline"
              >
                پیتر تیل ↔ استرایپ
              </button>
              <button
                type="button"
                onClick={() => {
                  setPathSourceId('mohnish-pabrai');
                  setPathTargetId('jensen-huang');
                }}
                className="text-[#57534E] dark:text-[#9CA3AF] hover:underline"
              >
                نمونه بدون مسیر مستند
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Canvas + Contextual Details Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left / Center Interactive SVG Viewport */}
        <div className="lg:col-span-8 min-w-0 bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl overflow-hidden flex flex-col">
          {/* Canvas Top Action Strip */}
          <div className="px-4 py-2.5 border-b border-[#E5E0D8] dark:border-[#1F2937] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-3 text-[#57534E] dark:text-[#9CA3AF]">
              <span className="tabular-nums">
                نمایش <strong className="text-[#18181B] dark:text-[#F3F4F6]">{renderedNodes.length}</strong> گره ·{' '}
                <strong className="text-[#18181B] dark:text-[#F3F4F6]">{edgeGeometry.length}</strong> پیوند مستند
              </span>
              <span className="hidden sm:inline text-[#D6CEBE] dark:text-[#374151]">|</span>
              <span className="hidden sm:inline text-[11px] tabular-nums">
                بزرگ‌نمایی: {Math.round(zoom * 100)}٪
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleSavePersonalLayout}
                title="ذخیره چیدمان فعلی در لایه شخصی"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17] text-[11px] font-medium hover:bg-[#F1EDE5] dark:hover:bg-[#182235]"
              >
                <Save className="w-3.5 h-3.5" />
                <span>ذخیره چیدمان</span>
              </button>
              <button
                type="button"
                aria-label="بزرگ‌نمایی گراف"
                onClick={() => setZoom((z) => Math.min(2.0, Number((z + 0.15).toFixed(2))))}
                className="p-1.5 rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="کوچک‌نمایی گراف"
                onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.15).toFixed(2))))}
                className="p-1.5 rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="بازنشانی نمای گراف"
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                  setCustomPositions({});
                }}
                className="p-1.5 rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Empty Filter State or No Path Banner */}
          {explorationMode === 'path' && activeViewModel.pathResult && !activeViewModel.pathResult.found && (
            <div
              data-testid="no-path-alert"
              className="mx-4 mt-3 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200"
            >
              {activeViewModel.pathResult.reasonFa}
            </div>
          )}

          {loading ? (
            <div className="h-[280px] sm:h-[380px] md:h-[480px] lg:h-[540px] flex items-center justify-center text-xs text-[#78716C]">
              در حال بارگذاری گراف دانش...
            </div>
          ) : renderedNodes.length === 0 ? (
            <div className="h-[280px] sm:h-[380px] md:h-[480px] lg:h-[540px] flex flex-col items-center justify-center gap-3 text-center px-6">
              <p className="text-sm font-medium text-[#18181B] dark:text-[#F3F4F6]">
                با فیلترهای فعلی گره یا پیوندی برای نمایش وجود ندارد.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-blue-700 text-white"
              >
                پاک‌کردن فیلترها
              </button>
            </div>
          ) : (
            <svg
              ref={svgRef}
              data-testid="knowledge-graph-svg"
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              className="w-full h-[280px] sm:h-[380px] md:h-[480px] lg:h-[540px] select-none touch-none cursor-grab bg-[#FCFAF6] dark:bg-[#0D131F]"
              onPointerDown={handlePointerDownBg}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
            >
              <defs>
                <marker
                  id="arrow-default"
                  viewBox="0 0 10 10"
                  refX="20"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#64748B" />
                </marker>
                <marker
                  id="arrow-active"
                  viewBox="0 0 10 10"
                  refX="20"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#2563EB" />
                </marker>
              </defs>

              <rect
                x={0}
                y={0}
                width={SVG_W}
                height={SVG_H}
                fill="transparent"
                data-bg-canvas="true"
              />

              <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                {/* Hierarchy mode semantic tier guides */}
                {explorationMode === 'hierarchy' && (
                  <g className="pointer-events-none">
                    {[
                      { y: 102, label: 'سطح ۱ · بنیان‌گذاران و سرمایه‌گذاران', labelY: 34 },
                      { y: Math.round(SVG_H * 0.50), label: 'سطح ۲ · سازمان‌ها و صندوق‌ها', labelY: Math.round(SVG_H * 0.50) - 34 },
                      { y: SVG_H - 102, label: 'سطح ۳ · هیئت‌مدیره، مدیران و شاگردان', labelY: SVG_H - 22 },
                    ].map((tier) => (
                      <g key={tier.y}>
                        <line
                          x1={28}
                          y1={tier.y}
                          x2={SVG_W - 28}
                          y2={tier.y}
                          stroke="#94A3B8"
                          strokeOpacity={0.22}
                          strokeDasharray="4 4"
                        />
                        <text
                          x={SVG_W / 2}
                          y={tier.labelY}
                          textAnchor="middle"
                          style={{ paintOrder: 'stroke' }}
                          className="text-[11px] font-semibold fill-[#78716C] dark:fill-[#9CA3AF] stroke-[#FCFAF6] dark:stroke-[#0D131F] stroke-[3px]"
                        >
                          {tier.label}
                        </text>
                      </g>
                    ))}
                  </g>
                )}

                {/* Cluster mode group halos */}
                {explorationMode === 'cluster' &&
                  activeViewModel.clusterHubs
                    .filter((h) => h.expanded)
                    .map((hub) => (
                      <g key={`halo-${hub.id}`} className="pointer-events-none">
                        <circle
                          cx={hub.x}
                          cy={hub.y}
                          r={hub.radius}
                          fill="#2563EB"
                          fillOpacity={0.04}
                          stroke="#64748B"
                          strokeOpacity={0.28}
                          strokeDasharray="5 4"
                        />
                        <text
                          x={hub.x}
                          y={Math.max(16, hub.y - hub.radius - 6)}
                          textAnchor="middle"
                          style={{ paintOrder: 'stroke' }}
                          className="text-[11px] font-bold fill-[#334155] dark:fill-[#CBD5E1] stroke-[#FCFAF6] dark:stroke-[#0D131F] stroke-[3px]"
                        >
                          {hub.label} ({hub.memberCount})
                        </text>
                      </g>
                    ))}

                {/* Curved Edges */}
                {edgeGeometry.map(({ edge, d, midX, midY }) => {
                  const isPathEdge = pathHighlightEdges.has(edge.id);
                  const isSelectedEdge = selectedEdge?.id === edge.id;
                  const isConnectedToFocus =
                    selectedNodeId === edge.sourceId ||
                    selectedNodeId === edge.targetId ||
                    hoveredNodeId === edge.sourceId ||
                    hoveredNodeId === edge.targetId;
                  const isHighlighted = isPathEdge || isSelectedEdge || isConnectedToFocus;
                  const dimmed =
                    explorationMode === 'path' &&
                    activeViewModel.pathResult?.found &&
                    !isPathEdge;

                  const strokeColor = edge.isPersonalOverlay
                    ? '#D97706'
                    : isPathEdge
                    ? '#059669'
                    : isSelectedEdge || isConnectedToFocus
                    ? '#2563EB'
                    : '#64748B';

                  const strokeDash =
                    edge.status === 'confirmed'
                      ? undefined
                      : edge.status === 'documented'
                      ? '6 3'
                      : '2 4';

                  const showArrow =
                    (explorationMode === 'hierarchy' || isHighlighted) &&
                    isDirectedRelationship(edge.relationshipType);

                  return (
                    <g
                      key={edge.id}
                      data-testid={`graph-edge-${edge.id}`}
                      className="cursor-pointer"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        setSelectedEdge(edge);
                      }}
                    >
                      {/* Wide invisible stroke hit target */}
                      <path d={d} fill="none" stroke="transparent" strokeWidth={14} pointerEvents="stroke" />
                      <path
                        d={d}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={isPathEdge || isSelectedEdge ? 3 : isHighlighted ? 2.2 : 1.35}
                        strokeOpacity={dimmed ? 0.16 : isHighlighted ? 0.92 : 0.45}
                        strokeDasharray={strokeDash}
                        markerEnd={
                          showArrow
                            ? isHighlighted
                              ? 'url(#arrow-active)'
                              : 'url(#arrow-default)'
                            : undefined
                        }
                      />
                      {/* Interactive midpoint anchor for reliable edge inspection */}
                      <circle
                        data-testid={`edge-hit-${edge.id}`}
                        cx={midX}
                        cy={midY}
                        r={isSelectedEdge ? 5.5 : 3.5}
                        fill={isSelectedEdge || isPathEdge ? strokeColor : '#FFFFFF'}
                        fillOpacity={dimmed ? 0.15 : isSelectedEdge ? 1 : 0.85}
                        stroke={strokeColor}
                        strokeWidth={1.4}
                      />
                    </g>
                  );
                })}

                {/* Nodes */}
                {renderedNodes.map((node) => {
                  const isFocusCenter = explorationMode === 'focus' && node.id === focusEntityId;
                  const isSelected = selectedNodeId === node.id;
                  const isSearchHit = filtered.matchedSearchIds.has(node.id);
                  const isPathNode = pathHighlightNodes.has(node.id);
                  const isExpandedBranch = expandedBranches.has(node.id);
                  const isExpandable =
                    explorationMode === 'focus' &&
                    !isFocusCenter &&
                    activeViewModel.expandableBranchIds.has(node.id);

                  const dimmed =
                    explorationMode === 'path' &&
                    activeViewModel.pathResult?.found &&
                    !isPathNode;

                  const radius = node.isClusterSummary
                    ? 24
                    : node.nodeType === 'community'
                    ? 17
                    : node.nodeType === 'organization' || node.nodeType === 'fund'
                    ? 15
                    : isFocusCenter
                    ? 20
                    : Math.min(18, 11 + Math.min(5, node.degree) * 1.1);

                  const fill = getNodeColor(node);
                  const initials = getInitials(node.labelEn, node.label);
                  const labelCfg = labelPlacements[node.id];

                  return (
                    <g
                      key={node.id}
                      data-testid={`graph-node-${node.id}`}
                      transform={`translate(${node.x}, ${node.y})`}
                      opacity={dimmed ? 0.32 : 1}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredNodeId(node.id)}
                      onMouseLeave={() => setHoveredNodeId((prev) => (prev === node.id ? null : prev))}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        if (node.isClusterSummary && node.clusterId) {
                          toggleCluster(node.clusterId);
                          return;
                        }
                        setDraggingNodeId(node.id);
                        setSelectedNodeId(node.id);
                        setSelectedEdge(null);
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        focusOnEntity(node.id);
                      }}
                    >
                      {/* Emphasis halo for selected / focus center / search / path */}
                      {(isSelected || isFocusCenter || isSearchHit || isPathNode) && (
                        <circle
                          r={radius + 6}
                          fill="none"
                          stroke={isPathNode ? '#059669' : '#2563EB'}
                          strokeWidth={isFocusCenter ? 2.5 : 2}
                          strokeOpacity={0.88}
                        />
                      )}

                      {/* Distinct Entity Shapes */}
                      {node.nodeType === 'organization' ? (
                        <rect
                          x={-radius}
                          y={-radius}
                          width={radius * 2}
                          height={radius * 2}
                          rx={5}
                          fill={fill}
                          stroke="#FFFFFF"
                          strokeWidth={1.6}
                        />
                      ) : node.nodeType === 'fund' ? (
                        <polygon
                          points={`0,${-radius - 2} ${radius + 2},0 0,${radius + 2} ${-radius - 2},0`}
                          fill={fill}
                          stroke="#FFFFFF"
                          strokeWidth={1.6}
                        />
                      ) : node.nodeType === 'community' ? (
                        <g>
                          <circle
                            r={radius + 2}
                            fill="none"
                            stroke={fill}
                            strokeWidth={1.2}
                            strokeDasharray="3 2"
                          />
                          <circle r={radius - 1} fill={fill} stroke="#FFFFFF" strokeWidth={1.6} />
                        </g>
                      ) : (
                        <circle r={radius} fill={fill} stroke="#FFFFFF" strokeWidth={1.6} />
                      )}

                      {/* Initials / Count inside node */}
                      <text
                        y={3.5}
                        textAnchor="middle"
                        className="text-[9px] font-bold fill-white pointer-events-none select-none"
                      >
                        {node.isClusterSummary ? node.collapsedCount : initials}
                      </text>

                      {/* 2nd-Degree Expand / Collapse Handle in Focus Mode */}
                      {isExpandable && (
                        <g
                          data-testid={`branch-toggle-${node.id}`}
                          transform={`translate(${radius - 1}, ${-radius + 1})`}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            toggleBranchExpand(node.id);
                          }}
                        >
                          <circle
                            r={7.5}
                            fill={isExpandedBranch ? '#1E293B' : '#2563EB'}
                            stroke="#FFFFFF"
                            strokeWidth={1.4}
                          />
                          <text
                            y={3}
                            textAnchor="middle"
                            className="text-[10px] font-bold fill-white pointer-events-none"
                          >
                            {isExpandedBranch ? '−' : '+'}
                          </text>
                        </g>
                      )}

                      {/* Intelligent Collision-Aware Label with Halo */}
                      {labelCfg && labelCfg.visible && (
                        <text
                          dx={labelCfg.dx}
                          dy={labelCfg.dy}
                          textAnchor={labelCfg.anchor}
                          style={{ paintOrder: 'stroke', strokeLinejoin: 'round' }}
                          className="text-[11px] font-semibold fill-[#18181B] dark:fill-[#F3F4F6] stroke-[#FCFAF6] dark:stroke-[#0D131F] stroke-[4px] pointer-events-none"
                        >
                          {labelCfg.text}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>
          )}

          {/* Concise Semantic Legend */}
          <div className="px-4 py-2.5 border-t border-[#E5E0D8] dark:border-[#1F2937] flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] text-[#57534E] dark:text-[#9CA3AF]">
            <span>دایره: شخص (آبی AI · قهوه‌ای مالی · طوسی استارتاپ)</span>
            <span>مربع: سازمان</span>
            <span>لوزی: صندوق سرمایه‌گذاری</span>
            <span>حلقه نقطه‌چین: جامعه فکری</span>
            <span>خط ممتد: تاییدشده · خط‌چین: مستند · نقطه‌چین: استنباطی</span>
          </div>
        </div>

        {/* Right / Contextual Inspector Panel */}
        <aside className="lg:col-span-4 min-w-0 space-y-4">
          {/* Find Connection Structured Results */}
          {explorationMode === 'path' && activeViewModel.pathResult && (
            <div
              data-testid="path-discovery-panel"
              className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-5 space-y-3"
            >
              <h2 className="text-sm font-bold flex items-center gap-1.5 text-[#18181B] dark:text-[#F3F4F6]">
                <Route className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>تحلیل مسیر ارتباط مستند</span>
              </h2>
              <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
                {activeViewModel.pathResult.reasonFa}
              </p>

              {activeViewModel.pathResult.shortestPathNodeIds.length >= 2 && (
                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] font-semibold text-[#18181B] dark:text-[#F3F4F6]">
                    کوتاه‌ترین مسیر تاییدشده:
                  </div>
                  <div className="space-y-1.5">
                    {activeViewModel.pathResult.shortestPathEdgeIds.map((eid, idx) => {
                      const edge = filtered.edges.find((e) => e.id === eid);
                      const fromId = activeViewModel.pathResult!.shortestPathNodeIds[idx];
                      const toId = activeViewModel.pathResult!.shortestPathNodeIds[idx + 1];
                      return (
                        <button
                          key={eid}
                          type="button"
                          onClick={() => edge && setSelectedEdge(edge)}
                          className="w-full text-right p-2 rounded-lg bg-[#F9F7F3] dark:bg-[#0B0F17] border border-[#E5E0D8] dark:border-[#1F2937] text-xs hover:border-blue-500 transition-colors"
                        >
                          <div className="font-semibold text-[#18181B] dark:text-[#F3F4F6]">
                            {rawNodeMap.get(fromId)?.label ?? fromId} ← {rawNodeMap.get(toId)?.label ?? toId}
                          </div>
                          {edge && (
                            <div className="text-[11px] text-[#57534E] dark:text-[#9CA3AF] mt-0.5">
                              {edge.relationshipLabelFa} · {STATUS_LABELS[edge.status]}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 text-[11px] border-t border-[#E5E0D8]/70 dark:border-[#1F2937]">
                <div>
                  <span className="text-[#78716C]">پیوندهای مشترک: </span>
                  <strong className="tabular-nums">{activeViewModel.pathResult.commonConnectionIds.length}</strong>
                </div>
                <div>
                  <span className="text-[#78716C]">سازمان‌های مشترک: </span>
                  <strong className="tabular-nums">{activeViewModel.pathResult.sharedOrganizationIds.length}</strong>
                </div>
                <div>
                  <span className="text-[#78716C]">جوامع مشترک: </span>
                  <strong className="tabular-nums">{activeViewModel.pathResult.sharedCommunityIds.length}</strong>
                </div>
                <div>
                  <span className="text-[#78716C]">هم‌سرمایه‌گذاری‌ها: </span>
                  <strong className="tabular-nums">{activeViewModel.pathResult.mutualInvestmentOrgIds.length}</strong>
                </div>
              </div>
            </div>
          )}

          {/* Contextual Inspector (Relationship Details OR Entity Details) */}
          <div
            data-testid="network-inspector-panel"
            className="bg-white dark:bg-[#111827] border border-[#E5E0D8] dark:border-[#1F2937] rounded-xl p-5 space-y-4"
          >
            {selectedEdge ? (
              <div data-testid="relationship-details" className="space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold flex items-center gap-1.5 text-[#18181B] dark:text-[#F3F4F6]">
                    <GitBranch className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                    <span>جزئیات رابطه</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSelectedEdge(null)}
                    className="text-[11px] text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    بازگشت به گره
                  </button>
                </div>

                <div className="p-3 rounded-lg bg-[#F9F7F3] dark:bg-[#0B0F17] border border-[#E5E0D8] dark:border-[#1F2937] space-y-1.5">
                  <div className="text-[11px] text-[#78716C] dark:text-[#9CA3AF]">
                    {RELATIONSHIP_TYPE_FA[selectedEdge.relationshipType] ?? selectedEdge.relationshipType}
                  </div>
                  <div className="font-bold text-sm text-[#18181B] dark:text-[#F3F4F6]">
                    {selectedEdge.relationshipLabelFa}
                  </div>
                  <div className="text-xs text-[#27272A] dark:text-[#D1D5DB] pt-1">
                    <button
                      type="button"
                      onClick={() => focusOnEntity(selectedEdge.sourceId)}
                      className="font-medium hover:text-blue-700 dark:hover:text-blue-400 underline"
                    >
                      {rawNodeMap.get(selectedEdge.sourceId)?.label ?? selectedEdge.sourceId}
                    </button>
                    {' ← '}
                    <button
                      type="button"
                      onClick={() => focusOnEntity(selectedEdge.targetId)}
                      className="font-medium hover:text-blue-700 dark:hover:text-blue-400 underline"
                    >
                      {rawNodeMap.get(selectedEdge.targetId)?.label ?? selectedEdge.targetId}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-[#57534E] dark:text-[#9CA3AF]">
                  <div>
                    وضعیت: <strong className="text-[#18181B] dark:text-[#F3F4F6]">{STATUS_LABELS[selectedEdge.status]}</strong>
                  </div>
                  <div className="tabular-nums">
                    اطمینان: <strong className="text-[#18181B] dark:text-[#F3F4F6]">{Math.round(selectedEdge.confidence * 100)}٪</strong>
                  </div>
                  {selectedEdge.startDate && (
                    <div className="col-span-2 tabular-nums">
                      بازه زمانی: {selectedEdge.startDate.slice(0, 4)} تا{' '}
                      {selectedEdge.endDate ? selectedEdge.endDate.slice(0, 4) : 'اکنون'}
                    </div>
                  )}
                </div>

                {selectedEdge.notes && (
                  <p className="text-xs leading-relaxed text-[#27272A] dark:text-[#D1D5DB] break-words">
                    {selectedEdge.notes}
                  </p>
                )}

                {selectedEdge.evidenceSource && (
                  <div className="pt-2 border-t border-[#E5E0D8]/70 dark:border-[#1F2937] space-y-1 min-w-0">
                    <div className="text-[11px] text-[#78716C]">منبع مستند:</div>
                    <div className="font-medium text-[#18181B] dark:text-[#F3F4F6] break-words">
                      {selectedEdge.evidenceSource}
                    </div>
                    {selectedEdge.evidenceUrl && (
                      <a
                        href={selectedEdge.evidenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline pt-0.5"
                      >
                        <span>مشاهده مدرک اصلی</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            ) : selectedNode ? (
              <div data-testid="entity-details" className="space-y-3.5 text-xs">
                {/* Identity Header */}
                <div className="flex items-start gap-3">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0"
                    style={{ backgroundColor: getNodeColor(selectedNode) }}
                  >
                    {getInitials(selectedNode.labelEn, selectedNode.label)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-bold text-base text-[#18181B] dark:text-[#F3F4F6] truncate">
                      {selectedNode.label}
                    </h2>
                    <div dir="ltr" className="text-right text-[11px] text-[#78716C] dark:text-[#9CA3AF] truncate">
                      {selectedNode.labelEn}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] text-[#57534E] dark:text-[#9CA3AF]">
                      <span className="font-medium text-[#18181B] dark:text-[#E5E7EB]">
                        {ENTITY_TYPE_LABELS[selectedNode.nodeType]}
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5">
                        <ShieldCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                        {selectedNode.verificationStatus === 'verified' ? 'تاییدشده' : 'تاییدنشده'}
                      </span>
                      {selectedNode.domains && selectedNode.domains.length > 0 && (
                        <>
                          <span>·</span>
                          <span>{selectedNode.domains.map((d) => DOMAIN_LABELS[d] ?? d).join(' / ')}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {selectedNode.shortBioFa && (
                  <p className="text-xs leading-relaxed text-[#27272A] dark:text-[#D1D5DB]">
                    {selectedNode.shortBioFa}
                  </p>
                )}

                {/* Primary Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {selectedNode.nodeType === 'person' && !selectedNode.isPersonal && (
                    <button
                      type="button"
                      data-testid="open-full-profile-btn"
                      onClick={() => onSelectPerson(selectedNode.id)}
                      className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium"
                    >
                      گشودن پروفایل کامل
                    </button>
                  )}

                  {!(explorationMode === 'focus' && focusEntityId === selectedNode.id) && (
                    <button
                      type="button"
                      onClick={() => focusOnEntity(selectedNode.id)}
                      className="px-3 py-1.5 rounded-lg border border-[#E5E0D8] dark:border-[#374151] bg-[#F9F7F3] dark:bg-[#0B0F17] text-xs font-medium hover:bg-[#F1EDE5] dark:hover:bg-[#182235]"
                    >
                      تمرکز گراف روی این گره
                    </button>
                  )}

                  {explorationMode === 'focus' &&
                    activeViewModel.expandableBranchIds.has(selectedNode.id) && (
                      <button
                        type="button"
                        onClick={() => toggleBranchExpand(selectedNode.id)}
                        className="px-3 py-1.5 rounded-lg border border-blue-600 text-blue-700 dark:text-blue-400 text-xs font-medium"
                      >
                        {expandedBranches.has(selectedNode.id)
                          ? 'بستن شاخه ۲-درجه'
                          : 'گسترش شاخه ۲-درجه'}
                      </button>
                    )}
                </div>

                {/* Organizations */}
                {selectedNode.organizations && selectedNode.organizations.length > 0 && (
                  <div className="pt-2.5 border-t border-[#E5E0D8]/70 dark:border-[#1F2937] space-y-1.5">
                    <div className="font-semibold text-[#18181B] dark:text-[#F3F4F6]">سازمان‌ها و نهادهای مرتبط</div>
                    <ul className="space-y-1 text-[11px] text-[#57534E] dark:text-[#9CA3AF]">
                      {selectedNode.organizations.map((org) => (
                        <li key={`${org.id}-${org.role}`} className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => focusOnEntity(org.id)}
                            className="text-blue-700 dark:text-blue-400 hover:underline font-medium"
                          >
                            {org.name}
                          </button>
                          <span>{org.role}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Main Verified Relationships */}
                <div className="pt-2.5 border-t border-[#E5E0D8]/70 dark:border-[#1F2937] space-y-2">
                  <div className="font-semibold text-[#18181B] dark:text-[#F3F4F6] flex items-center justify-between">
                    <span>روابط اصلی مستند</span>
                    <span className="tabular-nums text-[11px] text-[#78716C]">{selectedNodeRelationships.length} مورد</span>
                  </div>
                  {selectedNodeRelationships.length === 0 ? (
                    <p className="text-[11px] text-[#78716C]">با فیلترهای فعلی رابطه‌ای ثبت نشده است.</p>
                  ) : (
                    <ul className="space-y-1.5 max-h-52 overflow-y-auto pl-1">
                      {selectedNodeRelationships.map(({ edge, otherId, other }) => (
                        <li
                          key={edge.id}
                          className="p-2 rounded-lg bg-[#F9F7F3] dark:bg-[#0B0F17] border border-[#E5E0D8]/80 dark:border-[#1F2937] flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => focusOnEntity(otherId)}
                              className="font-semibold text-[#18181B] dark:text-[#F3F4F6] hover:text-blue-700 dark:hover:text-blue-400 block truncate"
                            >
                              {other?.label ?? otherId}
                            </button>
                            <span className="text-[10px] text-[#78716C] dark:text-[#9CA3AF] block truncate">
                              {edge.relationshipLabelFa}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedEdge(edge)}
                            className="text-[10px] text-blue-700 dark:text-blue-400 hover:underline shrink-0"
                          >
                            شواهد
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Official / Evidence Sources */}
                {(selectedNode.website ||
                  selectedNodeRelationships.some((r) => Boolean(r.edge.evidenceUrl))) && (
                  <div className="pt-2.5 border-t border-[#E5E0D8]/70 dark:border-[#1F2937] space-y-1">
                    <div className="font-semibold text-[#18181B] dark:text-[#F3F4F6]">منابع اصلی و اسناد</div>
                    {selectedNode.website && (
                      <a
                        href={selectedNode.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-blue-700 dark:text-blue-400 hover:underline"
                      >
                        <span>وب‌سایت رسمی</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <div className="flex flex-col gap-1">
                      {selectedNodeRelationships
                        .filter((r) => r.edge.evidenceUrl)
                        .slice(0, 3)
                        .map(({ edge }) => (
                          <a
                            key={`src-${edge.id}`}
                            href={edge.evidenceUrl!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-[#57534E] dark:text-[#9CA3AF] hover:text-blue-700 dark:hover:text-blue-400 truncate"
                          >
                            <ExternalLink className="w-3 h-3 shrink-0" />
                            <span className="truncate">{edge.evidenceSource || edge.relationshipLabelFa}</span>
                          </a>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#57534E] dark:text-[#9CA3AF]">
                روی هر گره یا خط اتصال در گراف کلیک کنید تا شناسنامه، روابط و منبع شواهد آن نمایش داده شود.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
