import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Compass,
  GitFork,
  Layers,
  Lock,
  Plus,
  Route,
  Search,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { apiFetch } from '../api/client';
import type {
  Community,
  EntityType,
  GraphNode,
  PersonalNetworkRecord,
  RelationshipEdge,
  UserProfile,
} from '../types/darticle';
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
import { formatDomainFa } from '../utils/labels';

type ExploreMode = 'focus' | 'cluster' | 'hierarchy' | 'path';

interface NetworkViewProps {
  user: UserProfile | null;
  initialMode?: 'global' | 'personal';
  initialPersonalNetworkId?: string | null;
  onOpenAuth: () => void;
  onSelectEntity: (entityId: string) => void;
}

export const NetworkView: React.FC<NetworkViewProps> = ({
  user,
  initialMode = 'global',
  initialPersonalNetworkId = null,
  onOpenAuth,
  onSelectEntity,
}) => {
  const [graphSpace, setGraphSpace] = useState<'global' | 'personal'>(initialMode);
  const [exploreMode, setExploreMode] = useState<ExploreMode>('focus');
  const [domainFilter, setDomainFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [zoom, setZoom] = useState(1);

  const [rawNodes, setRawNodes] = useState<GraphNode[]>([]);
  const [rawEdges, setRawEdges] = useState<RelationshipEdge[]>([]);
  const [communities, setCommunities] = useState<Community[]>([]);

  // Multi Private Personal Networks (strictly max 10, strictly isPublic: false)
  const [personalNetworks, setPersonalNetworks] = useState<PersonalNetworkRecord[]>([]);
  const [selectedPersonalNetId, setSelectedPersonalNetId] = useState<string | null>(initialPersonalNetworkId);
  const [newNetName, setNewNetName] = useState('');
  const [netError, setNetError] = useState<string | null>(null);

  // Interactive Focus, Cluster, and Path state
  const [focusCenterId, setFocusCenterId] = useState<string>('warren-buffett');
  const [focusHistory, setFocusHistory] = useState<string[]>([]);
  const [expandedBranchIds, setExpandedBranchIds] = useState<Set<string>>(new Set());
  const [expandedClusterIds, setExpandedClusterIds] = useState<Set<string>>(new Set(['ai-leaders-circle']));
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>('warren-buffett');
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [pathSourceId, setPathSourceId] = useState<string>('warren-buffett');
  const [pathTargetId, setPathTargetId] = useState<string>('sam-altman');

  // Personal overlay editing controls
  const [customNodeLabel, setCustomNodeLabel] = useState('');
  const [customEdgeTargetId, setCustomEdgeTargetId] = useState('openai');
  const [customEdgeLabel, setCustomEdgeLabel] = useState('');

  const loadPersonalNetworksList = async () => {
    if (!user) return;
    try {
      const res = await apiFetch<{ networks: PersonalNetworkRecord[] }>('/api/v1/networks/personal');
      setPersonalNetworks(res.networks);
      if (!selectedPersonalNetId && res.networks.length > 0) {
        setSelectedPersonalNetId(res.networks[0].id);
      }
    } catch {
      // ignore
    }
  };

  const loadGraph = async () => {
    try {
      const qs = new URLSearchParams();
      if (domainFilter !== 'all') qs.set('domain', domainFilter);
      qs.set('mode', graphSpace);
      if (graphSpace === 'personal' && selectedPersonalNetId) {
        qs.set('networkId', selectedPersonalNetId);
      }
      const res = await apiFetch<{
        nodes: GraphNode[];
        edges: RelationshipEdge[];
        communities: Community[];
        activePersonalNetwork: PersonalNetworkRecord | null;
      }>(`/api/v1/networks?${qs.toString()}`);

      setRawNodes(res.nodes);
      setRawEdges(res.edges);
      setCommunities(res.communities);
      if (res.activePersonalNetwork && !selectedPersonalNetId) {
        setSelectedPersonalNetId(res.activePersonalNetwork.id);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (user) {
      void loadPersonalNetworksList();
    }
  }, [user?.id]);

  useEffect(() => {
    void loadGraph();
  }, [user?.id, graphSpace, selectedPersonalNetId, domainFilter]);

  useEffect(() => {
    if (initialPersonalNetworkId) {
      setGraphSpace('personal');
      setSelectedPersonalNetId(initialPersonalNetworkId);
    }
  }, [initialPersonalNetworkId]);

  const filtered = useMemo(
    () =>
      filterGraphData(rawNodes, rawEdges, {
        domains: domainFilter !== 'all' ? [domainFilter] : undefined,
        searchQuery,
      }),
    [rawNodes, rawEdges, domainFilter, searchQuery]
  );

  const pathResult = useMemo(() => {
    if (exploreMode !== 'path') return null;
    return findDocumentedConnection(filtered.nodes, filtered.edges, communities, pathSourceId, pathTargetId);
  }, [exploreMode, filtered.nodes, filtered.edges, communities, pathSourceId, pathTargetId]);

  const activeGraph = useMemo((): {
    nodes: PositionedGraphNode[];
    edges: RelationshipEdge[];
    expandableBranchIds: Set<string>;
    omittedUndirectedCount: number;
  } => {
    if (exploreMode === 'focus') {
      const sub = buildFocusSubgraph(filtered.nodes, filtered.edges, focusCenterId, expandedBranchIds, 960, 560);
      return { ...sub, omittedUndirectedCount: 0 };
    }
    if (exploreMode === 'cluster') {
      const cl = buildClusterGraph(filtered.nodes, filtered.edges, communities, expandedClusterIds, 960, 560);
      return { nodes: cl.nodes, edges: cl.edges, expandableBranchIds: new Set(), omittedUndirectedCount: 0 };
    }
    if (exploreMode === 'hierarchy') {
      const hi = buildHierarchyGraph(filtered.nodes, filtered.edges, focusCenterId, 960, 560);
      return {
        nodes: hi.nodes,
        edges: hi.edges,
        expandableBranchIds: new Set(),
        omittedUndirectedCount: hi.omittedUndirectedCount,
      };
    }
    // Path mode shows path nodes + neighbors neatly
    if (pathResult && pathResult.shortestPathNodeIds.length > 0) {
      const pSet = new Set([...pathResult.shortestPathNodeIds, ...pathResult.commonConnectionIds]);
      const pEdges = filtered.edges.filter((e) => pSet.has(e.sourceId) && pSet.has(e.targetId));
      const pNodes = filtered.nodes.filter((n) => pSet.has(n.id));
      return {
        nodes: pNodes,
        edges: pEdges,
        expandableBranchIds: new Set(),
        omittedUndirectedCount: 0,
      };
    }
    const sub = buildFocusSubgraph(filtered.nodes, filtered.edges, focusCenterId, new Set(), 960, 560);
    return { ...sub, omittedUndirectedCount: 0 };
  }, [exploreMode, filtered.nodes, filtered.edges, communities, focusCenterId, expandedBranchIds, expandedClusterIds, pathResult]);

  const labelsMap = useMemo(() => {
    const neighborSet = new Set<string>();
    if (selectedNodeId) {
      for (const e of activeGraph.edges) {
        if (e.sourceId === selectedNodeId) neighborSet.add(e.targetId);
        if (e.targetId === selectedNodeId) neighborSet.add(e.sourceId);
      }
    }
    const pathNodeSet = new Set(pathResult?.shortestPathNodeIds ?? []);
    return resolveIntelligentLabels(
      activeGraph.nodes.map((node) => ({
        node,
        radius: node.id === focusCenterId ? 20 : node.isClusterSummary ? 24 : 13,
        isSelected: node.id === selectedNodeId || node.id === focusCenterId,
        isHovered: node.id === hoveredNodeId,
        isNeighbor: neighborSet.has(node.id),
        isSearchHit: filtered.matchedSearchIds.has(node.id),
        isPathNode: pathNodeSet.has(node.id),
      })),
      zoom
    );
  }, [activeGraph, selectedNodeId, focusCenterId, hoveredNodeId, filtered.matchedSearchIds, pathResult, zoom]);

  const selectedNode = rawNodes.find((n) => n.id === selectedNodeId) || null;
  const selectedEdges = useMemo(
    () =>
      selectedNodeId
        ? rawEdges.filter((e) => e.sourceId === selectedNodeId || e.targetId === selectedNodeId)
        : [],
    [rawEdges, selectedNodeId]
  );

  const handleCreatePersonalNetwork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNetName.trim()) return;
    setNetError(null);
    try {
      const res = await apiFetch<{ network: PersonalNetworkRecord }>('/api/v1/networks/personal', {
        method: 'POST',
        body: JSON.stringify({ name: newNetName.trim() }),
      });
      setNewNetName('');
      await loadPersonalNetworksList();
      setSelectedPersonalNetId(res.network.id);
      setGraphSpace('personal');
    } catch (err) {
      setNetError(err instanceof Error ? err.message : 'خطا در ایجاد شبکه شخصی');
    }
  };

  const handleAddPersonalNode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customNodeLabel.trim() || !selectedPersonalNetId) return;
    const nodeId = `custom-${Date.now()}`;
    await apiFetch(`/api/v1/networks/personal/${encodeURIComponent(selectedPersonalNetId)}`, {
      method: 'PUT',
      body: JSON.stringify({
        addedNode: { id: nodeId, label: customNodeLabel.trim(), nodeType: 'person' as EntityType, unverified: true },
      }),
    });
    setCustomNodeLabel('');
    void loadGraph();
  };

  const handleAddPersonalEdge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedNodeId || !customEdgeTargetId || !customEdgeLabel.trim() || !selectedPersonalNetId) return;
    await apiFetch(`/api/v1/networks/personal/${encodeURIComponent(selectedPersonalNetId)}`, {
      method: 'PUT',
      body: JSON.stringify({
        addedEdge: {
          id: `pedge-${Date.now()}`,
          sourceId: selectedNodeId,
          targetId: customEdgeTargetId,
          sourceType: 'person',
          targetType: 'person',
          relationshipType: 'business_partner',
          relationshipLabelFa: customEdgeLabel.trim(),
          status: 'user_added',
          evidenceSource: 'یادداشت شبکه خصوصی کاربر',
          evidenceUrl: null,
          startDate: null,
          endDate: null,
          confidence: 1,
          notes: null,
        },
      }),
    });
    setCustomEdgeLabel('');
    void loadGraph();
  };

  const handleNodeClick = (node: PositionedGraphNode) => {
    if (exploreMode === 'cluster' && node.isClusterSummary && node.clusterId) {
      setExpandedClusterIds((prev) => {
        const next = new Set(prev);
        if (next.has(node.clusterId!)) next.delete(node.clusterId!);
        else next.add(node.clusterId!);
        return next;
      });
      return;
    }

    setSelectedNodeId(node.id);
    if (exploreMode === 'focus' && node.id !== focusCenterId) {
      setFocusHistory((prev) => [...prev.slice(-8), focusCenterId]);
      setFocusCenterId(node.id);
    }
  };

  const edgeLookup = new Map(activeGraph.edges.map((e) => [e.id, e]));
  const nodePosMap = new Map(activeGraph.nodes.map((n) => [n.id, n]));

  // Compute SVG viewBox centered according to zoom
  const vbW = 960 / zoom;
  const vbH = 560 / zoom;
  const vbX = (960 - vbW) / 2;
  const vbY = (560 - vbH) / 2;

  return (
    <div className="space-y-6">
      {/* Top Graph Space & Exploration Controls */}
      <div className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-slate-50">
              شبکه دانش و روابط مستند
            </h1>
            <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
              {graphSpace === 'global'
                ? 'گراف جهانی فقط‌خواندنی بر پایه اسناد تاییدشده — برای ویرایش شخصی به شبکه‌های خصوصی خود بروید.'
                : 'شبکه خصوصی شما (حداکثر ۱۰ شبکه، همیشه غیرعمومی و مجزا از گراف جهانی).'}
            </p>
          </div>

          {/* Global vs Private Personal Switch */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setGraphSpace('global')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  graphSpace === 'global'
                    ? 'bg-white dark:bg-slate-900 text-stone-900 dark:text-slate-100 shadow-xs'
                    : 'text-stone-600 dark:text-slate-400'
                }`}
              >
                گراف جهانی رسمی
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    onOpenAuth();
                    return;
                  }
                  setGraphSpace('personal');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  graphSpace === 'personal'
                    ? 'bg-white dark:bg-slate-900 text-stone-900 dark:text-slate-100 shadow-xs'
                    : 'text-stone-600 dark:text-slate-400'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>شبکه‌های خصوصی من</span>
              </button>
            </div>
          </div>
        </div>

        {/* Private Personal Networks Selector (Zero Public Share Buttons) */}
        {graphSpace === 'personal' && user && (
          <div className="border-t border-stone-100 dark:border-slate-800 pt-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-stone-600 dark:text-slate-300">
                انتخاب شبکه خصوصی ({personalNetworks.length}/10):
              </span>
              <select
                value={selectedPersonalNetId || ''}
                onChange={(e) => setSelectedPersonalNetId(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                {personalNetworks.length === 0 && <option value="">شبکه‌ای وجود ندارد</option>}
                {personalNetworks.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </select>
              {selectedPersonalNetId && (
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/v1/networks/personal/${encodeURIComponent(selectedPersonalNetId)}`, {
                      method: 'DELETE',
                    });
                    setSelectedPersonalNetId(null);
                    void loadPersonalNetworksList();
                  }}
                  title="حذف این شبکه خصوصی"
                  className="p-1.5 text-stone-400 hover:text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <form onSubmit={handleCreatePersonalNetwork} className="flex items-center gap-2">
              <input
                type="text"
                value={newNetName}
                onChange={(e) => setNewNetName(e.target.value)}
                placeholder="نام شبکه جدید..."
                className="px-3 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              <button
                type="submit"
                disabled={personalNetworks.length >= 10}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-800 text-white disabled:opacity-40 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>شبکه جدید</span>
              </button>
            </form>
            {netError && <p className="text-xs text-rose-600">{netError}</p>}
          </div>
        )}

        {/* Mode Toolbar + Domain + Search */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="w-fit max-w-full overflow-x-auto flex items-center gap-1 p-1 bg-stone-100 dark:bg-slate-800 rounded-lg">
            {[
              ['focus', 'حالت تمرکز (پیش‌فرض)', Compass],
              ['cluster', 'خوشه‌های فکری', Layers],
              ['hierarchy', 'سلسله‌مراتب نهادی', GitFork],
              ['path', 'کشف مسیر ارتباط', Route],
            ].map(([m, label, Icon]) => {
              const IconComp = Icon as React.FC<{ className?: string }>;
              return (
                <button
                  key={String(m)}
                  type="button"
                  onClick={() => setExploreMode(m as ExploreMode)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                    exploreMode === m
                      ? 'bg-white dark:bg-slate-900 text-stone-900 dark:text-slate-100 shadow-xs'
                      : 'text-stone-600 dark:text-slate-400'
                  }`}
                >
                  <IconComp className="w-3.5 h-3.5" />
                  <span>{String(label)}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute right-2.5 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجوی گره..."
                className="pr-8 pl-3 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>

            <select
              aria-label="فیلتر حوزه گراف"
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="all">همه حوزه‌ها</option>
              <option value="ai">هوش مصنوعی</option>
              <option value="finance">بازارهای مالی</option>
              <option value="startups">استارتاپ‌ها</option>
              <option value="technology">فناوری</option>
            </select>

            <div className="flex items-center gap-1 border border-stone-200 dark:border-slate-700 rounded-lg px-1">
              <button
                type="button"
                aria-label="بزرگ‌نمایی"
                onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
                className="p-1.5 text-stone-500 hover:text-stone-900"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="کوچک‌نمایی"
                onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
                className="p-1.5 text-stone-500 hover:text-stone-900"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Path Finder Controls */}
        {exploreMode === 'path' && (
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-stone-100 dark:border-slate-800 text-xs">
            <span>مسیر بین:</span>
            <select
              value={pathSourceId}
              onChange={(e) => setPathSourceId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              {rawNodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.label}
                </option>
              ))}
            </select>
            <span>و</span>
            <select
              value={pathTargetId}
              onChange={(e) => setPathTargetId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              {rawNodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.label}
                </option>
              ))}
            </select>
            {pathResult && (
              <span className="font-medium text-blue-800 dark:text-blue-400">{pathResult.reasonFa}</span>
            )}
          </div>
        )}

        {/* Focus History & Breadcrumb */}
        {exploreMode === 'focus' && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <span>مرکز تمرکز:</span>
              <strong className="text-stone-900 dark:text-slate-100">
                {rawNodes.find((n) => n.id === focusCenterId)?.label || focusCenterId}
              </strong>
              {focusHistory.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const prev = focusHistory[focusHistory.length - 1];
                    setFocusHistory((h) => h.slice(0, -1));
                    setFocusCenterId(prev);
                    setSelectedNodeId(prev);
                  }}
                  className="text-blue-800 dark:text-blue-400 hover:underline mr-2"
                >
                  بازگشت به گره قبلی
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {Array.from(activeGraph.expandableBranchIds)
                .slice(0, 4)
                .map((bid) => {
                  const bNode = rawNodes.find((n) => n.id === bid);
                  const isExp = expandedBranchIds.has(bid);
                  return (
                    <button
                      key={bid}
                      type="button"
                      onClick={() =>
                        setExpandedBranchIds((prev) => {
                          const next = new Set(prev);
                          if (next.has(bid)) next.delete(bid);
                          else next.add(bid);
                          return next;
                        })
                      }
                      className={`px-2 py-1 rounded border text-[11px] transition-colors ${
                        isExp
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300'
                          : 'border-stone-200 dark:border-slate-700'
                      }`}
                    >
                      {isExp ? 'بستن شاخه' : '+ گسترش'} {bNode?.label || bid}
                    </button>
                  );
                })}
            </div>
          </div>
        )}
      </div>

      {/* Main Split: Interactive SVG Graph + Detail Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <svg
            viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
            className="w-full h-[280px] sm:h-[380px] md:h-[480px] lg:h-[540px] bg-[#F9F7F3] dark:bg-[#0B0F17] select-none"
            aria-label="نمودار تعاملی گراف دانش"
          >
            {/* Curved Bezier Edges */}
            {activeGraph.edges.map((edge) => {
              const src = nodePosMap.get(edge.sourceId);
              const tgt = nodePosMap.get(edge.targetId);
              if (!src || !tgt) return null;
              const curved = computeCurvedEdgePath(src.x, src.y, tgt.x, tgt.y);
              const isHighlighted =
                selectedNodeId && (edge.sourceId === selectedNodeId || edge.targetId === selectedNodeId);
              const isPathEdge = pathResult?.shortestPathEdgeIds.includes(edge.id);
              return (
                <g key={edge.id}>
                  <path
                    d={curved.d}
                    fill="none"
                    stroke={
                      isPathEdge
                        ? '#2563EB'
                        : edge.isPersonalOverlay
                          ? '#D97706'
                          : isHighlighted
                            ? '#1E40AF'
                            : '#CBD5E1'
                    }
                    strokeWidth={isPathEdge || isHighlighted ? 2.4 : 1.3}
                    strokeDasharray={edge.status === 'rumored' ? '4 4' : undefined}
                    opacity={isHighlighted || isPathEdge ? 0.95 : 0.65}
                  />
                </g>
              );
            })}

            {/* Graph Nodes */}
            {activeGraph.nodes.map((node) => {
              const isCenter = node.id === focusCenterId && exploreMode === 'focus';
              const isSelected = node.id === selectedNodeId;
              const isSearchHit = filtered.matchedSearchIds.has(node.id);
              const radius = node.isClusterSummary ? 24 : isCenter ? 19 : isSelected ? 16 : 12;
              const labelMeta = labelsMap[node.id];

              const fillClass =
                node.nodeType === 'person'
                  ? 'fill-blue-800 dark:fill-blue-500'
                  : node.nodeType === 'fund'
                    ? 'fill-emerald-700 dark:fill-emerald-500'
                    : node.nodeType === 'community'
                      ? 'fill-stone-700 dark:fill-slate-600'
                      : 'fill-amber-700 dark:fill-amber-500';

              return (
                <g
                  key={node.id}
                  onClick={() => handleNodeClick(node)}
                  onMouseEnter={() => setHoveredNodeId(node.id)}
                  onMouseLeave={() => setHoveredNodeId(null)}
                  className="cursor-pointer"
                >
                  {node.nodeType === 'person' || node.nodeType === 'community' ? (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={radius}
                      className={fillClass}
                      stroke={isSearchHit || isSelected ? '#F59E0B' : '#FFFFFF'}
                      strokeWidth={isSelected || isSearchHit ? 3 : 1.6}
                    />
                  ) : (
                    <rect
                      x={node.x - radius}
                      y={node.y - radius}
                      width={radius * 2}
                      height={radius * 2}
                      rx={4}
                      className={fillClass}
                      stroke={isSearchHit || isSelected ? '#F59E0B' : '#FFFFFF'}
                      strokeWidth={isSelected || isSearchHit ? 3 : 1.6}
                    />
                  )}

                  {labelMeta?.visible && (
                    <text
                      x={labelMeta.x + labelMeta.dx}
                      y={labelMeta.y + labelMeta.dy}
                      textAnchor={labelMeta.anchor}
                      className="fill-stone-900 dark:fill-slate-100 text-[11px] font-semibold pointer-events-none"
                    >
                      {labelMeta.text}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Compact Legend */}
          <div className="px-4 py-2.5 border-t border-stone-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-[11px] text-stone-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-4">
              <span>● دایره آبی: فرد</span>
              <span>■ مربع کهربایی: شرکت / آزمایشگاه</span>
              <span>■ مربع سبز: صندوق / VC</span>
            </div>
            <span className="tabular-nums">
              {activeGraph.nodes.length} گره نمایش‌داده‌شده · {activeGraph.edges.length} پیوند
            </span>
          </div>
        </div>

        {/* Detail Inspector & Private Network Editor Sidebar */}
        <aside className="bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
          {!selectedNode ? (
            <p className="text-xs text-stone-500 text-center py-6">
              روی هر گره در گراف کلیک کنید تا جزئیات روابط و مستندات آن نمایش داده شود.
            </p>
          ) : (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-stone-500 dark:text-slate-400">
                    {selectedNode.entitySubtype || formatDomainFa(selectedNode.domain)}
                  </span>
                  {selectedNode.nodeType !== 'community' && !selectedNode.isPersonal && (
                    <button
                      type="button"
                      onClick={() => onSelectEntity(selectedNode.id)}
                      className="text-xs font-medium text-blue-800 dark:text-blue-400 hover:underline"
                    >
                      مشاهده پروفایل کامل
                    </button>
                  )}
                </div>
                <h3 className="text-lg font-bold text-stone-900 dark:text-slate-100">
                  {selectedNode.label}
                </h3>
                <p className="text-xs text-stone-400 font-editorial-latin" dir="ltr">
                  {selectedNode.labelEn}
                </p>
                {selectedNode.shortBioFa && (
                  <p className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
                    {selectedNode.shortBioFa}
                  </p>
                )}
              </div>

              {/* Connected Edges & Evidence */}
              <div className="border-t border-stone-100 dark:border-slate-800 pt-4 space-y-2.5">
                <h4 className="text-xs font-bold text-stone-700 dark:text-slate-300">
                  روابط مستند ({selectedEdges.length})
                </h4>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {selectedEdges.slice(0, 12).map((edge) => {
                    const otherId = edge.sourceId === selectedNode.id ? edge.targetId : edge.sourceId;
                    const otherNode = rawNodes.find((n) => n.id === otherId);
                    return (
                      <div
                        key={edge.id}
                        className="p-2.5 rounded-lg bg-stone-50 dark:bg-slate-800/60 border border-stone-100 dark:border-slate-800 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedNodeId(otherId);
                              if (exploreMode === 'focus') setFocusCenterId(otherId);
                            }}
                            className="font-semibold text-blue-800 dark:text-blue-400 hover:underline flex items-center gap-1"
                          >
                            <Building2 className="w-3 h-3" />
                            <span>{otherNode?.label || otherId}</span>
                          </button>
                          <span className="text-[11px] text-stone-400">
                            {edge.isPersonalOverlay ? 'افزوده شخصی' : edge.status === 'confirmed' ? 'مستند' : edge.status}
                          </span>
                        </div>
                        <p className="text-stone-600 dark:text-slate-300">{edge.relationshipLabelFa}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Personal Network Private Editing Controls (only in personal space) */}
              {graphSpace === 'personal' && user && selectedPersonalNetId && (
                <div className="border-t border-stone-100 dark:border-slate-800 pt-4 space-y-4">
                  <h4 className="text-xs font-bold text-amber-800 dark:text-amber-400">
                    ویرایش شبکه خصوصی شما
                  </h4>

                  <form onSubmit={handleAddPersonalNode} className="space-y-2">
                    <label className="block text-[11px] text-stone-500">افزودن گره جدید فقط در این شبکه</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={customNodeLabel}
                        onChange={(e) => setCustomNodeLabel(e.target.value)}
                        placeholder="نام گره شخصی..."
                        className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-200 dark:border-slate-700"
                      >
                        افزودن
                      </button>
                    </div>
                  </form>

                  <form onSubmit={handleAddPersonalEdge} className="space-y-2">
                    <label className="block text-[11px] text-stone-500">
                      افزودن ارتباط از «{selectedNode.label}» به:
                    </label>
                    <select
                      value={customEdgeTargetId}
                      onChange={(e) => setCustomEdgeTargetId(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      {rawNodes
                        .filter((n) => n.id !== selectedNode.id)
                        .map((n) => (
                          <option key={n.id} value={n.id}>
                            {n.label}
                          </option>
                        ))}
                    </select>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={customEdgeLabel}
                        onChange={(e) => setCustomEdgeLabel(e.target.value)}
                        placeholder="عنوان رابطه..."
                        className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-800 text-white"
                      >
                        ثبت پیوند
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </>
          )}
        </aside>
      </div>
    </div>
  );
};
