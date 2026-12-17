import { create } from "zustand";
import { fetchTopology } from "../services/topologyClient";
import type { TopologySnapshot, ViewMode } from "../types/topology";

interface AstrolabeState {
	topology: TopologySnapshot | null;
	dataSource: "live-api" | "static-snapshot" | null;
	loading: boolean;
	error: string | null;
	viewMode: ViewMode;
	hoveredNodeId: string | null;
	selectedNodeId: string | null;
	cameraResetTick: number;
	loadTopology: () => Promise<void>;
	setViewMode: (mode: ViewMode) => void;
	toggleViewMode: () => void;
	setHoveredNodeId: (id: string | null) => void;
	setSelectedNodeId: (id: string | null) => void;
	resetCamera: () => void;
}

export const useAstrolabeStore = create<AstrolabeState>((set) => ({
	topology: null,
	dataSource: null,
	loading: true,
	error: null,
	viewMode: "3d",
	hoveredNodeId: null,
	selectedNodeId: null,
	cameraResetTick: 0,

	loadTopology: async () => {
		set({ loading: true, error: null });
		try {
			const { snapshot, source } = await fetchTopology();
			set({ topology: snapshot, dataSource: source, loading: false });
		} catch (err) {
			const message =
				err instanceof Error
					? err.message
					: "Erro inesperado ao carregar topologia";
			set({ error: message, loading: false });
		}
	},

	setViewMode: (viewMode) => set({ viewMode }),
	toggleViewMode: () =>
		set((state) => ({ viewMode: state.viewMode === "3d" ? "2d" : "3d" })),
	setHoveredNodeId: (hoveredNodeId) => set({ hoveredNodeId }),
	setSelectedNodeId: (selectedNodeId) => set({ selectedNodeId }),
	resetCamera: () =>
		set((state) => ({
			selectedNodeId: null,
			cameraResetTick: state.cameraResetTick + 1,
		})),
}));
