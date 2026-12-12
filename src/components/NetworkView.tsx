import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Compass,
  Crosshair,
  GitFork,
  Layers,
  Lock,
  Maximize2,
  Plus,
  RotateCcw,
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
  VerificationStatus,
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
import { resolveAssetUrl } from '../utils/assets';
import { formatDomainFa, formatEntityTypeFa } from '../utils/labels';
import { EntityAvatar } from './EntityAvatar';

type ExploreMode = 'focus' | 'cluster' | 'hierarchy' | 'path';

interface NetworkSearchItem {
  id: string;
  name: string;
  nameFa: string;
  nodeType: EntityType;
  entitySubtype?: string;
  domain: string;
  domains?: string[];
  verificationStatus: VerificationStatus;
  imageUrl?: string | null;
  xHandle?: string | null;
  degree: number;
}

interface NetworkViewProps {
  user: UserProfile | null;
  initialMode?: 'global' | 'personal';
  initialPersonalNetworkId?: string | null;
  onOpenAuth: () => void;
  onSelectEntity: (entityId: string) => void;
}

const SVG_BASE_W = 960;
const SVG_BASE_H = 560;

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
  const [searchResults, setSearchResults] = useState<NetworkSearchItem[]>([]);
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);

  const [zoom, setZoom] = useState(1);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [draggedPositions, setDraggedPositions] = useState<Record<string, { x: number; y: number }>>({});
  const [failedAvatarIds, setFailedAvatarIds] = useState<Set<string>>(new Set());
  const [isPanning, setIsPanning] = useState(false);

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

  const svgRef = useRef<SVGSVGElement | null>(null);
  const svgContainerRef = useRef<HTMLDivElement | null>(null);
  const searchWrapperRef = useRef<HTMLDivElement | null>(null);

  const dragStateRef = useRef<
    | {
        kind: 'node';
        nodeId: string;
        startClientX: number;
        startClientY: number;
        startSvgX: number;
        startSvgY: number;
        nodeOrigX: number;
        nodeOrigY: number;
        moved: boolean;
      }
    | {
        kind: 'pan';
        startClientX: number;
        startClientY: number;
        origPanX: number;
        origPanY: number;
      }
    | null
  >(null);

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

  const loadGraph = async (forcedFocusEntityId?: string) => {
    try {
      const qs = new URLSearchParams();
      if (domainFilter !== 'all') qs.set('domain', domainFilter);
      qs.set('mode', graphSpace);
      if (graphSpace === 'personal' && selectedPersonalNetId) {
        qs.set('networkId', selectedPersonalNetId);
      }
      if (forcedFocusEntityId) {
        qs.set('focusEntityId', forcedFocusEntityId);
      }
      const res = await apiFetch<{
        nodes: GraphNode[];
        edges: RelationshipEdge[];
        communities: Community[];
        savedPositions?: Record<string, { x: number; y: number }>;
        activePersonalNetwork: PersonalNetworkRecord | null;
      }>(`/api/v1/networks?${qs.toString()}`);

      setRawNodes(res.nodes);
      setRawEdges(res.edges);
      setCommunities(res.communities);
      if (graphSpace === 'personal') {
        const positions = res.savedPositions || res.activePersonalNetwork?.nodePositions || {};
        setDraggedPositions(positions);
      } else {
        setDraggedPositions({});
      }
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

  // Full-DB search with debounced dropdown
  useEffect(() => {
    if (!searchDropdownOpen && !searchQuery.trim()) {
      return;
    }
    const timer = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const res = await apiFetch<{ items: NetworkSearchItem[] }>(
          `/api/v1/networks/search?q=${encodeURIComponent(searchQuery.trim())}`
        );
        setSearchResults(res.items);
      } catch {
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [searchQuery, searchDropdownOpen]);

  // Close search dropdown on outside click or Escape
  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (searchWrapperRef.current && !searchWrapperRef.current.contains(e.target as Node)) {
        setSearchDropdownOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  // Non-passive mouse wheel zoom on canvas container
  useEffect(() => {
    const el = svgContainerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      setZoom((prev) => Number(Math.min(2.8, Math.max(0.35, prev * factor)).toFixed(3)));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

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
      const sub = buildFocusSubgraph(
        filtered.nodes,
        filtered.edges,
        focusCenterId,
        expandedBranchIds,
        SVG_BASE_W,
        SVG_BASE_H
      );
      return { ...sub, omittedUndirectedCount: 0 };
    }
    if (exploreMode === 'cluster') {
      const cl = buildClusterGraph(
        filtered.nodes,
        filtered.edges,
        communities,
        expandedClusterIds,
        SVG_BASE_W,
        SVG_BASE_H
      );
      return { nodes: cl.nodes, edges: cl.edges, expandableBranchIds: new Set(), omittedUndirectedCount: 0 };
    }
    if (exploreMode === 'hierarchy') {
      const hi = buildHierarchyGraph(
        filtered.nodes,
        filtered.edges,
        focusCenterId,
        SVG_BASE_W,
        SVG_BASE_H
      );
      return {
        nodes: hi.nodes,
        edges: hi.edges,
        expandableBranchIds: new Set(),
        omittedUndirectedCount: hi.omittedUndirectedCount,
      };
    }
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
    const sub = buildFocusSubgraph(filtered.nodes, filtered.edges, focusCenterId, new Set(), SVG_BASE_W, SVG_BASE_H);
    return { ...sub, omittedUndirectedCount: 0 };
  }, [exploreMode, filtered.nodes, filtered.edges, communities, focusCenterId, expandedBranchIds, expandedClusterIds, pathResult]);

  // Apply user-dragged / persisted positions cleanly over deterministic coordinates
  const renderedNodes = useMemo(
    () =>
      activeGraph.nodes.map((n) => {
        const override = draggedPositions[n.id];
        return override ? { ...n, x: override.x, y: override.y } : n;
      }),
    [activeGraph.nodes, draggedPositions]
  );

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
      renderedNodes.map((node) => ({
        node,
        radius: node.isClusterSummary ? 26 : node.id === focusCenterId && exploreMode === 'focus' ? 23 : 17,
        isSelected: node.id === selectedNodeId || (exploreMode === 'focus' && node.id === focusCenterId),
        isHovered: node.id === hoveredNodeId,
        isNeighbor: neighborSet.has(node.id),
        isSearchHit: filtered.matchedSearchIds.has(node.id),
        isPathNode: pathNodeSet.has(node.id),
      })),
      zoom
    );
  }, [renderedNodes, activeGraph.edges, selectedNodeId, focusCenterId, exploreMode, hoveredNodeId, filtered.matchedSearchIds, pathResult, zoom]);

  const selectedNode = rawNodes.find((n) => n.id === selectedNodeId) || null;
  const selectedEdges = useMemo(
    () =>
      selectedNodeId
        ? rawEdges.filter((e) => e.sourceId === selectedNodeId || e.targetId === selectedNodeId)
        : [],
    [rawEdges, selectedNodeId]
  );

  const vbW = SVG_BASE_W / zoom;
  const vbH = SVG_BASE_H / zoom;
  const vbX = (SVG_BASE_W - vbW) / 2 + panOffset.x;
  const vbY = (SVG_BASE_H - vbH) / 2 + panOffset.y;

  const clientToSvg = (clientX: number, clientY: number): { x: number; y: number } => {
    const svg = svgRef.current;
    if (!svg) return { x: SVG_BASE_W / 2, y: SVG_BASE_H / 2 };
    const ctm = svg.getScreenCTM();
    if (ctm) {
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const inv = pt.matrixTransform(ctm.inverse());
      return { x: inv.x, y: inv.y };
    }
    const rect = svg.getBoundingClientRect();
    const rx = (clientX - rect.left) / Math.max(1, rect.width);
    const ry = (clientY - rect.top) / Math.max(1, rect.height);
    return { x: vbX + rx * vbW, y: vbY + ry * vbH };
  };

  const handleSelectSearchResult = async (item: NetworkSearchItem) => {
    setSearchDropdownOpen(false);
    setSearchQuery('');
    setSelectedNodeId(item.id);
    setPanOffset({ x: 0, y: 0 });

    if (item.nodeType === 'community') {
      setExploreMode('cluster');
      setExpandedClusterIds((prev) => new Set([...prev, item.id]));
      return;
    }

    if (focusCenterId !== item.id) {
      setFocusHistory((prev) => [...prev.slice(-8), focusCenterId]);
    }
    setExploreMode('focus');
    setFocusCenterId(item.id);
    setExpandedBranchIds(new Set());

    if (!rawNodes.some((n) => n.id === item.id)) {
      await loadGraph(item.id);
    }
  };

  const handleFitToScreen = () => {
    if (renderedNodes.length === 0) {
      setZoom(1);
      setPanOffset({ x: 0, y: 0 });
      return;
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const n of renderedNodes) {
      if (n.x < minX) minX = n.x;
      if (n.x > maxX) maxX = n.x;
      if (n.y < minY) minY = n.y;
      if (n.y > maxY) maxY = n.y;
    }
    const pad = 95;
    const spanW = Math.max(200, maxX - minX + pad * 2);
    const spanH = Math.max(160, maxY - minY + pad * 2);
    const nextZoom = Number(
      Math.min(2.2, Math.max(0.45, Math.min(SVG_BASE_W / spanW, SVG_BASE_H / spanH))).toFixed(2)
    );
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;
    setZoom(nextZoom);
    setPanOffset({ x: midX - SVG_BASE_W / 2, y: midY - SVG_BASE_H / 2 });
  };

  const handleCenterSelected = () => {
    const targetId = selectedNodeId || focusCenterId;
    const target = renderedNodes.find((n) => n.id === targetId);
    if (!target) {
      setPanOffset({ x: 0, y: 0 });
      return;
    }
    setPanOffset({ x: target.x - SVG_BASE_W / 2, y: target.y - SVG_BASE_H / 2 });
  };

  const handleResetLayout = async () => {
    setDraggedPositions({});
    setZoom(1);
    setPanOffset({ x: 0, y: 0 });
    if (graphSpace === 'personal' && selectedPersonalNetId) {
      try {
        await apiFetch(`/api/v1/networks/personal/${encodeURIComponent(selectedPersonalNetId)}`, {
          method: 'PUT',
          body: JSON.stringify({ resetPositions: true }),
        });
        void loadGraph();
      } catch {
        // ignore
      }
    }
  };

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
      setPanOffset({ x: 0, y: 0 });
    }
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragStateRef.current = {
      kind: 'pan',
      startClientX: e.clientX,
      startClientY: e.clientY,
      origPanX: panOffset.x,
      origPanY: panOffset.y,
    };
    setIsPanning(true);
  };

  const handleNodePointerDown = (e: React.PointerEvent<SVGGElement>, node: PositionedGraphNode) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const svgPt = clientToSvg(e.clientX, e.clientY);
    svgRef.current?.setPointerCapture?.(e.pointerId);
    dragStateRef.current = {
      kind: 'node',
      nodeId: node.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startSvgX: svgPt.x,
      startSvgY: svgPt.y,
      nodeOrigX: node.x,
      nodeOrigY: node.y,
      moved: false,
    };
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const state = dragStateRef.current;
    if (!state) return;

    if (state.kind === 'pan') {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const scaleX = vbW / Math.max(1, rect.width);
      const scaleY = vbH / Math.max(1, rect.height);
      const dx = (e.clientX - state.startClientX) * scaleX;
      const dy = (e.clientY - state.startClientY) * scaleY;
      setPanOffset({
        x: Math.round((state.origPanX - dx) * 10) / 10,
        y: Math.round((state.origPanY - dy) * 10) / 10,
      });
      return;
    }

    const distPx = Math.hypot(e.clientX - state.startClientX, e.clientY - state.startClientY);
    if (distPx > 4) {
      state.moved = true;
    }
    if (state.moved) {
      const svgPt = clientToSvg(e.clientX, e.clientY);
      const nextX = Math.round(state.nodeOrigX + (svgPt.x - state.startSvgX));
      const nextY = Math.round(state.nodeOrigY + (svgPt.y - state.startSvgY));
      setDraggedPositions((prev) => ({
        ...prev,
        [state.nodeId]: { x: nextX, y: nextY },
      }));
    }
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const state = dragStateRef.current;
    dragStateRef.current = null;
    setIsPanning(false);
    if (!state) return;
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    } catch {
      // ignore
    }

    if (state.kind === 'node') {
      const node = renderedNodes.find((n) => n.id === state.nodeId);
      if (!state.moved && node) {
        handleNodeClick(node);
      } else if (state.moved && graphSpace === 'personal' && selectedPersonalNetId) {
        const finalPos = draggedPositions[state.nodeId];
        if (finalPos) {
          void apiFetch(`/api/v1/networks/personal/${encodeURIComponent(selectedPersonalNetId)}`, {
            method: 'PUT',
            body: JSON.stringify({ nodePositions: { [state.nodeId]: finalPos } }),
          }).catch(() => {});
        }
      }
    }
  };

  const nodePosMap = new Map(renderedNodes.map((n) => [n.id, n]));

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
                ? 'گراف جهانی فقط‌خواندنی بر پایه اسناد تاییدشده — گره‌ها قابل جابه‌جایی موقت و پیمایش هستند؛ برای ذخیره شخصی به شبکه‌های خصوصی بروید.'
                : 'شبکه خصوصی شما (حداکثر ۱۰ شبکه، همیشه غیرعمومی، همراه با ذخیره موقعیت گره‌ها).'}
            </p>
          </div>

          {/* Global vs Private Personal Switch */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setGraphSpace('global')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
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
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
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
                  aria-label="حذف این شبکه خصوصی"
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

        {/* Mode Toolbar + Full-DB Search Dropdown + Domain + Interactive Canvas Controls */}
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
            {/* Full-Database Network Search with Live Dropdown */}
            <div ref={searchWrapperRef} className="relative">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute right-2.5 top-2.5 pointer-events-none" />
              <input
                type="text"
                role="combobox"
                aria-expanded={searchDropdownOpen}
                aria-label="جستجو در کل شبکه دانش"
                value={searchQuery}
                onFocus={() => setSearchDropdownOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchDropdownOpen(true);
                }}
                placeholder="جستجوی نام، @X یا شرکت..."
                className="w-56 sm:w-64 pr-8 pl-3 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-900 dark:text-slate-100"
              />

              {searchDropdownOpen && (
                <div
                  role="listbox"
                  aria-label="نتایج جستجوی شبکه"
                  className="absolute left-0 right-0 mt-1.5 z-30 max-h-72 overflow-y-auto rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-[#111827] shadow-lg divide-y divide-stone-100 dark:divide-slate-800"
                >
                  {searchLoading ? (
                    <div className="px-3 py-3 text-xs text-stone-500 dark:text-slate-400 text-center">
                      در حال جستجو در کل پایگاه داده...
                    </div>
                  ) : searchResults.length === 0 ? (
                    <div className="px-3 py-3 text-xs text-stone-500 dark:text-slate-400 text-center">
                      موجودیتی با این عبارت یافت نشد.
                    </div>
                  ) : (
                    searchResults.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        onClick={() => void handleSelectSearchResult(item)}
                        className="w-full text-right px-3 py-2.5 hover:bg-stone-50 dark:hover:bg-slate-800/80 flex items-center justify-between gap-2 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <EntityAvatar
                            nameFa={item.nameFa}
                            name={item.name}
                            imageUrl={item.imageUrl}
                            entityType={item.nodeType}
                            size="xs"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-stone-900 dark:text-slate-100 truncate">
                              {item.nameFa}
                            </div>
                            <div className="text-[11px] text-stone-500 dark:text-slate-400 truncate">
                              <span className="font-editorial-latin" dir="ltr">
                                {item.name}
                              </span>
                              {item.xHandle && (
                                <span className="font-mono-tabular text-blue-700 dark:text-blue-400 mr-1.5" dir="ltr">
                                  {item.xHandle}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <span className="text-[10px] text-stone-400 tabular-nums whitespace-nowrap shrink-0">
                          {item.degree} پیوند
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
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

            <div className="flex items-center gap-0.5 border border-stone-200 dark:border-slate-700 rounded-lg px-1 bg-white dark:bg-slate-900">
              <button
                type="button"
                title="بزرگ‌نمایی"
                aria-label="بزرگ‌نمایی"
                onClick={() => setZoom((z) => Math.min(2.8, Number((z + 0.2).toFixed(2))))}
                className="p-1.5 text-stone-600 dark:text-slate-300 hover:text-stone-900 dark:hover:text-white"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="کوچک‌نمایی"
                aria-label="کوچک‌نمایی"
                onClick={() => setZoom((z) => Math.max(0.35, Number((z - 0.2).toFixed(2))))}
                className="p-1.5 text-stone-600 dark:text-slate-300 hover:text-stone-900 dark:hover:text-white"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="تنظیم در قاب"
                aria-label="تنظیم در قاب"
                onClick={handleFitToScreen}
                className="p-1.5 text-stone-600 dark:text-slate-300 hover:text-stone-900 dark:hover:text-white"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="مرکز روی گره منتخب"
                aria-label="مرکز روی گره منتخب"
                onClick={handleCenterSelected}
                className="p-1.5 text-stone-600 dark:text-slate-300 hover:text-stone-900 dark:hover:text-white"
              >
                <Crosshair className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="بازنشانی چیدمان"
                aria-label="بازنشانی چیدمان"
                onClick={() => void handleResetLayout()}
                className="p-1.5 text-stone-600 dark:text-slate-300 hover:text-stone-900 dark:hover:text-white"
              >
                <RotateCcw className="w-3.5 h-3.5" />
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
                    setPanOffset({ x: 0, y: 0 });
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
        <div
          ref={svgContainerRef}
          className="lg:col-span-2 bg-white dark:bg-[#111827] border border-stone-200 dark:border-slate-800 rounded-2xl overflow-hidden"
        >
          <svg
            ref={svgRef}
            viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
            onPointerDown={handleSvgPointerDown}
            onPointerMove={handleSvgPointerMove}
            onPointerUp={handleSvgPointerUp}
            onPointerCancel={handleSvgPointerUp}
            className={`w-full h-[280px] sm:h-[380px] md:h-[480px] lg:h-[540px] bg-[#F9F7F3] dark:bg-[#0B0F17] select-none touch-none ${
              isPanning ? 'cursor-grabbing' : 'cursor-grab'
            }`}
            aria-label="نمودار تعاملی گراف دانش"
          >
            {/* ClipPaths for SVG node portraits & brand icons */}
            <defs>
              {renderedNodes.map((node) => {
                if (!node.imageUrl || failedAvatarIds.has(node.id)) return null;
                const isCenter = node.id === focusCenterId && exploreMode === 'focus';
                const isSelected = node.id === selectedNodeId;
                const radius = node.isClusterSummary ? 26 : isCenter ? 23 : isSelected ? 19 : 16;
                const innerR = Math.max(4, radius - 2);
                const clipId = `node-clip-${node.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
                return node.nodeType === 'person' || node.nodeType === 'community' ? (
                  <clipPath key={clipId} id={clipId}>
                    <circle cx={node.x} cy={node.y} r={innerR} />
                  </clipPath>
                ) : (
                  <clipPath key={clipId} id={clipId}>
                    <rect
                      x={node.x - innerR}
                      y={node.y - innerR}
                      width={innerR * 2}
                      height={innerR * 2}
                      rx={4}
                    />
                  </clipPath>
                );
              })}
            </defs>

            {/* Curved Bezier Edges + Highlighted Relationship Labels */}
            {activeGraph.edges.map((edge) => {
              const src = nodePosMap.get(edge.sourceId);
              const tgt = nodePosMap.get(edge.targetId);
              if (!src || !tgt) return null;
              const curved = computeCurvedEdgePath(src.x, src.y, tgt.x, tgt.y);
              const activeFocusId = hoveredNodeId || selectedNodeId;
              const isHighlighted =
                Boolean(activeFocusId) && (edge.sourceId === activeFocusId || edge.targetId === activeFocusId);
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
                            : '#94A3B8'
                    }
                    strokeWidth={isPathEdge || isHighlighted ? 2.4 : 1.3}
                    strokeDasharray={edge.status === 'rumored' ? '4 4' : undefined}
                    opacity={isHighlighted || isPathEdge ? 0.95 : 0.45}
                  />
                  {(isHighlighted || isPathEdge) && (
                    <text
                      x={curved.midX}
                      y={curved.midY}
                      textAnchor="middle"
                      className="fill-stone-800 dark:fill-slate-200 stroke-[#F9F7F3] dark:stroke-[#0B0F17] stroke-[3px] text-[9.5px] font-medium pointer-events-none"
                      style={{ paintOrder: 'stroke' }}
                    >
                      {edge.relationshipLabelFa}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Graph Nodes with Avatars + Monogram Fallbacks + Crisp Labels */}
            {renderedNodes.map((node) => {
              const isCenter = node.id === focusCenterId && exploreMode === 'focus';
              const isSelected = node.id === selectedNodeId;
              const isSearchHit = filtered.matchedSearchIds.has(node.id);
              const radius = node.isClusterSummary ? 26 : isCenter ? 23 : isSelected ? 19 : 16;
              const labelMeta = labelsMap[node.id];
              const hasImage = Boolean(node.imageUrl) && !failedAvatarIds.has(node.id);
              const clipId = `node-clip-${node.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
              const innerR = Math.max(4, radius - 2);

              const fillClass =
                node.nodeType === 'person'
                  ? 'fill-blue-800 dark:fill-blue-600'
                  : node.nodeType === 'fund'
                    ? 'fill-emerald-700 dark:fill-emerald-600'
                    : node.nodeType === 'community'
                      ? 'fill-stone-700 dark:fill-slate-600'
                      : 'fill-amber-700 dark:fill-amber-600';

              const strokeColor =
                isSearchHit || isSelected
                  ? '#F59E0B'
                  : node.verificationStatus === 'unverified'
                    ? '#D97706'
                    : '#FFFFFF';

              return (
                <g
                  key={node.id}
                  data-node-id={node.id}
                  onPointerDown={(e) => handleNodePointerDown(e, node)}
                  onMouseEnter={() => setHoveredNodeId(node.id)}
                  onMouseLeave={() => setHoveredNodeId(null)}
                  className="cursor-pointer"
                >
                  {node.nodeType === 'person' || node.nodeType === 'community' ? (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={radius}
                      className={hasImage ? 'fill-white dark:fill-slate-900' : fillClass}
                      stroke={strokeColor}
                      strokeWidth={isSelected || isSearchHit ? 3 : 2}
                      strokeDasharray={node.verificationStatus === 'unverified' ? '3 2' : undefined}
                    />
                  ) : (
                    <rect
                      x={node.x - radius}
                      y={node.y - radius}
                      width={radius * 2}
                      height={radius * 2}
                      rx={5}
                      fill={hasImage ? '#FFFFFF' : undefined}
                      className={hasImage ? undefined : fillClass}
                      stroke={strokeColor}
                      strokeWidth={isSelected || isSearchHit ? 3 : 2}
                      strokeDasharray={node.verificationStatus === 'unverified' ? '3 2' : undefined}
                    />
                  )}

                  {hasImage ? (
                    <image
                      href={resolveAssetUrl(node.imageUrl!)}
                      x={node.nodeType === 'person' || node.nodeType === 'community' ? node.x - innerR : node.x - (innerR - 2)}
                      y={node.nodeType === 'person' || node.nodeType === 'community' ? node.y - innerR : node.y - (innerR - 2)}
                      width={node.nodeType === 'person' || node.nodeType === 'community' ? innerR * 2 : (innerR - 2) * 2}
                      height={node.nodeType === 'person' || node.nodeType === 'community' ? innerR * 2 : (innerR - 2) * 2}
                      preserveAspectRatio={node.nodeType === 'person' || node.nodeType === 'community' ? 'xMidYMid slice' : 'xMidYMid meet'}
                      clipPath={`url(#${clipId})`}
                      className="pointer-events-none"
                      onError={() => {
                        setFailedAvatarIds((prev) => new Set([...prev, node.id]));
                      }}
                    />
                  ) : (
                    <text
                      x={node.x}
                      y={node.y + 4}
                      textAnchor="middle"
                      className="fill-white text-[11px] font-bold pointer-events-none"
                    >
                      {(node.label || node.labelEn || '؟').trim().charAt(0)}
                    </text>
                  )}

                  {labelMeta?.visible && (
                    <text
                      x={labelMeta.x + labelMeta.dx}
                      y={labelMeta.y + labelMeta.dy}
                      textAnchor={labelMeta.anchor}
                      className="fill-stone-900 dark:fill-slate-100 stroke-[#F9F7F3] dark:stroke-[#0B0F17] stroke-[3.5px] text-[11px] font-semibold pointer-events-none"
                      style={{ paintOrder: 'stroke' }}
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
              <span>کشیدن گره: جابه‌جایی · کشیدن پس‌زمینه: پیمایش</span>
            </div>
            <span className="tabular-nums">
              {renderedNodes.length} گره نمایش‌داده‌شده · {activeGraph.edges.length} پیوند · {Math.round(zoom * 100)}%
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
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-stone-500 dark:text-slate-400">
                    {selectedNode.entitySubtype || formatDomainFa(selectedNode.domain)}
                  </span>
                  {selectedNode.nodeType !== 'community' && !selectedNode.isPersonal && (
                    <button
                      type="button"
                      onClick={() => onSelectEntity(selectedNode.id)}
                      className="text-xs font-medium text-blue-800 dark:text-blue-400 hover:underline whitespace-nowrap"
                    >
                      مشاهده پروفایل کامل
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <EntityAvatar
                    nameFa={selectedNode.label}
                    name={selectedNode.labelEn}
                    imageUrl={selectedNode.imageUrl}
                    entityType={selectedNode.nodeType}
                    size="lg"
                  />
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold text-stone-900 dark:text-slate-100 truncate">
                      {selectedNode.label}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-stone-400" dir="ltr">
                      <span className="font-editorial-latin truncate">{selectedNode.labelEn}</span>
                      {selectedNode.xHandle && (
                        <span className="font-mono-tabular text-blue-700 dark:text-blue-400">
                          {selectedNode.xHandle}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-[11px] text-stone-500 dark:text-slate-400">
                  {formatEntityTypeFa(selectedNode.nodeType)} ·{' '}
                  {selectedNode.verificationStatus === 'verified' ? 'تاییدشده' : 'تاییدنشده'}
                </div>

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
                              if (exploreMode === 'focus') {
                                setFocusCenterId(otherId);
                                setPanOffset({ x: 0, y: 0 });
                              }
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
