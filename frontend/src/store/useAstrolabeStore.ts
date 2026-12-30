import { create } from "zustand";
import { GUIDED_TOUR_STEPS } from "../data/guidedTour";
import { fetchTopology } from "../services/topologyClient";
import type {
	ServiceStatus,
	TopologySnapshot,
	ViewMode,
} from "../types/topology";
import { type BlastImpact, computeBlastRadius } from "../utils/blastRadius";

export type DrawerTab = "docs" | "aiops";
export type GovernanceTab = "secops" | "finops";

function deriveBlastImpacts(
	topology: TopologySnapshot | null,
	failedNodeId: string | null,
): Map<string, BlastImpact> {
	if (!topology) return new Map();
	return computeBlastRadius(topology.nodes, topology.edges, failedNodeId);
}

interface AstrolabeState {
	topology: TopologySnapshot | null;
	dataSource: "live-api" | "static-snapshot" | null;
	loading: boolean;
	refreshing: boolean;
	error: string | null;

	viewMode: ViewMode;
	hoveredNodeId: string | null;
	selectedNodeId: string | null;

	// Drawer Markdown + AIOps
	docDrawerOpen: boolean;
	drawerTab: DrawerTab;

	// Drawer de Perfil & Curriculo (Portfolio) e Drawer Governanca (DevSecOps + FinOps)
	profileDrawerOpen: boolean;
	securityDrawerOpen: boolean;
	governanceTab: GovernanceTab;

	// Filtros combinados
	statusFilters: ServiceStatus[];
	namespaceFilter: string | null;
	cloudFilter: string | null;
	tagFilter: string | null;

	// Busca rapida (Ctrl+K), camera fly-to e tour guiado
	searchOpen: boolean;
	cameraFocusPoint: [number, number, number] | null;
	cameraMoveTick: number;
	tourStepIndex: number | null;

	// Simulador de Blast Radius (Caos Controlado)
	simulatedFailureNodeId: string | null;
	blastImpacts: Map<string, BlastImpact>;

	loadTopology: () => Promise<void>;
	refreshTopology: () => Promise<void>;
	hydrateFromUrl: () => void;
	setViewMode: (mode: ViewMode) => void;
	toggleViewMode: () => void;
	setHoveredNodeId: (id: string | null) => void;
	setSelectedNodeId: (id: string | null) => void;
	openDocDrawer: (nodeId?: string, tab?: DrawerTab) => void;
	closeDocDrawer: () => void;
	setDrawerTab: (tab: DrawerTab) => void;
	openProfileDrawer: () => void;
	closeProfileDrawer: () => void;
	toggleProfileDrawer: () => void;
	openSecurityDrawer: (tab?: GovernanceTab) => void;
	closeSecurityDrawer: () => void;
	toggleSecurityDrawer: (tab?: GovernanceTab) => void;
	setGovernanceTab: (tab: GovernanceTab) => void;
	toggleStatusFilter: (status: ServiceStatus) => void;
	setNamespaceFilter: (namespace: string | null) => void;
	setCloudFilter: (cloud: string | null) => void;
	setTagFilter: (tag: string | null) => void;
	clearFilters: () => void;
	setSearchOpen: (open: boolean) => void;
	focusNode: (nodeId: string, openDrawer?: boolean) => void;
	startTour: () => void;
	goToTourStep: (index: number) => void;
	nextTourStep: () => void;
	prevTourStep: () => void;
	stopTour: () => void;
	setSimulatedFailureNodeId: (nodeId: string | null) => void;
	resetCamera: () => void;
}

