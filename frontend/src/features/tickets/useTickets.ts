import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../../lib/supabaseClient";
import type { Ticket } from "./types";

type RealtimeStatus = "connecting" | "connected" | "error";

export type TicketStatusFilter = "ALL" | "PENDING" | "PROCESSED";
export type CategoryFilter = "ALL" | "TECHNICAL" | "BILLING" | "SALES" | "OTHER";
export type SentimentFilter = "ALL" | "POSITIVE" | "NEUTRAL" | "NEGATIVE";

export type Filters = {
	q: string;
	status: TicketStatusFilter;
	category: CategoryFilter;
	sentiment: SentimentFilter;
};

const DEFAULT_FILTERS: Filters = {
	q: "",
	status: "ALL",
	category: "ALL",
	sentiment: "ALL",
};

function sortByCreatedDesc(a: Ticket, b: Ticket) {
	// ISO compare funciona bien para fechas
	return b.created_at.localeCompare(a.created_at);
}

export function useTickets() {
	const [tickets, setTickets] = useState<Ticket[]>([]);
	const [loading, setLoading] = useState(true);
	const [realtime, setRealtime] = useState<RealtimeStatus>("connecting");
	const [error, setError] = useState<string | null>(null);
	const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);

	const fetchedOnce = useRef(false);

	async function fetchTickets() {
		setError(null);
		setLoading(true);

		const { data, error } = await supabase
			.from("tickets")
			.select("id, created_at, description, category, sentiment, processed")
			.order("created_at", { ascending: false })
			.limit(100);

		if (error) {
			setError(error.message);
			setTickets([]);
			setLoading(false);
			return;
		}

		setTickets((data ?? []) as Ticket[]);
		setLoading(false);
		fetchedOnce.current = true;
	}

	// Inicial
	useEffect(() => {
		fetchTickets();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	// Realtime: INSERT/UPDATE
	useEffect(() => {
		const channel = supabase
			.channel("tickets-realtime")
			.on(
				"postgres_changes",
				{ event: "INSERT", schema: "public", table: "tickets" },
				(payload) => {
					const newTicket = payload.new as Ticket;
					setTickets((prev) => {
						// evita duplicados si por algún motivo ya está
						const exists = prev.some((t) => t.id === newTicket.id);
						if (exists) return prev;
						const next = [newTicket, ...prev];
						next.sort(sortByCreatedDesc);
						return next;
					});
				}
			)
			.on(
				"postgres_changes",
				{ event: "UPDATE", schema: "public", table: "tickets" },
				(payload) => {
					const updated = payload.new as Ticket;
					setTickets((prev) => {
						const idx = prev.findIndex((t) => t.id === updated.id);
						if (idx === -1) {
							// Si el ticket actualizado no está en la “ventana” actual, lo agregamos arriba.
							// Alternativa: refetch liviano. Pero esto asegura que lo veas en demo.
							const next = [updated, ...prev];
							next.sort(sortByCreatedDesc);
							return next;
						}
						const next = prev.slice();
						next[idx] = updated;
						next.sort(sortByCreatedDesc);
						return next;
					});
				}
			)
			.subscribe((status) => {
				// status puede ser: SUBSCRIBED, TIMED_OUT, CHANNEL_ERROR, CLOSED
				if (status === "SUBSCRIBED") setRealtime("connected");
				else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") setRealtime("error");
				else setRealtime("connecting");
			});

		return () => {
			supabase.removeChannel(channel);
		};
	}, []);

	const filtered = useMemo(() => {
		const q = filters.q.trim().toLowerCase();

		return tickets.filter((t) => {
			const matchQ = q ? t.description.toLowerCase().includes(q) : true;

			const matchStatus =
				filters.status === "ALL"
					? true
					: filters.status === "PENDING"
						? t.processed === false
						: t.processed === true;

			const matchCategory = filters.category === "ALL" ? true : t.category === filters.category;
			const matchSentiment = filters.sentiment === "ALL" ? true : t.sentiment === filters.sentiment;

			return matchQ && matchStatus && matchCategory && matchSentiment;
		});
	}, [tickets, filters]);

	return {
		tickets,
		filtered,
		loading,
		error,
		realtime,
		filters,
		setFilters,
		refetch: fetchTickets,
	};
}
