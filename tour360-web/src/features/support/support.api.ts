import { apiClient } from '@/lib/api';
import { NewTicketForm, TicketItem } from './support.model';

export async function fetchSupportTickets(): Promise<TicketItem[]> {
  return (await apiClient.get<TicketItem[]>('/api/v1/support/tickets')).data;
}

export async function createSupportTicket(form: NewTicketForm): Promise<TicketItem> {
  return (
    await apiClient.post<TicketItem>('/api/v1/support/tickets', {
      category: form.category,
      referenceId: form.referenceId.trim() || undefined,
      subject: form.subject.trim(),
      message: form.message.trim(),
    })
  ).data;
}
