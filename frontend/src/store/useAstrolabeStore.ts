import { create } from "zustand";
import { fetchTopology } from "../services/topologyClient";
import type {
	ServiceStatus,
	TopologySnapshot,
	ViewMode,
} from "../types/topology";

export type DrawerTab = "docs" | "aiops";

interface AstrolabeState {
	topology: TopologySnapshot | null;
	dataSource: "live-api" | "static-snapshot" | null;
	loading: boolean;
	error: string | null;

	viewMode: ViewMode;
	hoveredNodeId: string | null;
	selectedNodeId: string | null;

	// Drawer Markdown + AIOps
	docDrawerOpen: boolean;
	drawerTab: DrawerTab;

	// Filtros combinados
	statusFilters: ServiceStatus[];
	namespaceFilter: string | null;
	cloudFilter: string | null;

	// Busca rapida (Ctrl+K) e camera fly-to
	searchOpen: boolean;
	cameraFocusPoint: [number, number, number] | null;
	cameraMoveTick: number;

	// Simulador de Blast Radius (Caos Controlado)
	simulatedFailureNodeId: string | null;

	loadTopology: () => Promise<void>;
	hydrateFromUrl: () => void;
	setViewMode: (mode: ViewMode) => void;
	toggleViewMode: () => void;
	setHoveredNodeId: (id: string | null) => void;
	setSelectedNodeId: (id: string | null) => void;
	openDocDrawer: (nodeId?: string, tab?: DrawerTab) => void;
	closeDocDrawer: () => void;
	setDrawerTab: (tab: DrawerTab) => void;
	toggleStatusFilter: (status: ServiceStatus) => void;
	setNamespaceFilter: (namespace: string | null) => void;
	setCloudFilter: (cloud: string | null) => void;
	clearFilters: () => void;
	setSearchOpen: (open: boolean) => void;
	focusNode: (nodeId: string, openDrawer?: boolean) => void;
	setSimulatedFailureNodeId: (nodeId: string | null) => void;
	resetCamera: () => void;
}

export const useAstrolabeStore = create<AstrolabeState>((set, get) => ({
	topology: null,
	dataSource: null,
	loading: true,
	error: null,

	viewMode: "3d",
	hoveredNodeId: null,
	selectedNodeId: null,

	docDrawerOpen: false,
	drawerTab: "docs",

	statusFilters: [],
	namespaceFilter: null,
	cloudFilter: null,

	searchOpen: false,
	cameraFocusPoint: null,
	cameraMoveTick: 0,

	simulatedFailureNodeId: null,

	loadTopology: async () => {
		set({ loading: true, error: null });
		try {
			const { snapshot, source } = await fetchTopology();
			set({ topology: snapshot, dataSource: source, loading: false });
			get().hydrateFromUrl();
		} catch (err) {
			const message =
				err instanceof Error
					? err.message
					: "Erro inesperado ao carregar topologia";
			set({ error: message, loading: false });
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
			drawerTab: tab,
			hoveredNodeId: null,
		})),

	closeDocDrawer: () => set({ docDrawerOpen: false }),
	setDrawerTab: (drawerTab) => set({ drawerTab }),

	toggleStatusFilter: (status) =>
		set((s) => ({
			statusFilters: s.statusFilters.includes(status)
				? s.statusFilters.filter((item) => item !== status)
				: [...s.statusFilters, status],
		})),

	setNamespaceFilter: (namespaceFilter) => set({ namespaceFilter }),
	setCloudFilter: (cloudFilter) => set({ cloudFilter }),
	clearFilters: () =>
		set({ statusFilters: [], namespaceFilter: null, cloudFilter: null }),

	setSearchOpen: (searchOpen) => set({ searchOpen }),

	focusNode: (nodeId, openDrawer = false) => {
		const node = get().topology?.nodes.find((n) => n.id === nodeId);
		if (!node) return;

		set((s) => ({
			selectedNodeId: node.id,
			hoveredNodeId: null,
			searchOpen: false,
			docDrawerOpen: openDrawer ? true : s.docDrawerOpen,
			cameraFocusPoint: node.position,
			cameraMoveTick: s.cameraMoveTick + 1,
		}));
	},

	setSimulatedFailureNodeId: (simulatedFailureNodeId) =>
		set({ simulatedFailureNodeId }),

	resetCamera: () =>
		set((s) => ({
			selectedNodeId: null,
			docDrawerOpen: false,
			cameraFocusPoint: null,
			cameraMoveTick: s.cameraMoveTick + 1,
		})),
}));
