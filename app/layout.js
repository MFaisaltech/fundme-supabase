import './globals.css';

export const metadata = {
  title: 'FundMe — Transparent Money. Accountable Impact.',
  description: 'Every rupee, visible. Live public donation ledger powered by Supabase.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <header className="topbar">
          <a href="/" className="logo">
            <span className="logo-dot" /> FundMe
          </a>
          <span className="tagline">Transparent Money. Accountable Impact.</span>
          <a href="/create" className="btn btn-small">Start a campaign</a>
        </header>
        <main>{children}</main>
        <footer className="footer">
          Built live at Supabase Builder Day Peshawar · Auth · Postgres + RLS · Storage · Realtime
        </footer>
      </body>
    </html>
  );
}
