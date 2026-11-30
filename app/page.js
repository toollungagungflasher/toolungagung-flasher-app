'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const formatRupiah = (angka) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(angka || 0));

const formatTanggal = (isoString) => {
  if (!isoString) return new Date().toLocaleString('id-ID');
  return new Date(isoString).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatWA = (no) => {
  let bersih = String(no || '').replace(/[^0-9]/g, '');
  if (bersih.startsWith('0')) bersih = '62' + bersih.slice(1);
  return bersih;
};

export default function HomePage() {
  const [user, setUser] = useState(null);
  const [profil, setProfil] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [menuAktif, setMenuAktif] = useState('servis');
  const [pesanSukses, setPesanSukses] = useState('');
  const [notaDipilih, setNotaDipilih] = useState(null);

  // State Modal Konfirmasi Diagnosa WA
  const [waModalItem, setWaModalItem] = useState(null);
  const [tindakanWa, setTindakanWa] = useState('');
  const [estimasiWa, setEstimasiWa] = useState(
    'Hari ini pukul 18.00 / ± 2 jam setelah konfirmasi'
  );
  const [biayaNormalWa, setBiayaNormalWa] = useState('');
  const [hargaVipWa, setHargaVipWa] = useState('');
  const [dpMinimalWa, setDpMinimalWa] = useState('');
  const [rekBriWa, setRekBriWa] = useState('');
  const [namaPenerimaWa, setNamaPenerimaWa] = useState('');

  const [daftarServis, setDaftarServis] = useState([]);
  const [daftarMember, setDaftarMember] = useState([]);
  const [daftarKeuangan, setDaftarKeuangan] = useState([]);

  // Form Servis HP
  const [noNota, setNoNota] = useState('');
  const [namaPelanggan, setNamaPelanggan] = useState('');
  const [noWaServis, setNoWaServis] = useState('');
  const [memberTerpilih, setMemberTerpilih] = useState('');
  const [tipeHp, setTipeHp] = useState('');
  const [keluhan, setKeluhan] = useState('');
  const [biayaServis, setBiayaServis] = useState('');

  // Form VIP Member
  const [kodeMember, setKodeMember] = useState('');
  const [namaMember, setNamaMember] = useState('');
  const [noWaMember, setNoWaMember] = useState('');

  // Form Keuangan (POS)
  const [jenisKeuangan, setJenisKeuangan] = useState('Pemasukan');
  const [kategoriKeuangan, setKategoriKeuangan] = useState('Penjualan Aksesoris / POS');
  const [keteranganKeuangan, setKeteranganKeuangan] = useState('');
  const [nominalKeuangan, setNominalKeuangan] = useState('');

  useEffect(() => {
    const cekSesi = async () => {
      const { data } = await supabase.auth.getSession();
      const currentUser = data?.session?.user || null;
      setUser(currentUser);
      if (currentUser) {
        await ambilProfil(currentUser.id);
        await muatSemuaData();
      }
      setLoadingAuth(false);
    };
    cekSesi();

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const currentUser = session?.user || null;
      setUser(currentUser);
      if (currentUser) {
        await ambilProfil(currentUser.id);
        await muatSemuaData();
      } else {
        setProfil(null);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const ambilProfil = async (userId) => {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    setProfil(data || { nama_lengkap: 'Staff Toko', role: 'kasir' });
  };

  const muatSemuaData = async () => {
    const [resServis, resMember, resKeuangan] = await Promise.all([
      supabase.from('servis').select('*').order('created_at', { ascending: false }),
      supabase.from('vip_members').select('*').order('created_at', { ascending: false }),
      supabase.from('keuangan').select('*').order('tanggal', { ascending: false }),
    ]);
    if (resServis.data) setDaftarServis(resServis.data);
    if (resMember.data) setDaftarMember(resMember.data);
    if (resKeuangan.data) setDaftarKeuangan(resKeuangan.data);
  };

  const tampilkanNotif = (teks) => {
    setPesanSukses(teks);
    setTimeout(() => setPesanSukses(''), 3500);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setSubmitting(false);
    if (error) {
      setLoginError('Email atau password salah. Periksa kembali akun di Supabase.');
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const handlePilihMember = (memberId) => {
    setMemberTerpilih(memberId);
    const ditemukan = daftarMember.find((m) => m.id === memberId);
    if (ditemukan) {
      setNamaPelanggan(ditemukan.nama);
      setNoWaServis(ditemukan.no_wa);
    }
  };

  const handleTambahServis = async (e) => {
    e.preventDefault();
    if (!namaPelanggan || !noWaServis || !tipeHp || !keluhan) return;
    setSubmitting(true);

    const notaOtomatis =
      noNota.trim() || `TF-${Math.floor(100000 + Math.random() * 900000)}`;
    const nominal = Number(biayaServis || 0);

    const { data: servisBaru, error } = await supabase
      .from('servis')
      .insert([
        {
          no_nota: notaOtomatis,
          nama_pelanggan: namaPelanggan.trim(),
          no_wa: noWaServis.trim(),
          member_id: memberTerpilih || null,
          tipe_hp: tipeHp.trim(),
          keluhan: keluhan.trim(),
          status: 'Konfirmasi',
          biaya: nominal,
        },
      ])
      .select()
      .single();

    if (!error && servisBaru) {
      if (nominal > 0) {
        await supabase.from('keuangan').insert([
          {
            jenis: 'Pemasukan',
            kategori: 'Servis HP',
            keterangan: `Nota ${notaOtomatis} - ${tipeHp} (${namaPelanggan})`,
            nominal,
            servis_id: servisBaru.id,
          },
        ]);
      }

      if (memberTerpilih) {
        const m = daftarMember.find((item) => item.id === memberTerpilih);
        if (m) {
          await supabase
            .from('vip_members')
            .update({
              poin: Number(m.poin || 0) + 1,
              total_transaksi: Number(m.total_transaksi || 0) + nominal,
            })
            .eq('id', m.id);
        }
      }

      setNoNota('');
      setNamaPelanggan('');
      setNoWaServis('');
      setMemberTerpilih('');
      setTipeHp('');
      setKeluhan('');
      setBiayaServis('');
      await muatSemuaData();
      setNotaDipilih(servisBaru);
      tampilkanNotif(`Servis ${notaOtomatis} berhasil disimpan! Pratinjau nota siap.`);
    }
    setSubmitting(false);
  };

  const handleUbahStatusServis = async (item, statusBaru) => {
    await supabase.from('servis').update({ status: statusBaru }).eq('id', item.id);
    await muatSemuaData();
    if (notaDipilih?.id === item.id) {
      setNotaDipilih({ ...item, status: statusBaru });
    }
    tampilkanNotif(`Status nota ${item.no_nota} diubah menjadi "${statusBaru}".`);
  };

  const bukaModalKonfirmasiWA = (item) => {
    const biayaAwal = Number(item.biaya || 0);
    const rekTersimpan =
      typeof window !== 'undefined' ? localStorage.getItem('tfl_rek_bri') || '' : '';
    const namaTersimpan =
      typeof window !== 'undefined' ? localStorage.getItem('tfl_nama_penerima') || '' : '';

    setWaModalItem(item);
    setTindakanWa('');
    setEstimasiWa('Hari ini pukul 18.00 / ± 2 jam setelah konfirmasi');
    setBiayaNormalWa(String(biayaAwal));
    setHargaVipWa(String(Math.round(biayaAwal * 0.9)));
    setDpMinimalWa(String(Math.round(biayaAwal * 0.3)));
    setRekBriWa(rekTersimpan);
    setNamaPenerimaWa(namaTersimpan);
  };

  const handleBiayaNormalBerubah = (nilai) => {
    setBiayaNormalWa(nilai);
    const angka = Number(nilai || 0);
    setHargaVipWa(String(Math.round(angka * 0.9)));
    setDpMinimalWa(String(Math.round(angka * 0.3)));
  };

  const prosesKirimWA = (e) => {
    e.preventDefault();
    if (!waModalItem) return;

    if (typeof window !== 'undefined') {
      localStorage.setItem('tfl_rek_bri', rekBriWa.trim());
      localStorage.setItem('tfl_nama_penerima', namaPenerimaWa.trim());
    }

    const nomor = formatWA(waModalItem.no_wa);
    const biayaNormalFmt = formatRupiah(biayaNormalWa);
    const hargaVipFmt = formatRupiah(hargaVipWa);
    const dpMinimalFmt = formatRupiah(dpMinimalWa);
    const briText = rekBriWa.trim() || '[Nomor Rekening BRI]';
    const anText = namaPenerimaWa.trim() || '[Nama Pemilik]';

    const emSalam = String.fromCodePoint(128591, 128522);
    const emClip = String.fromCodePoint(128203);
    const emMoney = String.fromCodePoint(128176);
    const emSpark = String.fromCodePoint(10024);
    const emCard = String.fromCodePoint(128179);
    const emSmile = String.fromCodePoint(128522);
    const emPray = String.fromCodePoint(128591);

    const pesan = [
      `Halo Kak *${waModalItem.nama_pelanggan || 'Kakak'}*! ${emSalam}`,
      ``,
      `Tim teknisi *TOOLUNGAGUNG FLASHER* telah selesai melakukan pengecekan pada unit *${waModalItem.tipe_hp || 'HP Kakak'}*. Berikut hasil diagnosanya:`,
      ``,
      `${emClip} *Hasil Pengecekan*`,
      `- Kendala: *${waModalItem.keluhan || '-'}*`,
      `- Tindakan: *${tindakanWa.trim() || '-'}*`,
      `- Estimasi Selesai: *${estimasiWa.trim() || '-'}*`,
      ``,
      `${emMoney} *Rincian Biaya*`,
      `- Biaya Normal: ~${biayaNormalFmt}~`,
      `- Khusus VIP Member (Diskon 10%): *${hargaVipFmt}* ${emSpark}`,
      `- Garansi: *30 Hari* (Garansi Servis 1 Bulan Penuh)`,
      ``,
      `${emCard} *Konfirmasi & Pembayaran DP*`,
      `Jika pengerjaan disetujui, unit dapat langsung diproses dengan DP minimal *${dpMinimalFmt}* (sisa pelunasan saat unit diambil):`,
      `- *BRI:* ${briText} a.n. ${anText}`,
      `- *DANA:* 0815-5370-4576 a.n. ${anText}`,
      `- *QRIS:* Silakan scan gambar QRIS terlampir`,
      ``,
      `_Catatan: Jika saat ini belum memungkinkan transfer DP dan ingin pelunasan langsung di toko saat pengambilan unit, silakan kabari saja ya Kak - tetap bisa kami bantu proses ${emSmile}_`,
      ``,
      `Mohon konfirmasinya agar unit segera kami kerjakan. Terima kasih atas kepercayaannya! ${emPray}`,
    ].join('\n');

    window.open(`https://wa.me/${nomor}?text=${encodeURIComponent(pesan)}`, '_blank');
    setWaModalItem(null);
  };

  const handleCetakNota = () => {
    window.print();
  };

  const handleTambahMember = async (e) => {
    e.preventDefault();
    if (!namaMember || !noWaMember) return;
    setSubmitting(true);

    const kodeOtomatis =
      kodeMember.trim() || `VIP-${Math.floor(1000 + Math.random() * 9000)}`;

    const { error } = await supabase.from('vip_members').insert([
      {
        kode_member: kodeOtomatis,
        nama: namaMember.trim(),
        no_wa: noWaMember.trim(),
        poin: 0,
        total_transaksi: 0,
      },
    ]);

    if (!error) {
      setKodeMember('');
      setNamaMember('');
      setNoWaMember('');
      await muatSemuaData();
      tampilkanNotif(`VIP Member ${kodeOtomatis} berhasil didaftarkan!`);
    }
    setSubmitting(false);
  };

  const handleTambahKeuangan = async (e) => {
    e.preventDefault();
    const nominal = Number(nominalKeuangan || 0);
    if (nominal <= 0) return;
    setSubmitting(true);

    const { error } = await supabase.from('keuangan').insert([
      {
        jenis: jenisKeuangan,
        kategori: kategoriKeuangan.trim() || 'Umum',
        keterangan: keteranganKeuangan.trim(),
        nominal,
      },
    ]);

    if (!error) {
      setKeteranganKeuangan('');
      setNominalKeuangan('');
      await muatSemuaData();
      tampilkanNotif(`Catatan ${jenisKeuangan} sebesar ${formatRupiah(nominal)} tersimpan!`);
    }
    setSubmitting(false);
  };

  if (loadingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <p className="text-slate-600 font-medium">Memuat sistem TOOLUNGAGUNG FLASHER...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-900">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-7">
          <div className="text-center mb-6">
            <span className="inline-block bg-blue-100 text-blue-700 text-xs font-bold px-3 py-1 rounded-full mb-2">
              SISTEM ADMINISTRASI & POS
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900">
              TOOLUNGAGUNG FLASHER
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Masuk menggunakan akun Pemilik Toko atau Kasir
            </p>
          </div>

          {loginError && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Email Akun
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="pemilik@toolungagungflasher.com"
                className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg transition disabled:opacity-50"
            >
              {submitting ? 'Memproses Masuk...' : 'Masuk ke Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const isPemilik = profil?.role === 'pemilik';
  const totalPemasukan = daftarKeuangan
    .filter((k) => k.jenis === 'Pemasukan')
    .reduce((acc, k) => acc + Number(k.nominal || 0), 0);
  const totalPengeluaran = daftarKeuangan
    .filter((k) => k.jenis === 'Pengeluaran')
    .reduce((acc, k) => acc + Number(k.nominal || 0), 0);
  const saldoBersih = totalPemasukan - totalPengeluaran;
  const servisMenungguKonfirmasi = daftarServis.filter(
    (s) => s.status === 'Konfirmasi' || s.status === 'Proses'
  ).length;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-slate-900 text-white px-4 py-3.5 shadow no-print">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-extrabold tracking-wide">
                TOOLUNGAGUNG FLASHER
              </h1>
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full uppercase ${
                  isPemilik
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-emerald-400 text-slate-950'
                }`}
              >
                {profil?.role || 'kasir'}
              </span>
            </div>
            <p className="text-xs text-slate-300">
              Login sebagai: {profil?.nama_lengkap || user.email}
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="bg-slate-800 hover:bg-slate-700 text-xs font-semibold px-3.5 py-2 rounded-lg border border-slate-700"
          >
            Keluar
          </button>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto p-4 space-y-5 flex-1 no-print">
        {pesanSukses && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm font-medium">
            {pesanSukses}
          </div>
        )}

        {/* Ringkasan Angka */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
            <p className="text-xs text-slate-500 font-medium">Servis Aktif / Konfirmasi</p>
            <p className="text-2xl font-extrabold text-blue-600 mt-1">
              {servisMenungguKonfirmasi} Unit
            </p>
          </div>

          <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
            <p className="text-xs text-slate-500 font-medium">Total VIP Member</p>
            <p className="text-2xl font-extrabold text-purple-600 mt-1">
              {daftarMember.length} Member
            </p>
          </div>

          <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
            <p className="text-xs text-slate-500 font-medium">Total Pemasukan</p>
            <p className="text-2xl font-extrabold text-emerald-600 mt-1">
              {isPemilik ? formatRupiah(totalPemasukan) : 'Khusus Pemilik'}
            </p>
          </div>

          <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
            <p className="text-xs text-slate-500 font-medium">Saldo Bersih Toko</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">
              {isPemilik ? formatRupiah(saldoBersih) : 'Khusus Pemilik'}
            </p>
          </div>
        </div>

        {/* Navigasi Tab */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setMenuAktif('servis')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold ${
              menuAktif === 'servis'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            Servis HP & WhatsApp
          </button>
          <button
            onClick={() => setMenuAktif('member')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold ${
              menuAktif === 'member'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            VIP Member
          </button>
          <button
            onClick={() => setMenuAktif('keuangan')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold ${
              menuAktif === 'keuangan'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            Keuangan & Kasir (POS)
          </button>
        </div>

        {/* TAB 1: SERVIS HP */}
        {menuAktif === 'servis' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <form
              onSubmit={handleTambahServis}
              className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 space-y-3.5"
            >
              <h2 className="text-base font-bold text-slate-900">Input Servis HP Baru</h2>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Pilih VIP Member (Opsional)
                </label>
                <select
                  value={memberTerpilih}
                  onChange={(e) => handlePilihMember(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">-- Pelanggan Umum --</option>
                  {daftarMember.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.kode_member} - {m.nama} ({m.no_wa})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  No. Nota (Kosongkan untuk otomatis)
                </label>
                <input
                  type="text"
                  value={noNota}
                  onChange={(e) => setNoNota(e.target.value)}
                  placeholder="TF-102938"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nama Pelanggan *
                </label>
                <input
                  type="text"
                  required
                  value={namaPelanggan}
                  onChange={(e) => setNamaPelanggan(e.target.value)}
                  placeholder="Budi Santoso"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  No. WhatsApp *
                </label>
                <input
                  type="text"
                  required
                  value={noWaServis}
                  onChange={(e) => setNoWaServis(e.target.value)}
                  placeholder="081234567890"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Tipe / Merk HP *
                </label>
                <input
                  type="text"
                  required
                  value={tipeHp}
                  onChange={(e) => setTipeHp(e.target.value)}
                  placeholder="Redmi Note 12 / iPhone 11"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Keluhan / Catatan Cek Awal *
                </label>
                <textarea
                  rows="2"
                  required
                  value={keluhan}
                  onChange={(e) => setKeluhan(e.target.value)}
                  placeholder="Lupa pola / mati total / ganti LCD"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Biaya Servis (Rp)
                </label>
                <input
                  type="number"
                  min="0"
                  value={biayaServis}
                  onChange={(e) => setBiayaServis(e.target.value)}
                  placeholder="150000"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg text-sm"
              >
                {submitting ? 'Menyimpan...' : 'Simpan Transaksi Servis'}
              </button>
            </form>

            <div className="lg:col-span-2 bg-white p-5 rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
              <h2 className="text-base font-bold text-slate-900 mb-3">
                Daftar Servis HP ({daftarServis.length})
              </h2>
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                    <th className="py-2.5 pr-3">Nota & Pelanggan</th>
                    <th className="py-2.5 pr-3">HP & Keluhan</th>
                    <th className="py-2.5 pr-3">Biaya</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {daftarServis.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 pr-3">
                        <p className="font-bold text-slate-900">{item.no_nota}</p>
                        <p className="text-xs text-slate-600">{item.nama_pelanggan}</p>
                        <p className="text-xs text-slate-400">{item.no_wa}</p>
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-slate-800">{item.tipe_hp}</p>
                        <p className="text-xs text-slate-500">{item.keluhan}</p>
                      </td>
                      <td className="py-3 pr-3 font-semibold text-slate-800">
                        {formatRupiah(item.biaya)}
                      </td>
                      <td className="py-3 pr-3">
                        <select
                          value={item.status}
                          onChange={(e) => handleUbahStatusServis(item, e.target.value)}
                          className="border border-slate-300 rounded-md px-2 py-1 text-xs font-semibold"
                        >
                          <option value="Konfirmasi">Konfirmasi</option>
                          <option value="Proses">Proses</option>
                          <option value="Selesai">Selesai</option>
                          <option value="Diambil">Diambil</option>
                          <option value="Batal">Batal</option>
                        </select>
                      </td>
                      <td className="py-3">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => setNotaDipilih(item)}
                            className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg"
                          >
                            Nota
                          </button>
                          <button
                            type="button"
                            onClick={() => bukaModalKonfirmasiWA(item)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg"
                          >
                            WA
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {daftarServis.length === 0 && (
                    <tr>
                      <td colSpan="5" className="py-6 text-center text-slate-400">
                        Belum ada data servis HP.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: VIP MEMBER */}
        {menuAktif === 'member' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <form
              onSubmit={handleTambahMember}
              className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 space-y-3.5"
            >
              <h2 className="text-base font-bold text-slate-900">Daftar VIP Member Baru</h2>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Kode Member (Opsional)
                </label>
                <input
                  type="text"
                  value={kodeMember}
                  onChange={(e) => setKodeMember(e.target.value)}
                  placeholder="VIP-001"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nama Lengkap Member *
                </label>
                <input
                  type="text"
                  required
                  value={namaMember}
                  onChange={(e) => setNamaMember(e.target.value)}
                  placeholder="Andi Wijaya"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  No. WhatsApp *
                </label>
                <input
                  type="text"
                  required
                  value={noWaMember}
                  onChange={(e) => setNoWaMember(e.target.value)}
                  placeholder="085712345678"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2.5 rounded-lg text-sm"
              >
                {submitting ? 'Mendaftarkan...' : 'Simpan VIP Member'}
              </button>
            </form>

            <div className="lg:col-span-2 bg-white p-5 rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
              <h2 className="text-base font-bold text-slate-900 mb-3">
                Daftar VIP Member ({daftarMember.length})
              </h2>
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                    <th className="py-2.5 pr-3">Kode</th>
                    <th className="py-2.5 pr-3">Nama & WA</th>
                    <th className="py-2.5 pr-3">Poin</th>
                    <th className="py-2.5">Total Transaksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {daftarMember.map((m) => (
                    <tr key={m.id}>
                      <td className="py-3 pr-3 font-bold text-purple-700">{m.kode_member}</td>
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-slate-800">{m.nama}</p>
                        <p className="text-xs text-slate-500">{m.no_wa}</p>
                      </td>
                      <td className="py-3 pr-3 font-semibold">{m.poin} Poin</td>
                      <td className="py-3 font-semibold text-slate-800">
                        {formatRupiah(m.total_transaksi)}
                      </td>
                    </tr>
                  ))}
                  {daftarMember.length === 0 && (
                    <tr>
                      <td colSpan="4" className="py-6 text-center text-slate-400">
                        Belum ada VIP Member terdaftar.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: KEUANGAN & KASIR (POS) */}
        {menuAktif === 'keuangan' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <form
              onSubmit={handleTambahKeuangan}
              className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 space-y-3.5"
            >
              <h2 className="text-base font-bold text-slate-900">Catat Kas Masuk / Keluar</h2>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Jenis</label>
                <select
                  value={jenisKeuangan}
                  onChange={(e) => setJenisKeuangan(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="Pemasukan">Pemasukan</option>
                  <option value="Pengeluaran">Pengeluaran</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Kategori
                </label>
                <input
                  type="text"
                  value={kategoriKeuangan}
                  onChange={(e) => setKategoriKeuangan(e.target.value)}
                  placeholder="Penjualan Aksesoris / Beli Sparepart / Listrik"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nominal (Rp) *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={nominalKeuangan}
                  onChange={(e) => setNominalKeuangan(e.target.value)}
                  placeholder="50000"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Keterangan
                </label>
                <input
                  type="text"
                  value={keteranganKeuangan}
                  onChange={(e) => setKeteranganKeuangan(e.target.value)}
                  placeholder="Catatan tambahan transaksi"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 rounded-lg text-sm"
              >
                {submitting ? 'Menyimpan...' : 'Simpan Catatan Keuangan'}
              </button>
            </form>

            <div className="lg:col-span-2 bg-white p-5 rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-bold text-slate-900">
                  Riwayat Kas & Keuangan ({daftarKeuangan.length})
                </h2>
                {isPemilik && (
                  <span className="text-xs font-semibold text-slate-600">
                    Keluar: {formatRupiah(totalPengeluaran)}
                  </span>
                )}
              </div>

              {!isPemilik ? (
                <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-sm">
                  Ringkasan saldo & total omzet toko hanya ditampilkan untuk akun{' '}
                  <strong>Pemilik</strong>. Kasir tetap bisa mencatat transaksi kas masuk/keluar
                  di form sebelah kiri.
                </div>
              ) : (
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                      <th className="py-2.5 pr-3">Jenis & Kategori</th>
                      <th className="py-2.5 pr-3">Keterangan</th>
                      <th className="py-2.5">Nominal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {daftarKeuangan.map((k) => (
                      <tr key={k.id}>
                        <td className="py-3 pr-3">
                          <span
                            className={`text-xs font-bold px-2 py-0.5 rounded ${
                              k.jenis === 'Pemasukan'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {k.jenis}
                          </span>
                          <p className="text-xs font-semibold text-slate-700 mt-1">
                            {k.kategori}
                          </p>
                        </td>
                        <td className="py-3 pr-3 text-xs text-slate-600">
                          {k.keterangan || '-'}
                        </td>
                        <td
                          className={`py-3 font-bold ${
                            k.jenis === 'Pemasukan' ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {k.jenis === 'Pemasukan' ? '+' : '-'} {formatRupiah(k.nominal)}
                        </td>
                      </tr>
                    ))}
                    {daftarKeuangan.length === 0 && (
                      <tr>
                        <td colSpan="3" className="py-6 text-center text-slate-400">
                          Belum ada catatan keuangan.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </main>

      {/* MODAL FORM KONFIRMASI DIAGNOSA WA */}
      {waModalItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={prosesKirimWA}
            className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="px-5 py-3.5 bg-emerald-700 text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">
                  Konfirmasi Diagnosa WA — Nota {waModalItem.no_nota}
                </h3>
                <p className="text-xs text-emerald-100">
                  {waModalItem.nama_pelanggan} • {waModalItem.tipe_hp}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWaModalItem(null)}
                className="text-xs bg-emerald-900/60 hover:bg-emerald-900 px-2.5 py-1 rounded-md"
              >
                Tutup
              </button>
            </div>

            <div className="p-5 space-y-3 overflow-y-auto text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Kendala Ditemukan (dari data servis)
                </label>
                <input
                  type="text"
                  readOnly
                  value={waModalItem.keluhan || ''}
                  className="w-full border border-slate-200 bg-slate-50 rounded-lg px-3 py-2 text-sm text-slate-700"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Tindakan Pengerjaan
                </label>
                <input
                  type="text"
                  value={tindakanWa}
                  onChange={(e) => setTindakanWa(e.target.value)}
                  placeholder="Misal: Penggantian IC / Ganti LCD"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Estimasi Selesai
                </label>
                <input
                  type="text"
                  value={estimasiWa}
                  onChange={(e) => setEstimasiWa(e.target.value)}
                  placeholder="Misal: Hari ini pukul 18.00 / ± 2 jam setelah konfirmasi"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Biaya Normal (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={biayaNormalWa}
                    onChange={(e) => handleBiayaNormalBerubah(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Harga VIP (-10%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={hargaVipWa}
                    onChange={(e) => setHargaVipWa(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    DP Minimal (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={dpMinimalWa}
                    onChange={(e) => setDpMinimalWa(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    No. Rekening BRI
                  </label>
                  <input
                    type="text"
                    value={rekBriWa}
                    onChange={(e) => setRekBriWa(e.target.value)}
                    placeholder="Contoh: 1234-01-000123-50-1"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Nama Pemilik Rekening / DANA
                  </label>
                  <input
                    type="text"
                    value={namaPenerimaWa}
                    onChange={(e) => setNamaPenerimaWa(e.target.value)}
                    placeholder="Nama a.n. penerima"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setWaModalItem(null)}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                Buka & Kirim WhatsApp
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL PRATINJAU & CETAK STRUK NOTA SERVIS */}
      {notaDipilih && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between no-print">
              <span className="text-sm font-bold">Pratinjau Struk Nota Servis</span>
              <button
                type="button"
                onClick={() => setNotaDipilih(null)}
                className="text-xs bg-slate-800 hover:bg-slate-700 px-2.5 py-1 rounded-md"
              >
                Tutup
              </button>
            </div>

            <div id="area-cetak-nota" className="p-6 text-slate-900 font-mono text-xs space-y-3">
              <div className="text-center border-b border-dashed border-slate-400 pb-3">
                <p className="text-base font-extrabold tracking-wide">TOOLUNGAGUNG FLASHER</p>
                <p className="text-[11px] text-slate-600">
                  Spesialis Service HP, Flashing & Aksesoris
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Tanggal: {formatTanggal(notaDipilih.created_at)}
                </p>
              </div>

              <div className="space-y-1.5 border-b border-dashed border-slate-400 pb-3">
                <div className="flex justify-between">
                  <span className="text-slate-600">No. Nota</span>
                  <span className="font-bold">{notaDipilih.no_nota}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Pelanggan</span>
                  <span className="font-bold">{notaDipilih.nama_pelanggan}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">No. WA</span>
                  <span>{notaDipilih.no_wa}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Tipe HP</span>
                  <span className="font-bold">{notaDipilih.tipe_hp}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Status</span>
                  <span className="font-bold">{notaDipilih.status}</span>
                </div>
              </div>

              <div className="border-b border-dashed border-slate-400 pb-3 space-y-1">
                <p className="text-slate-600">Keluhan / Kerusakan:</p>
                <p className="font-semibold">{notaDipilih.keluhan}</p>
              </div>

              <div className="flex justify-between items-center text-sm font-extrabold pt-1">
                <span>TOTAL BIAYA</span>
                <span>{formatRupiah(notaDipilih.biaya)}</span>
              </div>

              <div className="text-center text-[11px] text-slate-600 pt-2 border-t border-dashed border-slate-400 space-y-1">
                <p>Simpan nota ini sebagai bukti pengambilan unit.</p>
                <p>Terima kasih atas kepercayaan Anda.</p>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap gap-2 justify-end no-print">
              <button
                type="button"
                onClick={() => bukaModalKonfirmasiWA(notaDipilih)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg"
              >
                Kirim ke WA
              </button>
              <button
                type="button"
                onClick={handleCetakNota}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded-lg"
              >
                Cetak Nota
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
