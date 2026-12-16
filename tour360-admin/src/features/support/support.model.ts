interface TicketMessage {
  senderUserId?: string;
  senderRole?: string;
  body: string;
  sentAtUtc?: string;
}

export interface SupportTicketRow {
  id: string;
  ticketCode: string;
  category: string;
  priority: string;
  status: string;
  subject: string;
  escalatedToHeadOffice: boolean;
  createdAtUtc?: string;
  messagesJson?: TicketMessage[];
  customer?: { fullName: string; email?: string };
  branch?: { name: string } | null;
}
