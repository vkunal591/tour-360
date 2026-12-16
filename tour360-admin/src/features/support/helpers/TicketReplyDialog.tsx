'use client';

import React from 'react';
import { ControlledTextarea } from '@/components/forms/ControlledFields';
import { FormDialog } from '@/components/ui/FormDialog';
import type { SupportTicketRow } from '../support.model';

interface TicketReplyDialogProps {
  ticket: SupportTicketRow | null;
  replyText: string;
  isPending: boolean;
  onClose: () => void;
  onChangeReply: (text: string) => void;
  onSubmit: () => void;
}

export function TicketReplyDialog({
  ticket, replyText, isPending, onClose, onChangeReply, onSubmit,
}: TicketReplyDialogProps) {
  return (
    <FormDialog
      open={Boolean(ticket)}
      onClose={onClose}
      variant="drawer"
      icon="headphones"
      title={`Ticket Thread · ${ticket?.ticketCode ?? ''}`}
      subtitle={ticket?.subject}
      size="md"
      submitLabel="Send Reply"
      pendingLabel="Sending..."
      isPending={isPending}
      submitDisabled={!replyText.trim()}
      onSubmit={onSubmit}
    >
      <div className="max-h-72 space-y-2.5 overflow-y-auto rounded-2xl border border-border bg-subtle p-3.5">
        {(ticket?.messagesJson ?? []).length === 0 ? (
          <p className="py-4 text-center text-xs text-text-muted">No messages logged yet.</p>
        ) : (
          (ticket?.messagesJson ?? []).map((m, idx) => (
            <div key={idx} className="rounded-xl border border-border bg-surface p-3 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-primary">
                {m.senderRole ?? 'user'} · {m.sentAtUtc ? new Date(m.sentAtUtc).toLocaleString() : ''}
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-text-primary">{m.body}</p>
            </div>
          ))
        )}
      </div>

      <ControlledTextarea
        label="Agent Response"
        rows={4}
        value={replyText}
        placeholder="Write diagnostic reply for customer..."
        onValueChange={onChangeReply}
      />
    </FormDialog>
  );
}
