'use client';

import { ReactNode } from 'react';
import { useSocket } from '@/hooks/useSocket';

export function SocketProvider({ children }: { children: ReactNode }) {
  useSocket();
  return <>{children}</>;
}
