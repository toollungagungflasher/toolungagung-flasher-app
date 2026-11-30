export const metadata = {
  title: 'TOOLUNGAGUNG FLASHER - Sistem Administrasi & POS',
  description: 'Sistem manajemen servis HP, VIP Member, dan keuangan toko',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <head>
        <script src="https://cdn.tailwindcss.com"></script>
        <style>{`
          @media print {
            body * {
              visibility: hidden;
            }
            #area-cetak-nota, #area-cetak-nota * {
              visibility: visible;
            }
            #area-cetak-nota {
              position: fixed;
              left: 0;
              top: 0;
              width: 100%;
              max-width: 100%;
              margin: 0;
              padding: 16px;
              box-shadow: none !important;
              border: none !important;
              background: #ffffff !important;
            }
            .no-print {
              display: none !important;
            }
          }
        `}</style>
      </head>
      <body className="bg-slate-100 text-slate-800 font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
