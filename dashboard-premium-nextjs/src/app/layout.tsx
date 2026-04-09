import type { Metadata } from 'next';
import { SocketProvider } from './SocketProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Dashboard Premium - Criador de Ebooks',
  description: 'Orquestração de squads para automação inteligente de ebooks',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className="dark">
        <SocketProvider>
          {children}
        </SocketProvider>
      </body>
    </html>
  );
}
