import React from 'react';

export default function VirtualTourLayout({ children }: { children: React.ReactNode }) {
  return <div className="relative h-screen w-screen overflow-hidden bg-black text-white">{children}</div>;
}
