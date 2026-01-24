export type N8nIngestResponse = {
	ok?: boolean;
	processed?: boolean;
	category?: string | null;
	sentiment?: string | null;
	error_code?: string;
	error_message?: string;
};

export async function ingestTicketToN8n(input: { ticket_id: string; description: string }) {
	const url = import.meta.env.VITE_N8N_WEBHOOK_URL as string | undefined;
	if (!url) throw new Error("Falta VITE_N8N_WEBHOOK_URL en .env.local");

	const signal = AbortSignal.timeout(90_000); // 90s
	const res = await fetch(url, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(input),
		signal,
	});


	const raw = await res.text().catch(() => "");

	if (!res.ok) {
		throw new Error(`n8n HTTP ${res.status}: ${raw || res.statusText}`);
	}

	if (!raw.trim()) {
		return { ok: true } as N8nIngestResponse;
	}

	try {
		return JSON.parse(raw) as N8nIngestResponse;
	} catch {
		return { ok: true, error_message: `Respuesta no-JSON: ${raw.slice(0, 200)}` };
	}
}
