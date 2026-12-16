import type { Metadata } from 'next';
import './globals.css';
import { AppProviders } from '@/providers/AppProviders';

export const metadata: Metadata = {
  title: 'Tour360 Admin & Operations Portal',
  description:
    'Head Office Administration, Dynamic RBAC, Branch Submission Approvals, and Branch/Franchise Operations.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-canvas font-sans text-text-primary antialiased selection:bg-primary/15">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