export const useAstrolabeStore = create<AstrolabeState>((set, get) => ({
	topology: null,
	dataSource: null,
	loading: true,
	refreshing: false,
	error: null,

	viewMode: "3d",
	hoveredNodeId: null,
	selectedNodeId: null,

	docDrawerOpen: false,
	drawerTab: "docs",
	profileDrawerOpen: false,
	securityDrawerOpen: false,
	governanceTab: "secops",

	statusFilters: [],
	namespaceFilter: null,
	cloudFilter: null,
	tagFilter: null,

	searchOpen: false,
	cameraFocusPoint: null,
	cameraMoveTick: 0,
	tourStepIndex: null,

	simulatedFailureNodeId: null,
	blastImpacts: new Map(),

	loadTopology: async () => {
		set({ loading: true, error: null });
		try {
			const { snapshot, source } = await fetchTopology();
			set((s) => ({
				topology: snapshot,
				dataSource: source,
				blastImpacts: deriveBlastImpacts(snapshot, s.simulatedFailureNodeId),
				loading: false,
			}));
			get().hydrateFromUrl();
		} catch (err) {
			const message =
				err instanceof Error
					? err.message
					: "Erro inesperado ao carregar topologia";
			set({ error: message, loading: false });
		}
	},

	refreshTopology: async () => {
		const { refreshing, loading, dataSource } = get();
		if (refreshing || loading || dataSource !== "live-api") return;

		set({ refreshing: true });
		try {
			const { snapshot, source } = await fetchTopology({ liveOnly: true });
			set((s) => ({
				topology: snapshot,
				dataSource: source,
				blastImpacts: deriveBlastImpacts(snapshot, s.simulatedFailureNodeId),
				refreshing: false,
			}));
		} catch {
			// Preserva o ultimo snapshot valido na cena em falhas transitorias de rede
			set({ refreshing: false });
		}
	},

	hydrateFromUrl: () => {
		const params = new URLSearchParams(window.location.search);
		const viewParam = params.get("view");
		const nodeParam = params.get("node");
		const docParam = params.get("doc");
		const topology = get().topology;

		const updates: Partial<AstrolabeState> = {};
		if (viewParam === "2d" || viewParam === "3d") {
			updates.viewMode = viewParam;
		}

		if (nodeParam && topology) {
			const matched = topology.nodes.find((n) => n.id === nodeParam);
			if (matched) {
				updates.selectedNodeId = matched.id;
				updates.cameraFocusPoint = matched.position;
				updates.cameraMoveTick = get().cameraMoveTick + 1;
				if (docParam === "open" || docParam === "aiops") {
					updates.docDrawerOpen = true;
					updates.drawerTab = docParam === "aiops" ? "aiops" : "docs";
				}
			}
		}

		if (Object.keys(updates).length > 0) {
			set(updates);
		}
	},

	setViewMode: (viewMode) =>
		set((s) => ({ viewMode, cameraMoveTick: s.cameraMoveTick + 1 })),
	toggleViewMode: () =>
		set((s) => ({
			viewMode: s.viewMode === "3d" ? "2d" : "3d",
			cameraMoveTick: s.cameraMoveTick + 1,
		})),

	setHoveredNodeId: (hoveredNodeId) => set({ hoveredNodeId }),
	setSelectedNodeId: (selectedNodeId) =>
		set((s) => ({
			selectedNodeId,
			docDrawerOpen: selectedNodeId === null ? false : s.docDrawerOpen,
		})),

	openDocDrawer: (nodeId, tab = "docs") =>
		set((s) => ({
			selectedNodeId: nodeId ?? s.selectedNodeId,
			docDrawerOpen: true,
			profileDrawerOpen: false,
			securityDrawerOpen: false,
			drawerTab: tab,
			hoveredNodeId: null,
		})),

	closeDocDrawer: () => set({ docDrawerOpen: false }),
	setDrawerTab: (drawerTab) => set({ drawerTab }),

	openProfileDrawer: () =>
		set({
			profileDrawerOpen: true,
			docDrawerOpen: false,
			securityDrawerOpen: false,
			searchOpen: false,
			hoveredNodeId: null,
		}),

	closeProfileDrawer: () => set({ profileDrawerOpen: false }),

	toggleProfileDrawer: () =>
		set((s) =>
			s.profileDrawerOpen
				? { profileDrawerOpen: false }
				: {
						profileDrawerOpen: true,
						docDrawerOpen: false,
						securityDrawerOpen: false,
						searchOpen: false,
						hoveredNodeId: null,
					},
		),

	openSecurityDrawer: (tab = "secops") =>
		set({
			securityDrawerOpen: true,
			governanceTab: tab,
			docDrawerOpen: false,
			profileDrawerOpen: false,
			searchOpen: false,
			hoveredNodeId: null,
		}),

	closeSecurityDrawer: () => set({ securityDrawerOpen: false }),

	toggleSecurityDrawer: (tab) =>
		set((s) => {
			const targetTab = tab ?? s.governanceTab;
			if (s.securityDrawerOpen && s.governanceTab === targetTab) {
				return { securityDrawerOpen: false };
			}
			return {
				securityDrawerOpen: true,
				governanceTab: targetTab,
				docDrawerOpen: false,
				profileDrawerOpen: false,
				searchOpen: false,
				hoveredNodeId: null,
			};
		}),

	setGovernanceTab: (governanceTab) => set({ governanceTab }),

	toggleStatusFilter: (status) =>
		set((s) => ({
			statusFilters: s.statusFilters.includes(status)
				? s.statusFilters.filter((item) => item !== status)
				: [...s.statusFilters, status],
		})),

	setNamespaceFilter: (namespaceFilter) => set({ namespaceFilter }),
	setCloudFilter: (cloudFilter) => set({ cloudFilter }),
	setTagFilter: (tagFilter) => set({ tagFilter }),
	clearFilters: () =>
		set({
			statusFilters: [],
			namespaceFilter: null,
			cloudFilter: null,
			tagFilter: null,
		}),

	setSearchOpen: (searchOpen) =>
		set((s) => ({
			searchOpen,
			profileDrawerOpen: searchOpen ? false : s.profileDrawerOpen,
			securityDrawerOpen: searchOpen ? false : s.securityDrawerOpen,
		})),

	focusNode: (nodeId, openDrawer = false) => {
		const node = get().topology?.nodes.find((n) => n.id === nodeId);
		if (!node) return;

		set((s) => ({
			selectedNodeId: node.id,
			hoveredNodeId: null,
			searchOpen: false,
			docDrawerOpen: openDrawer ? true : s.docDrawerOpen,
			profileDrawerOpen: openDrawer ? false : s.profileDrawerOpen,
			securityDrawerOpen: openDrawer ? false : s.securityDrawerOpen,
			cameraFocusPoint: node.position,
			cameraMoveTick: s.cameraMoveTick + 1,
		}));
	},

	startTour: () => {
		get().goToTourStep(0);
	},

	goToTourStep: (index) => {
		const step = GUIDED_TOUR_STEPS[index];
		if (!step) {
			set({ tourStepIndex: null });
			return;
		}
		const node = get().topology?.nodes.find((n) => n.id === step.nodeId);
		set((s) => ({
			tourStepIndex: index,
			selectedNodeId: node?.id ?? step.nodeId,
			hoveredNodeId: null,
			docDrawerOpen: false,
			profileDrawerOpen: false,
			securityDrawerOpen: false,
			searchOpen: false,
			statusFilters: [],
			namespaceFilter: null,
			cloudFilter: null,
			tagFilter: null,
			cameraFocusPoint: node ? node.position : s.cameraFocusPoint,
			cameraMoveTick: s.cameraMoveTick + 1,
		}));
	},

	nextTourStep: () => {
		const current = get().tourStepIndex;
		if (current === null) return;
		if (current + 1 < GUIDED_TOUR_STEPS.length) {
			get().goToTourStep(current + 1);
		} else {
			set({ tourStepIndex: null });
		}
	},

	prevTourStep: () => {
		const current = get().tourStepIndex;
		if (current === null || current <= 0) return;
		get().goToTourStep(current - 1);
	},

	stopTour: () => set({ tourStepIndex: null }),

	setSimulatedFailureNodeId: (simulatedFailureNodeId) =>
		set((s) => ({
			simulatedFailureNodeId,
			blastImpacts: deriveBlastImpacts(s.topology, simulatedFailureNodeId),
		})),

	resetCamera: () =>
		set((s) => ({
			selectedNodeId: null,
			docDrawerOpen: false,
			tourStepIndex: null,
			cameraFocusPoint: null,
			cameraMoveTick: s.cameraMoveTick + 1,
		})),
}));
