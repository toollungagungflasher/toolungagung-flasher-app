export const metadata = {
  title: 'TOOLUNGAGUNG FLASHER - Sistem Administrasi & POS',
  description: 'Sistem manajemen servis HP, VIP Member, dan keuangan toko',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <head>
        <script src="https://cdn.tailwindcss.com"></script>
      </head>
      <body className="bg-slate-100 text-slate-800 font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
