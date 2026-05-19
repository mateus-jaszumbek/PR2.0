import { Metadata } from 'next';
import { Roboto } from 'next/font/google';

import '@/app/globals.css';
import ClientComponent from './ClientComponent';

export const metadata: Metadata = {
  title: 'Portal de Repasse',
  description:
    'Portal de Repasse é um sistema para gestão do processo de crédito imobiliário, voltado à tratativa de contratos com clientes, online e altamente parametrizável.',
};

const roboto = Roboto({
  weight: ['100', '300', '400', '500', '700', '900'],
  variable: '--font-roboto',
  subsets: ['latin'],
  display: 'swap',
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className={roboto.variable} suppressHydrationWarning>
        <ClientComponent>{children}</ClientComponent>
      </body>
    </html>
  );
}
