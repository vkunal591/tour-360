import type { DynamicFieldConfig } from '@/components/forms/DynamicFormDialog';
import type { DetailField } from '@/components/ui/DetailGrid';

export interface TicketMessage {
  sender: string;
  text: string;
  at?: string;
}

export interface TicketItem {
  id: string;
  ticketCode: string;
  category: string;
  referenceId?: string | null;
  subject: string;
  priority?: string;
  status: string;
  createdAtUtc?: string;
  messagesJson?: TicketMessage[];
}

export interface NewTicketForm {
  category: string;
  referenceId: string;
  subject: string;
  message: string;
}

export const DEMO_TICKETS: TicketItem[] = [
  {
    id: 'tkt-c-1',
    ticketCode: 'TKT-9001',
    category: 'live_stream',
    referenceId: 'T360-BK-1001',
    subject: 'Audio headset mic check before Taj Mahal WebXR session',
    priority: 'high',
    status: 'open',
  },
];

export const NEW_TICKET_FIELDS: DynamicFieldConfig<NewTicketForm>[] = [
  {
    key: 'category',
    label: 'Category',
    type: 'select',
    required: true,
    options: [
      { value: 'booking', label: 'Virtual Tour Booking' },
      { value: 'order', label: 'Handicraft Order / Shipping' },
      { value: 'live_stream', label: 'WebXR / Audio Technical Issue' },
      { value: 'billing_refund', label: 'Payment / Refund' },
    ],
  },
  {
    key: 'referenceId',
    label: 'Reference Code (Optional)',
    type: 'text',
    placeholder: 'e.g. T360-BK-1001',
    className: 'font-mono',
  },
  {
    key: 'subject',
    label: 'Subject',
    type: 'text',
    required: true,
    colSpan: 2,
    placeholder: 'Brief summary of your request...',
  },
  {
    key: 'message',
    label: 'Message',
    type: 'textarea',
    required: true,
    colSpan: 2,
    rows: 4,
    placeholder: 'Describe how our central support or branch team can help...',
  },
];

export function ticketMatchesTab(ticket: TicketItem, tab: string): boolean {
  if (tab === 'open') return ['open', 'in_progress'].includes(ticket.status);
  if (tab === 'escalated') return ticket.status === 'escalated';
  if (tab === 'resolved') return ['resolved', 'closed'].includes(ticket.status);
  return true;
}

export function buildTicketDetailFields(ticket: TicketItem): DetailField[] {
  return [
    { label: 'Ticket Code', value: ticket.ticketCode, mono: true },
    { label: 'Category', value: ticket.category.replace(/_/g, ' ') },
    { label: 'Reference', value: ticket.referenceId ?? '—', mono: true },
    { label: 'Priority', value: ticket.priority ?? 'medium' },
    { label: 'Status', value: ticket.status.replace(/_/g, ' ') },
    { label: 'Subject', value: ticket.subject, fullWidth: true },
  ];
}
