import { useMemo, useState } from "react";
import { useTickets } from "./useTickets";
import { Badge } from "./components/Badge";
import type { CategoryFilter, SentimentFilter, TicketStatusFilter } from "./useTickets";
import { ingestTicketToN8n } from "./n8n";

function fmtDate(iso: string) {
	try {
		return new Intl.DateTimeFormat("es-CO", {
			dateStyle: "medium",
			timeStyle: "short",
		}).format(new Date(iso));
	} catch {
		return iso;
	}
}

function realtimeLabel(s: "connecting" | "connected" | "error") {
	if (s === "connected") return "Realtime: Conectado";
	if (s === "error") return "Realtime: Error";
	return "Realtime: Conectando…";
}

const CATEGORY_OPTIONS: CategoryFilter[] = ["ALL", "TECHNICAL", "BILLING", "SALES", "OTHER"];
const SENTIMENT_OPTIONS: SentimentFilter[] = ["ALL", "POSITIVE", "NEUTRAL", "NEGATIVE"];

const STATUS_OPTIONS: { value: TicketStatusFilter; label: string }[] = [
	{ value: "ALL", label: "Estado: Todos" },
	{ value: "PENDING", label: "Pendiente" },
	{ value: "PROCESSED", label: "Procesado" },
];

export function TicketsPage() {
	const { tickets, filtered, loading, error, realtime, filters, setFilters, refetch } = useTickets();

	// Estado por ticket para botón "Procesar"
	const [processingIds, setProcessingIds] = useState<Record<string, boolean>>({});
	const [processErrorById, setProcessErrorById] = useState<Record<string, string>>({});

	const pendingCount = useMemo(() => tickets.filter((t) => !t.processed).length, [tickets]);
	const processedCount = useMemo(() => tickets.filter((t) => t.processed).length, [tickets]);

	const hasWebhook = Boolean(import.meta.env.VITE_N8N_WEBHOOK_URL);

	async function handleProcess(id: string, description: string) {
		setProcessErrorById((m) => ({ ...m, [id]: "" }));
		setProcessingIds((m) => ({ ...m, [id]: true }));

		try {
			await ingestTicketToN8n({ ticket_id: id, description });

			window.setTimeout(() => refetch(), 1500);

		} catch (e) {
			const msg = e instanceof Error ? e.message : "Error desconocido";
			setProcessErrorById((m) => ({ ...m, [id]: msg }));
		} finally {
			setProcessingIds((m) => ({ ...m, [id]: false }));
		}
	}

	return (
		<div className="min-h-screen bg-neutral-950 text-white">
			<div className="mx-auto max-w-6xl px-4 py-6">
				<header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
					<div>
						<h1 className="text-2xl font-semibold tracking-tight">AI Support Co-Pilot</h1>
						<p className="text-sm text-white/60">
							{realtimeLabel(realtime)} · Pendientes: {pendingCount} · Procesados: {processedCount}
						</p>
					</div>

					<div className="flex gap-2">
						<a
							className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10"
							href="https://python-api-fuw3.onrender.com/"
							target="_blank"
							rel="noreferrer"
						>
							AI Service (Render)
						</a>

						<button
							className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10"
							onClick={refetch}
							type="button"
						>
							Refetch
						</button>
					</div>
				</header>

				<section className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4">
					<div className="grid grid-cols-1 gap-3 md:grid-cols-4">
						<input
							className="w-full rounded-xl border border-white/10 bg-neutral-950 px-3 py-2 text-sm outline-none"
							placeholder="Buscar en descripción…"
							value={filters.q}
							onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
						/>

						<select
							className="w-full rounded-xl border border-white/10 bg-neutral-950 px-3 py-2 text-sm"
							value={filters.status}
							onChange={(e) =>
								setFilters((f) => ({
									...f,
									status: e.target.value as TicketStatusFilter,
								}))
							}
						>
							{STATUS_OPTIONS.map((o) => (
								<option key={o.value} value={o.value}>
									{o.label}
								</option>
							))}
						</select>

						<select
							className="w-full rounded-xl border border-white/10 bg-neutral-950 px-3 py-2 text-sm"
							value={filters.category}
							onChange={(e) =>
								setFilters((f) => ({
									...f,
									category: e.target.value as CategoryFilter,
								}))
							}
						>
							{CATEGORY_OPTIONS.map((c) => (
								<option key={c} value={c}>
									{c === "ALL" ? "Categoría: Todas" : c}
								</option>
							))}
						</select>

						<select
							className="w-full rounded-xl border border-white/10 bg-neutral-950 px-3 py-2 text-sm"
							value={filters.sentiment}
							onChange={(e) =>
								setFilters((f) => ({
									...f,
									sentiment: e.target.value as SentimentFilter,
								}))
							}
						>
							{SENTIMENT_OPTIONS.map((s) => (
								<option key={s} value={s}>
									{s === "ALL" ? "Sentiment: Todos" : s}
								</option>
							))}
						</select>
					</div>
				</section>

				<section className="mt-6">
					{loading ? (
						<div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-white/70">
							Cargando tickets…
						</div>
					) : error ? (
						<div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-red-200">
							<div className="font-semibold">Error</div>
							<div className="mt-1 text-sm">{error}</div>
						</div>
					) : filtered.length === 0 ? (
						<div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-white/70">
							No hay tickets con los filtros actuales.
						</div>
					) : (
						<div className="space-y-3">
							{filtered.map((t) => (
								<article key={t.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
									<div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
										<div className="text-sm text-white/60">{fmtDate(t.created_at)}</div>

										<div className="flex flex-wrap gap-2">
											<Badge>{t.processed ? "Procesado" : "Pendiente"}</Badge>
											<Badge>Category: {t.category ?? "—"}</Badge>
											<Badge>Sentiment: {t.sentiment ?? "—"}</Badge>
										</div>
									</div>

									<p className="mt-3 whitespace-pre-wrap text-sm text-white/90">{t.description}</p>

									<div className="mt-3 flex flex-wrap items-center gap-2">
										{!t.processed && (
											<button
												type="button"
												className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs hover:bg-white/10 disabled:opacity-50"
												disabled={!hasWebhook || !!processingIds[t.id]}
												onClick={() => handleProcess(t.id, t.description)}
												title={!hasWebhook ? "Configura VITE_N8N_WEBHOOK_URL" : "Enviar a n8n"}
											>
												{!hasWebhook
													? "Webhook no configurado"
													: processingIds[t.id]
														? "Procesando…"
														: "Procesar"}
											</button>
										)}

										{processErrorById[t.id] ? (
											<span className="text-xs text-red-300">{processErrorById[t.id]}</span>
										) : null}

										{!t.processed && !processErrorById[t.id] && processingIds[t.id] ? (
											<span className="text-xs text-white/50">Esperando actualización por Realtime…</span>
										) : null}
									</div>

									<div className="mt-3 text-xs text-white/40">ID: {t.id}</div>
								</article>
							))}
						</div>
					)}
				</section>
			</div>
		</div>
	);
}
