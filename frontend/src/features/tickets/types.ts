export type TicketCategory = "TECHNICAL" | "BILLING" | "SALES" | "OTHER" | null;
export type TicketSentiment = "POSITIVE" | "NEUTRAL" | "NEGATIVE" | null;

export type Ticket = {
  id: string;
  created_at: string;
  description: string;
  category: TicketCategory;
  sentiment: TicketSentiment;
  processed: boolean;
};
