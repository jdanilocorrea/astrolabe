import { AlertTriangle, RotateCcw } from "lucide-react";
import { Component, type ErrorInfo, type ReactNode } from "react";

interface SceneErrorBoundaryProps {
	children: ReactNode;
}

interface SceneErrorBoundaryState {
	hasError: boolean;
	errorMessage: string | null;
	resetKey: number;
}

export class SceneErrorBoundary extends Component<
	SceneErrorBoundaryProps,
	SceneErrorBoundaryState
> {
	override state: SceneErrorBoundaryState = {
		hasError: false,
		errorMessage: null,
		resetKey: 0,
	};

	static getDerivedStateFromError(
		error: Error,
	): Partial<SceneErrorBoundaryState> {
		return {
			hasError: true,
			errorMessage: error.message || "Falha inesperada ao renderizar WebGL.",
		};
	}

	override componentDidCatch(_error: Error, _info: ErrorInfo): void {
		// Mantem o HUD e o painel de documentacao operacionais mesmo se WebGL falhar
	}

	private handleRetry = () => {
		this.setState((prev) => ({
			hasError: false,
			errorMessage: null,
			resetKey: prev.resetKey + 1,
		}));
	};

	override render() {
		if (this.state.hasError) {
			return (
				<div className="flex h-full w-full items-center justify-center bg-[#050914] p-6">
					<div className="cyber-panel max-w-md rounded-xl border-rose-500/60 p-5 text-xs text-cyan-50">
						<div className="flex items-center gap-2 text-rose-300">
							<AlertTriangle className="h-4 w-4 shrink-0" />
							<h2 className="font-bold tracking-wider uppercase">
								Falha na renderização WebGL
							</h2>
						</div>
						<p className="mt-2 leading-relaxed text-slate-300">
							A cena 3D encontrou um erro de contexto gráfico. Você ainda pode
							usar a busca (<kbd className="text-cyan-200">Ctrl+K</kbd>) e ler a
							documentação dos serviços normalmente.
						</p>
						{this.state.errorMessage && (
							<p className="mt-2 rounded border border-rose-500/35 bg-rose-950/40 px-2.5 py-1.5 font-mono text-[11px] text-rose-200">
								{this.state.errorMessage}
							</p>
						)}
						<button
							type="button"
							onClick={this.handleRetry}
							className="mt-4 flex items-center gap-2 rounded-lg border border-cyan-400/65 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
						>
							<RotateCcw className="h-3.5 w-3.5" />
							<span>Recarregar cena 3D</span>
						</button>
					</div>
				</div>
			);
		}

		return (
			<div key={this.state.resetKey} className="h-full w-full">
				{this.props.children}
			</div>
		);
	}
}
