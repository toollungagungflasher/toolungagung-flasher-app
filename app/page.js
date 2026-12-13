'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const IDENTITAS_TOKO = {
  nama: 'TOOLUNGAGUNG FLASHER',
  subjudul1: 'Professional Smartphone Service',
  subjudul2: 'iPhone & Android',
  alamat: 'Jl. Raya Nrance, Ds. Nrance, Kec. Pakel, Kab. Tulungagung',
  patokan: '(Utara Pasar Nrance -+50m)',
  wa: 'WA +62 815-5370-4576',
};

const URL_SPREADSHEET_DEFAULT =
  'https://docs.google.com/spreadsheets/d/1VLLuQylYhJcoRD3xZE0rYnIJXkh41mwDgCxhza30_co/edit?gid=0#gid=0';

const NAMA_BULAN_ID = {
  januari: '01',
  jan: '01',
  februari: '02',
  feb: '02',
  maret: '03',
  mar: '03',
  april: '04',
  apr: '04',
  mei: '05',
  juni: '06',
  jun: '06',
  juli: '07',
  jul: '07',
  agustus: '08',
  agu: '08',
  ags: '08',
  september: '09',
  sep: '09',
  oktober: '10',
  okt: '10',
  november: '11',
  nov: '11',
  desember: '12',
  des: '12',
};

const formatRupiah = (angka) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(angka || 0));

const formatSingkatRupiah = (angka) => {
  const n = Number(angka || 0);
  const abs = Math.abs(n);
  const tanda = n < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${tanda}${(abs / 1_000_000_000).toFixed(1).replace('.', ',')}M`;
  }
  if (abs >= 1_000_000) {
    return `${tanda}${(abs / 1_000_000).toFixed(1).replace('.', ',')}jt`;
  }
  if (abs >= 1_000) {
    return `${tanda}${Math.round(abs / 1_000)}rb`;
  }
  return `${tanda}${Math.round(abs)}`;
};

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

const formatHariTanggalJamRealtime = (dateObj = new Date()) => {
  const hariTanggal = dateObj.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const jamMenitDetik = dateObj
    .toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
    .replace(/\./g, ':');
  return `${hariTanggal} • ${jamMenitDetik} WIB`;
};

const deteksiInfoPerangkat = () => {
  if (typeof navigator === 'undefined') {
    return {
      deviceLabel: 'Perangkat Tidak Dikenal',
      userAgent: '',
    };
  }

  const ua = String(navigator.userAgent || '');
  let os = 'Perangkat Lain';
  if (/android/i.test(ua)) {
    const matchAndroid = ua.match(/Android\s+([\d.]+)/i);
    os = matchAndroid ? `Android ${matchAndroid[1]}` : 'Android HP';
  } else if (/iphone/i.test(ua)) {
    os = 'iPhone (iOS)';
  } else if (/ipad/i.test(ua)) {
    os = 'iPad (iPadOS)';
  } else if (/windows/i.test(ua)) {
    os = 'Windows PC';
  } else if (/mac os x|macintosh/i.test(ua)) {
    os = 'Mac';
  } else if (/linux/i.test(ua)) {
    os = 'Linux';
  }

  let browser = 'Browser';
  if (/edg\//i.test(ua)) {
    browser = 'Edge';
  } else if (/opr\//i.test(ua) || /opera/i.test(ua)) {
    browser = 'Opera';
  } else if (/chrome\//i.test(ua) && !/chromium/i.test(ua)) {
    browser = 'Chrome';
  } else if (/firefox\//i.test(ua)) {
    browser = 'Firefox';
  } else if (/safari/i.test(ua) && !/chrome/i.test(ua)) {
    browser = 'Safari';
  }

  return {
    deviceLabel: `${os} • ${browser}`,
    userAgent: ua.slice(0, 240),
  };
};

const formatWA = (no) => {
  let bersih = String(no || '').replace(/[^0-9]/g, '');
  if (bersih.startsWith('0')) bersih = '62' + bersih.slice(1);
  return bersih;
};

const hanyaAngka = (nilai) => String(nilai || '').replace(/[^0-9]/g, '');

const kapitalkanAwalKata = (teks) =>
  String(teks || '').replace(/(^|\s|\/|-|\()([a-zA-ZÀ-ÿ])/g, (_match, prefix, huruf) =>
    `${prefix}${huruf.toUpperCase()}`
  );

const getTanggalLokal = (isoOrDate = new Date()) => {
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return '';
  const tahun = d.getFullYear();
  const bulan = String(d.getMonth() + 1).padStart(2, '0');
  const hari = String(d.getDate()).padStart(2, '0');
  return `${tahun}-${bulan}-${hari}`;
};

const formatLabelTanggalKelompok = (tglStr) => {
  if (!tglStr) return 'Tanggal Tidak Diketahui';
  const [tahun, bulan, hari] = String(tglStr).split('-').map(Number);
  if (!tahun || !bulan || !hari) return tglStr;
  const d = new Date(tahun, bulan - 1, hari);
  const hariIni = getTanggalLokal();
  const teksTanggal = d.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  return tglStr === hariIni ? `Hari Ini • ${teksTanggal} (${tglStr})` : `${teksTanggal} (${tglStr})`;
};

const getBulanLokal = (isoOrDate = new Date()) => getTanggalLokal(isoOrDate).slice(0, 7);

const getBulanSebelumnya = (bulanStr) => {
  const [tahun, bulan] = String(bulanStr || '').split('-').map(Number);
  if (!tahun || !bulan) return '';
  const d = new Date(tahun, bulan - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const formatNamaBulan = (bulanStr) => {
  const [tahun, bulan] = String(bulanStr || '').split('-').map(Number);
  if (!tahun || !bulan) return bulanStr || '-';
  return new Date(tahun, bulan - 1, 1).toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  });
};

const formatSelisihBulanLalu = (selisih, jumlahBulanLalu) => {
  const tanda = selisih > 0 ? `+${selisih}` : selisih < 0 ? `${selisih}` : '-/+0';
  const isiKurung = jumlahBulanLalu > 0 ? String(jumlahBulanLalu) : ' ';
  return `${tanda} dari bulan lalu (${isiKurung})`;
};

const normalisasiStatus = (status) => {
  const bersih = String(status || '').trim();
  if (!bersih || bersih === 'Batal') return 'Cancel';
  if (bersih.toLowerCase() === 'cancel') return 'Cancel';
  if (bersih.toLowerCase() === 'cancel belum diambil') return 'Cancel Belum Diambil';
  return bersih;
};

const PRIORITAS_STATUS = {
  Konfirmasi: 1,
  Proses: 2,
  Selesai: 3,
  Diambil: 4,
  'Cancel Belum Diambil': 5,
  Cancel: 6,
  Batal: 6,
};

const getBobotStatus = (status) => PRIORITAS_STATUS[normalisasiStatus(status)] ?? 99;

const bandingkanUrutanServis = (a, b) => {
  const selisihPrioritas = getBobotStatus(a.status) - getBobotStatus(b.status);
  if (selisihPrioritas !== 0) return selisihPrioritas;

  const waktuA = new Date(a.created_at || 0).getTime();
  const waktuB = new Date(b.created_at || 0).getTime();
  return waktuB - waktuA;
};

const getStyleDotStatus = (status) => {
  const st = normalisasiStatus(status);
  switch (st) {
    case 'Konfirmasi':
      return 'bg-amber-500 ring-4 ring-amber-200 animate-pulse';
    case 'Proses':
      return 'bg-blue-600 ring-4 ring-blue-200';
    case 'Selesai':
      return 'bg-emerald-500 ring-4 ring-emerald-200';
    case 'Diambil':
      return 'bg-purple-600 ring-4 ring-purple-200';
    case 'Cancel Belum Diambil':
      return 'bg-orange-500 ring-4 ring-orange-200';
    case 'Cancel':
      return 'bg-rose-600 ring-4 ring-rose-200';
    default:
      return 'bg-slate-400 ring-4 ring-slate-200';
  }
};

const hitungBagiHasilServis = (biaya, modal, diskon = 0) => {
  const biayaBersih = Math.max(0, Number(biaya || 0) - Number(diskon || 0));
  const modalAngka = Number(modal || 0);
  const labaKotor = biayaBersih - modalAngka;
  const admin5 = labaKotor * 0.05;
  const labaBersih = labaKotor - admin5;
  const teknisi40 = labaBersih * 0.4;
  const toko60 = labaBersih * 0.6;
  return {
    biaya: biayaBersih,
    modal: modalAngka,
    labaKotor,
    admin5,
    labaBersih,
    teknisi40,
    toko60,
  };
};

const bacaMetaLokal = (kunci) => {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(kunci) || '{}');
  } catch {
    return {};
  }
};

const simpanMetaLokal = (kunci, servisId, dataMeta) => {
  if (typeof window === 'undefined' || !servisId) return;
  try {
    const peta = bacaMetaLokal(kunci);
    peta[servisId] = {
      ...(peta[servisId] || {}),
      ...dataMeta,
    };
    localStorage.setItem(kunci, JSON.stringify(peta));
  } catch {
    // Abaikan jika penyimpanan lokal penuh
  }
};

const ekstrakSpreadsheetId = (inputUrlOrId) => {
  const teks = String(inputUrlOrId || '').trim();
  if (!teks) return '';
  const matchD = teks.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (matchD?.[1]) return matchD[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(teks)) return teks;
  return '';
};

const ekstrakDaftarGid = (teksGid, linkAwal = '') => {
  const daftar = [];
  const tambahGid = (val) => {
    const bersih = String(val || '').trim();
    if (/^\d+$/.test(bersih) && !daftar.includes(bersih)) {
      daftar.push(bersih);
    }
  };

  String(teksGid || '')
    .split(/[\n,;]+/)
    .forEach((bagian) => {
      const m = bagian.match(/gid=(\d+)/i);
      if (m?.[1]) {
        tambahGid(m[1]);
      } else {
        tambahGid(bagian);
      }
    });

  if (daftar.length === 0) {
    const mAwal = String(linkAwal || '').match(/gid=(\d+)/i);
    if (mAwal?.[1]) tambahGid(mAwal[1]);
  }

  return daftar.length > 0 ? daftar : ['0'];
};

const parseBarisCSV = (teksCsv) => {
  const barisHasil = [];
  let barisSaatIni = [];
  let selSaatIni = '';
  let dalamTandaKutip = false;
  const teks = String(teksCsv || '').replace(/^\uFEFF/, '');

  for (let i = 0; i < teks.length; i++) {
    const ch = teks[i];
    const nextCh = teks[i + 1];

    if (ch === '"') {
      if (dalamTandaKutip && nextCh === '"') {
        selSaatIni += '"';
        i++;
      } else {
        dalamTandaKutip = !dalamTandaKutip;
      }
    } else if ((ch === ',' || ch === ';') && !dalamTandaKutip) {
      barisSaatIni.push(selSaatIni.trim());
      selSaatIni = '';
    } else if ((ch === '\n' || ch === '\r') && !dalamTandaKutip) {
      if (ch === '\r' && nextCh === '\n') i++;
      barisSaatIni.push(selSaatIni.trim());
      if (barisSaatIni.some((s) => s !== '')) {
        barisHasil.push(barisSaatIni);
      }
      barisSaatIni = [];
      selSaatIni = '';
    } else {
      selSaatIni += ch;
    }
  }

  if (selSaatIni.length > 0 || barisSaatIni.length > 0) {
    barisSaatIni.push(selSaatIni.trim());
    if (barisSaatIni.some((s) => s !== '')) {
      barisHasil.push(barisSaatIni);
    }
  }

  return barisHasil;
};

const parseAngkaSpreadsheet = (nilai) => {
  if (typeof nilai === 'number') return Number.isFinite(nilai) ? nilai : 0;
  let teks = String(nilai || '').trim();
  if (!teks || teks === '-') return 0;

  const isNegatif = teks.startsWith('-') || /^\(.*\)$/.test(teks);
  teks = teks.replace(/rp/gi, '').replace(/[^0-9,.-]/g, '').trim();
  if (!teks) return 0;

  if (/^-?\d{1,3}(\.\d{3})+$/.test(teks)) {
    teks = teks.replace(/\./g, '');
  } else if (/^-?\d{1,3}(,\d{3})+$/.test(teks)) {
    teks = teks.replace(/,/g, '');
  } else if (teks.includes(',') && teks.includes('.')) {
    if (teks.lastIndexOf(',') > teks.lastIndexOf('.')) {
      teks = teks.replace(/\./g, '').replace(',', '.');
    } else {
      teks = teks.replace(/,/g, '');
    }
  } else if (teks.includes(',')) {
    const bagianKoma = teks.split(',');
    if (bagianKoma[bagianKoma.length - 1].length === 3 && bagianKoma.length > 1) {
      teks = teks.replace(/,/g, '');
    } else {
      teks = teks.replace(',', '.');
    }
  }

  const angka = Number(teks);
  if (Number.isNaN(angka)) return 0;
  return isNegatif && angka > 0 ? -angka : angka;
};

const deteksiBulanDariTeksTanggal = (teksTanggal, fallbackBulan = '') => {
  const bersih = String(teksTanggal || '').trim();
  if (!bersih) return fallbackBulan;

  const rendah = bersih.toLowerCase();
  const matchTahunBulanNama = rendah.match(
    /\b(0?[1-9]|[12][0-9]|3[01])\s+(januari|jan|februari|feb|maret|mar|april|apr|mei|juni|jun|juli|jul|agustus|agu|ags|september|sep|oktober|okt|november|nov|desember|des)\s+(20\d{2})\b/i
  );
  if (matchTahunBulanNama) {
    const kodeBln = NAMA_BULAN_ID[matchTahunBulanNama[2].toLowerCase()];
    if (kodeBln) return `${matchTahunBulanNama[3]}-${kodeBln}`;
  }

  const matchIso = bersih.match(/\b(20\d{2})[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12][0-9]|3[01])\b/);
  if (matchIso) {
    return `${matchIso[1]}-${matchIso[2].padStart(2, '0')}`;
  }

  const matchSlash = bersih.match(/\b(0?[1-9]|[12][0-9]|3[01])[/-](0?[1-9]|1[0-2])[/-](20\d{2})\b/);
  if (matchSlash) {
    return `${matchSlash[3]}-${matchSlash[2].padStart(2, '0')}`;
  }

  for (const [namaBln, kodeBln] of Object.entries(NAMA_BULAN_ID)) {
    const regexBln = new RegExp(`\\b${namaBln}\\b`, 'i');
    if (regexBln.test(rendah)) {
      const mTahun = bersih.match(/\b(20\d{2})\b/);
      const tahun = mTahun ? mTahun[1] : (fallbackBulan || getBulanLokal()).slice(0, 4);
      return `${tahun}-${kodeBln}`;
    }
  }

  return fallbackBulan;
};

const prosesCsvRekapanBulanan = (teksCsv, sumberLabel = 'Spreadsheet', fallbackBulan = '') => {
  const rows = parseBarisCSV(teksCsv);
  if (rows.length === 0) return [];

  let idxHeader = -1;
  let colTanggal = 1;
  let colPerbaikan = 2;
  let colPergantian = 3;
  let colBiaya = 4;
  let colModal = 5;
  let colLabaKotor = 6;
  let colAdmin5 = 7;
  let colLabaBersih = 8;
  let colTeknisi40 = 9;
  let colToko60 = 10;

  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const joined = rows[i].join(' ').toLowerCase();
    if (joined.includes('tanggal') && (joined.includes('biaya') || joined.includes('toko'))) {
      idxHeader = i;
      rows[i].forEach((kol, idx) => {
        const k = kol.toLowerCase().trim();
        if (k.includes('tanggal')) colTanggal = idx;
        else if (k.includes('perbaikan')) colPerbaikan = idx;
        else if (k.includes('pergantian')) colPergantian = idx;
        else if (k === 'biaya') colBiaya = idx;
        else if (k === 'modal') colModal = idx;
        else if (k.includes('laba kotor')) colLabaKotor = idx;
        else if (k.includes('admin')) colAdmin5 = idx;
        else if (k.includes('laba bersih')) colLabaBersih = idx;
        else if (k.includes('teknisi')) colTeknisi40 = idx;
        else if (k.includes('toko')) colToko60 = idx;
      });
      break;
    }
  }

  let bulanDariSumber = deteksiBulanDariTeksTanggal(sumberLabel, fallbackBulan);
  if (!bulanDariSumber) {
    for (let i = idxHeader + 1; i < rows.length; i++) {
      const det = deteksiBulanDariTeksTanggal(rows[i][colTanggal], '');
      if (det) {
        bulanDariSumber = det;
        break;
      }
    }
  }

  const petaBulan = {};
  const mulaiBaris = idxHeader >= 0 ? idxHeader + 1 : 0;

  for (let i = mulaiBaris; i < rows.length; i++) {
    const r = rows[i];
    const tglTeks = String(r[colTanggal] || '').trim();
    const noTeks = String(r[0] || '').trim().toLowerCase();
    const gabunganBaris = r.join(' ').toLowerCase();

    if (
      !tglTeks &&
      !r[colBiaya] &&
      !r[colModal] &&
      !r[colToko60]
    ) {
      continue;
    }

    if (
      gabunganBaris.includes('jumlah') ||
      gabunganBaris.includes('total servisan') ||
      gabunganBaris.includes('rekapitulasi') ||
      noTeks.startsWith('jumlah') ||
      noTeks.startsWith('total')
    ) {
      continue;
    }

    const bulanBaris = deteksiBulanDariTeksTanggal(tglTeks, bulanDariSumber);
    if (!bulanBaris) continue;

    if (!petaBulan[bulanBaris]) {
      petaBulan[bulanBaris] = {
        bulan: bulanBaris,
        biaya: 0,
        modal: 0,
        labaKotor: 0,
        admin5: 0,
        labaBersih: 0,
        teknisi40: 0,
        toko60: 0,
        perbaikan: 0,
        pergantian: 0,
        sumberList: [],
      };
    }

    const isLibur =
      gabunganBaris.includes('libur') ||
      String(r[colPerbaikan] || '').trim().toLowerCase() === 'libur';

    if (!isLibur) {
      petaBulan[bulanBaris].perbaikan += parseAngkaSpreadsheet(r[colPerbaikan]);
      petaBulan[bulanBaris].pergantian += parseAngkaSpreadsheet(r[colPergantian]);
    }

    const biayaVal = parseAngkaSpreadsheet(r[colBiaya]);
    const modalVal = parseAngkaSpreadsheet(r[colModal]);
    const labaKotorVal =
      r[colLabaKotor] !== undefined && String(r[colLabaKotor]).trim() !== ''
        ? parseAngkaSpreadsheet(r[colLabaKotor])
        : biayaVal - modalVal;
    const admin5Val =
      r[colAdmin5] !== undefined && String(r[colAdmin5]).trim() !== ''
        ? parseAngkaSpreadsheet(r[colAdmin5])
        : labaKotorVal * 0.05;
    const labaBersihVal =
      r[colLabaBersih] !== undefined && String(r[colLabaBersih]).trim() !== ''
        ? parseAngkaSpreadsheet(r[colLabaBersih])
        : labaKotorVal - admin5Val;
    const teknisi40Val =
      r[colTeknisi40] !== undefined && String(r[colTeknisi40]).trim() !== ''
        ? parseAngkaSpreadsheet(r[colTeknisi40])
        : labaBersihVal * 0.4;
    const toko60Val =
      r[colToko60] !== undefined && String(r[colToko60]).trim() !== ''
        ? parseAngkaSpreadsheet(r[colToko60])
        : labaBersihVal * 0.6;

    petaBulan[bulanBaris].biaya += biayaVal;
    petaBulan[bulanBaris].modal += modalVal;
    petaBulan[bulanBaris].labaKotor += labaKotorVal;
    petaBulan[bulanBaris].admin5 += admin5Val;
    petaBulan[bulanBaris].labaBersih += labaBersihVal;
    petaBulan[bulanBaris].teknisi40 += teknisi40Val;
    petaBulan[bulanBaris].toko60 += toko60Val;

    if (!petaBulan[bulanBaris].sumberList.includes(sumberLabel)) {
      petaBulan[bulanBaris].sumberList.push(sumberLabel);
    }
  }

  return Object.values(petaBulan);
};

const getTanggalEfektifCancel = (item, petaMetaCancel = {}) => {
  const sumberCancel =
    item?.cancel_at ||
    petaMetaCancel?.[item?.id]?.cancel_at ||
    (normalisasiStatus(item?.status) === 'Cancel' ? item?.updated_at || item?.created_at : null);
  return getTanggalLokal(sumberCancel || new Date());
};

const getAlasanEfektifCancel = (item, petaMetaCancel = {}) =>
  String(
    item?.catatan_cancel ||
      petaMetaCancel?.[item?.id]?.catatan_cancel ||
      ''
  ).trim();

const isStatusCancelTerkait = (status) => {
  const st = normalisasiStatus(status);
  return st === 'Cancel Belum Diambil' || st === 'Cancel';
};

const evaluasiPembayaranNota = (item, petaBayar = {}) => {
  const meta = petaBayar?.[item?.id] || {};
  const biaya = Math.max(0, Number(item?.biaya ?? meta.biaya ?? 0));
  const diskon = Math.max(0, Number(item?.diskon ?? meta.diskon ?? 0));
  const dp = Math.max(0, Number(item?.dp ?? meta.dp ?? 0));
  const totalBiaya = Math.max(0, biaya - diskon);
  const statusBersih = normalisasiStatus(item?.status);

  let isLunas = false;
  if (statusBersih !== 'Cancel' && statusBersih !== 'Cancel Belum Diambil') {
    if (typeof item?.is_lunas === 'boolean') {
      isLunas = item.is_lunas;
    } else if (typeof meta.is_lunas === 'boolean') {
      isLunas = meta.is_lunas;
    } else if (biaya > 0 && dp === 0) {
      isLunas = true;
    } else if (totalBiaya > 0 && dp >= totalBiaya) {
      isLunas = true;
    } else if (statusBersih === 'Diambil' && biaya > 0) {
      isLunas = true;
    }
  }

  const pelunasanBiaya = isLunas ? 0 : Math.max(0, totalBiaya - dp);

  return {
    biaya,
    diskon,
    totalBiaya,
    dp,
    pelunasanBiaya,
    isLunas,
  };
};

const bungkusTeksCanvas = (ctx, teks, maxLebar) => {
  const kataList = String(teks || '').split(/\s+/).filter(Boolean);
  const baris = [];
  let barisSaatIni = '';

  kataList.forEach((kata) => {
    const calon = barisSaatIni ? `${barisSaatIni} ${kata}` : kata;
    if (ctx.measureText(calon).width <= maxLebar) {
      barisSaatIni = calon;
    } else {
      if (barisSaatIni) baris.push(barisSaatIni);
      barisSaatIni = kata;
    }
  });
  if (barisSaatIni) baris.push(barisSaatIni);
  return baris.length > 0 ? baris : [''];
};

const gambarStempelMerahBerbercakCanvas = (ctx, pusatX, pusatY, sudutRad = -0.21) => {
  ctx.save();
  ctx.translate(pusatX, pusatY);
  ctx.rotate(sudutRad);

  const lebar = 122;
  const tinggi = 44;
  const x0 = -lebar / 2;
  const y0 = -tinggi / 2;

  ctx.strokeStyle = 'rgba(196, 26, 44, 0.78)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x0, y0, lebar, tinggi, 6);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(185, 28, 28, 0.45)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.roundRect(x0 + 4, y0 + 4, lebar - 8, tinggi - 8, 4);
  ctx.stroke();

  ctx.fillStyle = 'rgba(190, 18, 60, 0.84)';
  ctx.font = 'bold 21px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('LUNAS', 0, 1);

  const bercak = [
    [-48, -14, 2.2, 0.45],
    [-34, 15, 1.8, 0.55],
    [-18, -17, 2.6, 0.35],
    [12, 16, 2.1, 0.5],
    [32, -15, 2.5, 0.4],
    [49, 11, 2.0, 0.55],
    [-54, 4, 1.6, 0.4],
    [54, -5, 1.7, 0.45],
    [-6, 17, 1.5, 0.35],
    [24, 17, 1.8, 0.35],
  ];

  bercak.forEach(([bx, by, r, op]) => {
    ctx.fillStyle = `rgba(185, 28, 28, ${op})`;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.fillRect(x0 + 6, -6, lebar - 12, 1.6);
  ctx.fillRect(x0 + 14, 5, lebar - 28, 1.3);

  ctx.restore();
};

const OPSI_ALASAN_CANCEL = [
  'Harga tidak cocok / pelanggan batal',
  'Sparepart kosong / inden lama',
  'Mesin mati total / kerusakan parah',
  'Pelanggan ambil unit tanpa lanjut servis',
];

export default function HomePage() {
  const [user, setUser] = useState(null);
  const [profil, setProfil] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [waktuSekarang, setWaktuSekarang] = useState(() => new Date());

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [menuAktif, setMenuAktif] = useState('servis');
  const [filterStatusPemilik, setFilterStatusPemilik] = useState('');
  const [pesanSukses, setPesanSukses] = useState('');
  const [notaDipilih, setNotaDipilih] = useState(null);
  const [petaMetaCancel, setPetaMetaCancel] = useState({});
  const [petaBayar, setPetaBayar] = useState({});
  const [riwayatPerangkat, setRiwayatPerangkat] = useState([]);
  const [statusLogPerangkat, setStatusLogPerangkat] = useState('');

  const [urlSpreadsheet, setUrlSpreadsheet] = useState(URL_SPREADSHEET_DEFAULT);
  const [daftarGidInput, setDaftarGidInput] = useState('0');
  const [dataCsvBulanan, setDataCsvBulanan] = useState([]);
  const [statusSinkronSheet, setStatusSinkronSheet] = useState('');
  const [memuatSheet, setMemuatSheet] = useState(false);
  const [bulanPresentasi, setBulanPresentasi] = useState('');
  const [previewDiagramUrl, setPreviewDiagramUrl] = useState('');

  const [prosesModalItem, setProsesModalItem] = useState(null);
  const [biayaProsesInput, setBiayaProsesInput] = useState('');
  const [dpProsesInput, setDpProsesInput] = useState('');
  const [diskonProsesInput, setDiskonProsesInput] = useState('');
  const [modalProsesInput, setModalProsesInput] = useState('');
  const [teknisiProsesInput, setTeknisiProsesInput] = useState('');

  const [cancelModalItem, setCancelModalItem] = useState(null);
  const [statusCancelTarget, setStatusCancelTarget] = useState('Cancel');
  const [alasanCancelInput, setAlasanCancelInput] = useState('');

  const [daftarServis, setDaftarServis] = useState([]);
  const [daftarMember, setDaftarMember] = useState([]);
  const [daftarKeuangan, setDaftarKeuangan] = useState([]);
  const [daftarRekapHarian, setDaftarRekapHarian] = useState([]);

  const tanggalHariIni = getTanggalLokal(waktuSekarang);
  const bulanBerjalan = getBulanLokal(waktuSekarang);
  const [bulanPantau, setBulanPantau] = useState(bulanBerjalan);
  const [bukaRiwayatBulanan, setBukaRiwayatBulanan] = useState(false);

  const [tanggalFilterServis, setTanggalFilterServis] = useState(tanggalHariIni);
  const [tampilkanSemuaTanggal, setTampilkanSemuaTanggal] = useState(false);

  const [statusAwalServis, setStatusAwalServis] = useState('Konfirmasi');
  const [biayaAwalProses, setBiayaAwalProses] = useState('');
  const [dpAwalProses, setDpAwalProses] = useState('');
  const [diskonAwalProses, setDiskonAwalProses] = useState('');
  const [modalAwalProses, setModalAwalProses] = useState('');
  const [teknisiAwalProses, setTeknisiAwalProses] = useState('');

  const [noNota, setNoNota] = useState('');
  const [adminPenerima, setAdminPenerima] = useState('');
  const [namaPelanggan, setNamaPelanggan] = useState('');
  const [noWaServis, setNoWaServis] = useState('');
  const [memberTerpilih, setMemberTerpilih] = useState('');
  const [tipeHp, setTipeHp] = useState('');
  const [keluhan, setKeluhan] = useState('');

  const [kodeMember, setKodeMember] = useState('');
  const [namaMember, setNamaMember] = useState('');
  const [noWaMember, setNoWaMember] = useState('');

  const [jenisKeuangan, setJenisKeuangan] = useState('Pemasukan');
  const [kategoriKeuangan, setKategoriKeuangan] = useState('Penjualan Aksesoris / Pos');
  const [keteranganKeuangan, setKeteranganKeuangan] = useState('');
  const [nominalKeuangan, setNominalKeuangan] = useState('');

  const [tanggalRekap, setTanggalRekap] = useState(tanggalHariIni);
  const [previewGambarUrl, setPreviewGambarUrl] = useState('');

  const [namaAksesoris, setNamaAksesoris] = useState('');
  const [jmlAksesoris, setJmlAksesoris] = useState('');
  const [hargaJualAksesoris, setHargaJualAksesoris] = useState('');
  const [modalAksesoris, setModalAksesoris] = useState('');

  const [jenisPengeluaranHarian, setJenisPengeluaranHarian] = useState('pengeluaran_toko');
  const [ketPengeluaranHarian, setKetPengeluaranHarian] = useState('');
  const [nominalPengeluaranHarian, setNominalPengeluaranHarian] = useState('');

  useEffect(() => {
    const timer = setInterval(() => {
      setWaktuSekarang(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setPetaMetaCancel(bacaMetaLokal('tfl_cancel_meta'));
    setPetaBayar(bacaMetaLokal('tfl_bayar_meta'));
    try {
      const savedSheetCfg = JSON.parse(localStorage.getItem('tfl_sheet_cfg') || '{}');
      if (savedSheetCfg.urlSpreadsheet) setUrlSpreadsheet(savedSheetCfg.urlSpreadsheet);
      if (savedSheetCfg.daftarGidInput) setDaftarGidInput(savedSheetCfg.daftarGidInput);
      if (Array.isArray(savedSheetCfg.dataCsvBulanan) && savedSheetCfg.dataCsvBulanan.length > 0) {
        setDataCsvBulanan(savedSheetCfg.dataCsvBulanan);
      }
    } catch {
      // Abaikan error storage
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(
        'tfl_sheet_cfg',
        JSON.stringify({
          urlSpreadsheet,
          daftarGidInput,
          dataCsvBulanan,
        })
      );
    } catch {
      // Abaikan jika kapasitas penyimpanan penuh
    }
  }, [urlSpreadsheet, daftarGidInput, dataCsvBulanan]);

  useEffect(() => {
    const cekSesi = async () => {
      const { data } = await supabase.auth.getSession();
      const currentUser = data?.session?.user || null;
      setUser(currentUser);
      if (currentUser) {
        const profilData = await ambilProfil(currentUser.id);
        await catatPerangkatLogin(currentUser, profilData, false);
        await muatSemuaData(profilData);
      }
      setLoadingAuth(false);
    };
    cekSesi();

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const currentUser = session?.user || null;
      setUser(currentUser);
      if (currentUser) {
        const profilData = await ambilProfil(currentUser.id);
        await muatSemuaData(profilData);
      } else {
        setProfil(null);
        setRiwayatPerangkat([]);
        setFilterStatusPemilik('');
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
    const profilFinal = data || { nama_lengkap: 'Staff Toko', role: 'kasir' };
    setProfil(profilFinal);
    return profilFinal;
  };

  const catatPerangkatLogin = async (authUser, profilData, updateLoginTime = true) => {
    if (!authUser?.id) return;
    const infoDevice = deteksiInfoPerangkat();
    const sekarangIso = new Date().toISOString();
    const roleFinal = profilData?.role || 'kasir';
    const namaFinal = profilData?.nama_lengkap || authUser.email || 'Staff Toko';

    const { data: sudahAda } = await supabase
      .from('device_login_logs')
      .select('id, login_at')
      .eq('user_id', authUser.id)
      .eq('device_label', infoDevice.deviceLabel)
      .maybeSingle();

    if (sudahAda?.id) {
      const { error } = await supabase
        .from('device_login_logs')
        .update({
          email: authUser.email || '',
          nama_login: namaFinal,
          role: roleFinal,
          user_agent: infoDevice.userAgent,
          last_active_at: sekarangIso,
          ...(updateLoginTime ? { login_at: sekarangIso } : {}),
        })
        .eq('id', sudahAda.id);

      if (error) {
        setStatusLogPerangkat(
          'Tabel device_login_logs belum dibuat atau kebijakan RLS belum dijalankan.'
        );
      } else {
        setStatusLogPerangkat('');
      }
      return;
    }

    const { error } = await supabase.from('device_login_logs').insert([
      {
        user_id: authUser.id,
        email: authUser.email || '',
        nama_login: namaFinal,
        role: roleFinal,
        device_label: infoDevice.deviceLabel,
        user_agent: infoDevice.userAgent,
        login_at: sekarangIso,
        last_active_at: sekarangIso,
      },
    ]);

    if (error) {
      setStatusLogPerangkat(
        'Tabel device_login_logs belum dibuat atau kebijakan RLS belum dijalankan.'
      );
    } else {
      setStatusLogPerangkat('');
    }
  };

  const muatSemuaData = async (profilAktif = profil) => {
    const isOwnerAktif = profilAktif?.role === 'pemilik';
    const [resServis, resMember, resKeuangan, resRekap] = await Promise.all([
      supabase.from('servis').select('*').order('created_at', { ascending: false }),
      supabase.from('vip_members').select('*').order('created_at', { ascending: false }),
      supabase.from('keuangan').select('*').order('tanggal', { ascending: false }),
      supabase.from('rekap_harian_item').select('*').order('created_at', { ascending: false }),
    ]);
    if (resServis.data) setDaftarServis(resServis.data);
    if (resMember.data) setDaftarMember(resMember.data);
    if (resKeuangan.data) setDaftarKeuangan(resKeuangan.data);
    if (resRekap.data) setDaftarRekapHarian(resRekap.data);

    if (isOwnerAktif) {
      const { data: logsData, error: logsError } = await supabase
        .from('device_login_logs')
        .select('*')
        .order('last_active_at', { ascending: false });

      if (logsError) {
        setStatusLogPerangkat(
          'Belum bisa memuat riwayat perangkat. Jalankan skrip SQL device_login_logs di Supabase.'
        );
      } else {
        setRiwayatPerangkat(logsData || []);
        setStatusLogPerangkat('');
      }
    }
  };

  const tampilkanNotif = (teks) => {
    setPesanSukses(teks);
    setTimeout(() => setPesanSukses(''), 4000);
  };

  const gabungkanBulanEksternal = (listBulanBaru, mode = 'replace') => {
    setDataCsvBulanan((prev) => {
      const peta = {};
      if (mode === 'merge') {
        prev.forEach((b) => {
          peta[b.bulan] = { ...b };
        });
      }

      listBulanBaru.forEach((itemBaru) => {
        if (!itemBaru?.bulan) return;
        if (!peta[itemBaru.bulan] || mode === 'replace') {
          peta[itemBaru.bulan] = { ...itemBaru };
        } else {
          const lama = peta[itemBaru.bulan];
          peta[itemBaru.bulan] = {
            bulan: itemBaru.bulan,
            biaya: Number(lama.biaya || 0) + Number(itemBaru.biaya || 0),
            modal: Number(lama.modal || 0) + Number(itemBaru.modal || 0),
            labaKotor: Number(lama.labaKotor || 0) + Number(itemBaru.labaKotor || 0),
            admin5: Number(lama.admin5 || 0) + Number(itemBaru.admin5 || 0),
            labaBersih: Number(lama.labaBersih || 0) + Number(itemBaru.labaBersih || 0),
            teknisi40: Number(lama.teknisi40 || 0) + Number(itemBaru.teknisi40 || 0),
            toko60: Number(lama.toko60 || 0) + Number(itemBaru.toko60 || 0),
            perbaikan: Number(lama.perbaikan || 0) + Number(itemBaru.perbaikan || 0),
            pergantian: Number(lama.pergantian || 0) + Number(itemBaru.pergantian || 0),
            sumberList: Array.from(
              new Set([...(lama.sumberList || []), ...(itemBaru.sumberList || [])])
            ),
          };
        }
      });

      return Object.values(peta).sort((a, b) => a.bulan.localeCompare(b.bulan));
    });
  };

  const tarikDataDariGoogleSheets = async () => {
    const sheetId = ekstrakSpreadsheetId(urlSpreadsheet);
    if (!sheetId) {
      setStatusSinkronSheet(
        'Link atau ID Google Spreadsheet belum valid. Pastikan link memiliki /spreadsheets/d/...'
      );
      return;
    }

    const gids = ekstrakDaftarGid(daftarGidInput, urlSpreadsheet);
    setMemuatSheet(true);
    setStatusSinkronSheet('');

    const hasilTarik = [];
    const gagalGid = [];

    for (const gid of gids) {
      const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gid}`;
      try {
        const res = await fetch(csvUrl, { cache: 'no-store' });
        if (!res.ok) {
          gagalGid.push(`GID ${gid} (HTTP ${res.status})`);
          continue;
        }
        const teksCsv = await res.text();
        if (
          teksCsv.trim().toLowerCase().startsWith('<!doctype html') ||
          teksCsv.trim().toLowerCase().startsWith('<html')
        ) {
          gagalGid.push(`GID ${gid} (Akses belum publik/Viewer atau diblokir)`);
          continue;
        }
        const parsedBulan = prosesCsvRekapanBulanan(teksCsv, `Sheet GID ${gid}`, '');
        if (parsedBulan.length === 0) {
          gagalGid.push(`GID ${gid} (Data baris rekap tidak ditemukan)`);
        } else {
          hasilTarik.push(...parsedBulan);
        }
      } catch {
        gagalGid.push(`GID ${gid} (Diblokir browser/CORS — gunakan unggah file CSV)`);
      }
    }

    if (hasilTarik.length > 0) {
      gabungkanBulanEksternal(hasilTarik, 'merge');
      setStatusSinkronSheet(
        `Berhasil memuat ${hasilTarik.length} data bulan dari Google Sheets.${
          gagalGid.length > 0 ? ` Catatan: ${gagalGid.join('; ')}.` : ''
        }`
      );
      tampilkanNotif('Data progres bulanan dari Google Sheets berhasil disinkronkan.');
    } else {
      setStatusSinkronSheet(
        `Belum bisa menarik otomatis (${
          gagalGid.join('; ') || 'akses diblokir'
        }). Anda tetap bisa mengunggah file .CSV yang sudah disimpan di tombol sebelah kanan.`
      );
    }

    setMemuatSheet(false);
  };

  const handleUploadFileCsv = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setMemuatSheet(true);
    const kumpulanBulan = [];

    for (const file of files) {
      const teks = await file.text();
      const tebakanBulan = deteksiBulanDariTeksTanggal(file.name, '');
      const parsed = prosesCsvRekapanBulanan(teks, file.name, tebakanBulan);
      kumpulanBulan.push(...parsed);
    }

    if (kumpulanBulan.length > 0) {
      gabungkanBulanEksternal(kumpulanBulan, 'merge');
      setStatusSinkronSheet(
        `Berhasil membaca ${kumpulanBulan.length} periode bulanan dari ${files.length} file CSV.`
      );
      tampilkanNotif('File CSV bulanan berhasil digabungkan ke diagram keuangan.');
    } else {
      setStatusSinkronSheet(
        'Format baris pada file CSV belum terbaca. Pastikan kolom Tanggal, Biaya, Modal, Laba Kotor, 5% Admin, Laba Bersih, Teknisi 40%, dan Toko 60% sesuai.'
      );
    }

    e.target.value = '';
    setMemuatSheet(false);
  };

  const handleKlikKartuStatusPemilik = (statusTarget) => {
    if (!isPemilik) return;
    setMenuAktif('servis');
    setFilterStatusPemilik((prev) => (prev === statusTarget ? '' : statusTarget));
  };

  const bukaNotaSaja = (item) => {
    setProsesModalItem(null);
    setCancelModalItem(null);
    setNotaDipilih(item);
  };

  const simpanMetaBayar = (servisId, detailBayar) => {
    simpanMetaLokal('tfl_bayar_meta', servisId, detailBayar);
    setPetaBayar((prev) => ({
      ...prev,
      [servisId]: {
        ...(prev[servisId] || {}),
        ...detailBayar,
      },
    }));
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setSubmitting(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      setSubmitting(false);
      setLoginError('Email atau password salah. Periksa kembali akun di Supabase.');
      return;
    }

    const loggedUser = data?.user || null;
    if (loggedUser) {
      const profilData = await ambilProfil(loggedUser.id);
      await catatPerangkatLogin(loggedUser, profilData, true);
      await muatSemuaData(profilData);
    }
    setSubmitting(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const handlePilihMember = (memberId) => {
    setMemberTerpilih(memberId);
    const ditemukan = daftarMember.find((m) => m.id === memberId);
    if (ditemukan) {
      setNamaPelanggan(kapitalkanAwalKata(ditemukan.nama));
      setNoWaServis(ditemukan.no_wa);
    }
  };

  const handleTambahServis = async (e) => {
    e.preventDefault();
    if (!adminPenerima.trim() || !namaPelanggan || !noWaServis || !tipeHp || !keluhan) return;
    setSubmitting(true);

    const notaOtomatis =
      noNota.trim() || `TF-${Math.floor(100000 + Math.random() * 900000)}`;
    const namaAdminFinal = kapitalkanAwalKata(adminPenerima.trim());
    const namaPelangganFinal = kapitalkanAwalKata(namaPelanggan.trim());
    const tipeHpFinal = kapitalkanAwalKata(tipeHp.trim());
    const keluhanFinal = kapitalkanAwalKata(keluhan.trim());
    const isLangsungProses = statusAwalServis === 'Proses';
    const biayaAwalAngka = isLangsungProses ? Math.max(0, Number(biayaAwalProses || 0)) : 0;
    const dpAwalAngka = isLangsungProses ? Math.max(0, Number(dpAwalProses || 0)) : 0;
    const diskonAwalAngka = isLangsungProses ? Math.max(0, Number(diskonAwalProses || 0)) : 0;
    const modalAwalAngka = isLangsungProses ? Math.max(0, Number(modalAwalProses || 0)) : 0;
    const teknisiAwalFinal = isLangsungProses
      ? kapitalkanAwalKata(teknisiAwalProses.trim()) || '-'
      : null;

    const totalBiayaAwal = Math.max(0, biayaAwalAngka - diskonAwalAngka);
    const isLunasAwal =
      isLangsungProses &&
      biayaAwalAngka > 0 &&
      (dpAwalAngka === 0 || dpAwalAngka >= totalBiayaAwal);

    const payloadInsert = {
      no_nota: notaOtomatis,
      nama_pelanggan: namaPelangganFinal,
      no_wa: noWaServis.trim(),
      member_id: memberTerpilih || null,
      tipe_hp: tipeHpFinal,
      keluhan: keluhanFinal,
      admin_penerima: namaAdminFinal,
      status: isLangsungProses ? 'Proses' : 'Konfirmasi',
      biaya: biayaAwalAngka,
      dp: dpAwalAngka,
      diskon: diskonAwalAngka,
      is_lunas: isLunasAwal,
      modal: modalAwalAngka,
      teknisi: teknisiAwalFinal,
    };

    let { data: servisBaru, error } = await supabase
      .from('servis')
      .insert([payloadInsert])
      .select()
      .single();

    if (error) {
      const fallbackRes = await supabase
        .from('servis')
        .insert([
          {
            no_nota: notaOtomatis,
            nama_pelanggan: namaPelangganFinal,
            no_wa: noWaServis.trim(),
            member_id: memberTerpilih || null,
            tipe_hp: tipeHpFinal,
            keluhan: keluhanFinal,
            admin_penerima: namaAdminFinal,
            status: isLangsungProses ? 'Proses' : 'Konfirmasi',
            biaya: biayaAwalAngka,
            modal: modalAwalAngka,
            teknisi: teknisiAwalFinal,
          },
        ])
        .select()
        .single();
      servisBaru = fallbackRes.data;
      error = fallbackRes.error;
    }

    if (!error && servisBaru) {
      simpanMetaBayar(servisBaru.id, {
        biaya: biayaAwalAngka,
        dp: dpAwalAngka,
        diskon: diskonAwalAngka,
        is_lunas: isLunasAwal,
      });

      const nominalKasMasuk = isLangsungProses
        ? dpAwalAngka > 0
          ? dpAwalAngka
          : totalBiayaAwal
        : 0;

      if (nominalKasMasuk > 0) {
        await supabase.from('keuangan').insert([
          {
            jenis: 'Pemasukan',
            kategori: 'Servis HP',
            keterangan: `Nota ${notaOtomatis} (${
              dpAwalAngka > 0 && !isLunasAwal ? 'DP' : 'Pembayaran'
            }) - ${tipeHpFinal} (${namaPelangganFinal})`,
            nominal: nominalKasMasuk,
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
              ...(isLangsungProses && totalBiayaAwal > 0
                ? { total_transaksi: Number(m.total_transaksi || 0) + totalBiayaAwal }
                : {}),
            })
            .eq('id', m.id);
        }
      }

      setNoNota('');
      setAdminPenerima('');
      setNamaPelanggan('');
      setNoWaServis('');
      setMemberTerpilih('');
      setTipeHp('');
      setKeluhan('');
      setStatusAwalServis('Konfirmasi');
      setBiayaAwalProses('');
      setDpAwalProses('');
      setDiskonAwalProses('');
      setModalAwalProses('');
      setTeknisiAwalProses('');
      await muatSemuaData();
      bukaNotaSaja({
        ...servisBaru,
        dp: dpAwalAngka,
        diskon: diskonAwalAngka,
        is_lunas: isLunasAwal,
      });
      tampilkanNotif(
        isLangsungProses
          ? `Nota ${notaOtomatis} langsung berstatus "Proses" (${
              isLunasAwal ? 'LUNAS' : `DP ${formatRupiah(dpAwalAngka)}`
            }). Nota siap dikirim/dicetak.`
          : `Servis ${notaOtomatis} tersimpan. Nota langsung ditampilkan.`
      );
    }
    setSubmitting(false);
  };

  const terapkanStatusCancel = async (item, statusTarget, alasanFinal, waktuCancel) => {
    const statusBersih = normalisasiStatus(statusTarget);
    const alasanBersih = kapitalkanAwalKata(String(alasanFinal || '').trim());
    const cancelAtFinal =
      statusBersih === 'Cancel'
        ? waktuCancel ||
          item?.cancel_at ||
          petaMetaCancel?.[item?.id]?.cancel_at ||
          new Date().toISOString()
        : item?.cancel_at || petaMetaCancel?.[item?.id]?.cancel_at || null;

    simpanMetaLokal('tfl_cancel_meta', item.id, {
      ...(cancelAtFinal ? { cancel_at: cancelAtFinal } : {}),
      catatan_cancel: alasanBersih,
    });
    setPetaMetaCancel((prev) => ({
      ...prev,
      [item.id]: {
        ...(prev[item.id] || {}),
        ...(cancelAtFinal ? { cancel_at: cancelAtFinal } : {}),
        catatan_cancel: alasanBersih,
      },
    }));

    const payloadUtama = {
      status: statusBersih,
      catatan_cancel: alasanBersih,
      is_lunas: false,
      ...(statusBersih === 'Cancel' ? { cancel_at: cancelAtFinal } : {}),
    };

    const { error } = await supabase
      .from('servis')
      .update(payloadUtama)
      .eq('id', item.id);

    if (error) {
      await supabase
        .from('servis')
        .update({ status: statusBersih })
        .eq('id', item.id);
    }

    const itemDiperbarui = {
      ...item,
      status: statusBersih,
      catatan_cancel: alasanBersih,
      is_lunas: false,
      ...(statusBersih === 'Cancel' ? { cancel_at: cancelAtFinal } : {}),
    };

    setDaftarServis((prev) =>
      prev.map((row) => (row.id === item.id ? itemDiperbarui : row))
    );

    if (notaDipilih?.id === item.id) {
      setNotaDipilih(itemDiperbarui);
    }

    await muatSemuaData();
    return { statusBersih, alasanBersih, cancelAtFinal };
  };

  const handleUbahStatusServis = async (item, statusBaru) => {
    const statusBersih = normalisasiStatus(statusBaru);
    const statusSaatIni = normalisasiStatus(item.status);
    const infoBayarSaatIni = evaluasiPembayaranNota(item, petaBayar);

    if (statusBersih === 'Proses') {
      setProsesModalItem(item);
      setBiayaProsesInput(infoBayarSaatIni.biaya ? String(infoBayarSaatIni.biaya) : '');
      setDpProsesInput(infoBayarSaatIni.dp ? String(infoBayarSaatIni.dp) : '');
      setDiskonProsesInput(infoBayarSaatIni.diskon ? String(infoBayarSaatIni.diskon) : '');
      setModalProsesInput(item.modal ? String(Number(item.modal)) : '');
      setTeknisiProsesInput(kapitalkanAwalKata(item.teknisi || ''));
      return;
    }

    if (statusBersih === 'Cancel Belum Diambil' || statusBersih === 'Cancel') {
      const alasanTersimpan = kapitalkanAwalKata(getAlasanEfektifCancel(item, petaMetaCancel));

      if (
        statusSaatIni === 'Cancel Belum Diambil' &&
        statusBersih === 'Cancel' &&
        alasanTersimpan
      ) {
        setSubmitting(true);
        const { cancelAtFinal } = await terapkanStatusCancel(
          item,
          'Cancel',
          alasanTersimpan,
          new Date().toISOString()
        );
        setSubmitting(false);
        tampilkanNotif(
          `Nota ${item.no_nota} diubah ke "Cancel" (Tanggal ${getTanggalLokal(
            cancelAtFinal
          )}) dengan catatan yang sama: "${alasanTersimpan}".`
        );
        return;
      }

      setCancelModalItem(item);
      setStatusCancelTarget(statusBersih);
      setAlasanCancelInput(alasanTersimpan);
      return;
    }

    const lunasOtomatis =
      statusBersih === 'Diambil' && infoBayarSaatIni.biaya > 0 ? true : infoBayarSaatIni.isLunas;

    const { error } = await supabase
      .from('servis')
      .update({ status: statusBersih, cancel_at: null, is_lunas: lunasOtomatis })
      .eq('id', item.id);

    if (error) {
      const retry = await supabase
        .from('servis')
        .update({ status: statusBersih })
        .eq('id', item.id);
      if (retry.error) {
        tampilkanNotif(`Gagal mengubah status ke "${statusBersih}": ${retry.error.message}`);
        return;
      }
    }

    simpanMetaBayar(item.id, { is_lunas: lunasOtomatis });

    const itemDiperbarui = {
      ...item,
      status: statusBersih,
      cancel_at: null,
      is_lunas: lunasOtomatis,
    };

    setDaftarServis((prev) =>
      prev.map((row) => (row.id === item.id ? itemDiperbarui : row))
    );

    if (notaDipilih?.id === item.id) {
      setNotaDipilih(itemDiperbarui);
    }

    await muatSemuaData();
    tampilkanNotif(`Status nota ${item.no_nota} diubah menjadi "${statusBersih}".`);
  };

  const handleSimpanKonfirmasiCancel = async (e) => {
    e.preventDefault();
    if (!cancelModalItem) return;

    const alasanBersih = kapitalkanAwalKata(alasanCancelInput.trim());
    if (!alasanBersih) return;

    setSubmitting(true);
    const waktuKlikCancel =
      statusCancelTarget === 'Cancel' ? new Date().toISOString() : null;

    const { statusBersih, cancelAtFinal } = await terapkanStatusCancel(
      cancelModalItem,
      statusCancelTarget,
      alasanBersih,
      waktuKlikCancel
    );

    setSubmitting(false);
    setCancelModalItem(null);
    setAlasanCancelInput('');
    tampilkanNotif(
      statusBersih === 'Cancel'
        ? `Nota ${cancelModalItem.no_nota} berstatus "Cancel" (${getTanggalLokal(
            cancelAtFinal
          )}) — Catatan: ${alasanBersih}.`
        : `Nota ${cancelModalItem.no_nota} berstatus "Cancel Belum Diambil" — Catatan: ${alasanBersih}.`
    );
  };

  const handleSimpanKonfirmasiProses = async (e) => {
    e.preventDefault();
    if (!prosesModalItem) return;
    setSubmitting(true);

    const biayaDeal = Math.max(0, Number(biayaProsesInput || 0));
    const dpAngka = Math.max(0, Number(dpProsesInput || 0));
    const diskonAngka = Math.max(0, Number(diskonProsesInput || 0));
    const modalSparepart = Math.max(0, Number(modalProsesInput || 0));
    const teknisiFinal = kapitalkanAwalKata(teknisiProsesInput.trim()) || '-';

    const totalBiayaSetelahDiskon = Math.max(0, biayaDeal - diskonAngka);
    const statusLunasBaru =
      biayaDeal > 0 && (dpAngka === 0 || dpAngka >= totalBiayaSetelahDiskon);

    const payloadProses = {
      status: 'Proses',
      biaya: biayaDeal,
      dp: dpAngka,
      diskon: diskonAngka,
      is_lunas: statusLunasBaru,
      modal: modalSparepart,
      teknisi: teknisiFinal,
      cancel_at: null,
    };

    let { error } = await supabase
      .from('servis')
      .update(payloadProses)
      .eq('id', prosesModalItem.id);

    if (error) {
      const retry = await supabase
        .from('servis')
        .update({
          status: 'Proses',
          biaya: biayaDeal,
          modal: modalSparepart,
          teknisi: teknisiFinal,
        })
        .eq('id', prosesModalItem.id);
      error = retry.error;
    }

    if (!error) {
      simpanMetaBayar(prosesModalItem.id, {
        biaya: biayaDeal,
        dp: dpAngka,
        diskon: diskonAngka,
        is_lunas: statusLunasBaru,
      });

      const sudahAdaKas = daftarKeuangan.some(
        (k) => k.servis_id === prosesModalItem.id && k.kategori === 'Servis HP'
      );
      const nominalMasukKas = dpAngka > 0 ? dpAngka : totalBiayaSetelahDiskon;

      if (nominalMasukKas > 0 && !sudahAdaKas) {
        await supabase.from('keuangan').insert([
          {
            jenis: 'Pemasukan',
            kategori: 'Servis HP',
            keterangan: `Nota ${prosesModalItem.no_nota} (${
              dpAngka > 0 && !statusLunasBaru ? 'DP' : 'Lunas'
            }) - ${prosesModalItem.tipe_hp} (${prosesModalItem.nama_pelanggan})`,
            nominal: nominalMasukKas,
            servis_id: prosesModalItem.id,
          },
        ]);
      }

      if (prosesModalItem.member_id && totalBiayaSetelahDiskon > 0) {
        const m = daftarMember.find((item) => item.id === prosesModalItem.member_id);
        if (m) {
          await supabase
            .from('vip_members')
            .update({
              total_transaksi: Number(m.total_transaksi || 0) + totalBiayaSetelahDiskon,
            })
            .eq('id', m.id);
        }
      }

      await muatSemuaData();
      const itemProsesBaru = {
        ...prosesModalItem,
        status: 'Proses',
        biaya: biayaDeal,
        dp: dpAngka,
        diskon: diskonAngka,
        is_lunas: statusLunasBaru,
        modal: modalSparepart,
        teknisi: teknisiFinal,
      };
      if (notaDipilih?.id === prosesModalItem.id) {
        setNotaDipilih(itemProsesBaru);
      }
      tampilkanNotif(
        `Nota ${prosesModalItem.no_nota} masuk "Proses" (${
          statusLunasBaru
            ? 'LUNAS'
            : `DP ${formatRupiah(dpAngka)} • Sisa ${formatRupiah(
                Math.max(0, totalBiayaSetelahDiskon - dpAngka)
              )}`
        }).`
      );
      setProsesModalItem(null);
    }
    setSubmitting(false);
  };

  const handleToggleLunasNota = async (item) => {
    if (!item) return;
    const bayarInfo = evaluasiPembayaranNota(item, petaBayar);
    const statusLunasBaru = !bayarInfo.isLunas;

    await supabase
      .from('servis')
      .update({ is_lunas: statusLunasBaru })
      .eq('id', item.id);

    simpanMetaBayar(item.id, {
      biaya: bayarInfo.biaya,
      dp: bayarInfo.dp,
      diskon: bayarInfo.diskon,
      is_lunas: statusLunasBaru,
    });

    const itemDiperbarui = {
      ...item,
      is_lunas: statusLunasBaru,
    };

    setDaftarServis((prev) =>
      prev.map((row) => (row.id === item.id ? itemDiperbarui : row))
    );
    setNotaDipilih(itemDiperbarui);
    await muatSemuaData();
    tampilkanNotif(
      statusLunasBaru
        ? `Nota ${item.no_nota} ditandai LUNAS.`
        : `Status LUNAS pada nota ${item.no_nota} dibatalkan.`
    );
  };

  const handleUpdateModalServis = async (item, modalBaru) => {
    const nilaiModal = Math.max(0, Number(hanyaAngka(modalBaru) || 0));
    await supabase.from('servis').update({ modal: nilaiModal }).eq('id', item.id);
    await muatSemuaData();
    tampilkanNotif(`Modal nota ${item.no_nota} diperbarui ke ${formatRupiah(nilaiModal)}.`);
  };

  const handleTambahAksesorisHarian = async (e) => {
    e.preventDefault();
    if (!namaAksesoris.trim()) return;
    setSubmitting(true);

    const jml = Math.max(1, Number(jmlAksesoris || 1));
    const hargaJual = Number(hargaJualAksesoris || 0);
    const modalItem = Number(modalAksesoris || 0);

    const { error } = await supabase.from('rekap_harian_item').insert([
      {
        tanggal: tanggalRekap,
        bagian: 'aksesoris',
        nama_atau_keterangan: kapitalkanAwalKata(namaAksesoris.trim()),
        jumlah: jml,
        harga_jual: hargaJual,
        modal: modalItem,
      },
    ]);

    if (!error) {
      setNamaAksesoris('');
      setJmlAksesoris('');
      setHargaJualAksesoris('');
      setModalAksesoris('');
      await muatSemuaData();
      tampilkanNotif('Penjualan aksesoris harian tersimpan.');
    }
    setSubmitting(false);
  };

  const handleTambahPengeluaranHarian = async (e) => {
    e.preventDefault();
    const nominal = Number(nominalPengeluaranHarian || 0);
    if (!ketPengeluaranHarian.trim() || nominal <= 0) return;
    setSubmitting(true);

    const { error } = await supabase.from('rekap_harian_item').insert([
      {
        tanggal: tanggalRekap,
        bagian: jenisPengeluaranHarian,
        nama_atau_keterangan: kapitalkanAwalKata(ketPengeluaranHarian.trim()),
        jumlah: 1,
        harga_jual: 0,
        modal: nominal,
      },
    ]);

    if (!error) {
      setKetPengeluaranHarian('');
      setNominalPengeluaranHarian('');
      await muatSemuaData();
      tampilkanNotif(
        jenisPengeluaranHarian === 'pengeluaran_toko'
          ? 'Pengeluaran toko harian tersimpan.'
          : 'Pengeluaran teknisi harian tersimpan.'
      );
    }
    setSubmitting(false);
  };

  const buatGambarFotoNota = (item) => {
    if (typeof document === 'undefined' || !item) return null;
    const catatanCancel = isStatusCancelTerkait(item.status)
      ? getAlasanEfektifCancel(item, petaMetaCancel)
      : '';
    const bayarInfo = evaluasiPembayaranNota(item, petaBayar);

    const barisInfo = [
      ['No. Nota', item.no_nota || '-'],
      ['Tanggal', formatTanggal(item.created_at)],
      ['Admin', item.admin_penerima || '-'],
      ['Pelanggan', item.nama_pelanggan || '-'],
      ['No. WA', item.no_wa || '-'],
      ['Tipe HP', item.tipe_hp || '-'],
      ['Status', normalisasiStatus(item.status)],
      ...(item.teknisi ? [['Teknisi', item.teknisi]] : []),
    ];

    const canvas = document.createElement('canvas');
    canvas.width = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.font = '11px sans-serif';
    const barisAlamat = bungkusTeksCanvas(ctx, IDENTITAS_TOKO.alamat, canvas.width - 56);
    const lebarKeluhan = bayarInfo.isLunas ? canvas.width - 220 : canvas.width - 64;
    const barisKeluhan = bungkusTeksCanvas(ctx, item.keluhan || '-', lebarKeluhan);
    const tinggiBlokKeluhan = Math.max(54, barisKeluhan.length * 20 + 24);

    const yAwalAlamat = 88;
    const tinggiBarisAlamat = 16;
    const ySetelahAlamat = yAwalAlamat + barisAlamat.length * tinggiBarisAlamat;
    const yBarisPatokanWa = ySetelahAlamat + 4;
    const tinggiHeader = yBarisPatokanWa + 22;

    const tinggi =
      tinggiHeader +
      28 +
      barisInfo.length * 28 +
      tinggiBlokKeluhan +
      (catatanCancel ? 60 : 0) +
      195;

    canvas.height = tinggi;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, tinggiHeader);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(IDENTITAS_TOKO.nama, canvas.width / 2, 30);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 12px sans-serif';
    ctx.fillText(IDENTITAS_TOKO.subjudul1, canvas.width / 2, 50);

    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(IDENTITAS_TOKO.subjudul2, canvas.width / 2, 68);

    let yHeader = yAwalAlamat;
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '11px sans-serif';
    barisAlamat.forEach((baris) => {
      ctx.fillText(baris, canvas.width / 2, yHeader);
      yHeader += tinggiBarisAlamat;
    });

    const fontPatokan = '11px sans-serif';
    const fontWa = 'bold 11px sans-serif';
    const spasiAntar = 12;

    ctx.font = fontPatokan;
    const lebarPatokan = ctx.measureText(IDENTITAS_TOKO.patokan).width;
    ctx.font = fontWa;
    const lebarWa = ctx.measureText(IDENTITAS_TOKO.wa).width;

    const lebarGabungan = lebarPatokan + spasiAntar + lebarWa;
    const xMulaiGabungan = Math.max(20, (canvas.width - lebarGabungan) / 2);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#cbd5e1';
    ctx.font = fontPatokan;
    ctx.fillText(IDENTITAS_TOKO.patokan, xMulaiGabungan, yBarisPatokanWa);

    ctx.fillStyle = '#34d399';
    ctx.font = fontWa;
    ctx.fillText(IDENTITAS_TOKO.wa, xMulaiGabungan + lebarPatokan + spasiAntar, yBarisPatokanWa);

    let y = tinggiHeader + 28;
    ctx.textAlign = 'left';

    barisInfo.forEach(([label, nilai]) => {
      ctx.fillStyle = '#64748b';
      ctx.font = '600 13px sans-serif';
      ctx.fillText(label, 32, y);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(String(nilai), canvas.width - 32, y);
      ctx.textAlign = 'left';

      y += 28;
    });

    ctx.strokeStyle = '#cbd5e1';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(32, y - 6);
    ctx.lineTo(canvas.width - 32, y - 6);
    ctx.stroke();
    ctx.setLineDash([]);

    const yAwalKeluhan = y + 14;
    ctx.fillStyle = '#64748b';
    ctx.font = '600 12px sans-serif';
    ctx.fillText('Keluhan / Kerusakan:', 32, yAwalKeluhan);

    let yTeksKeluhan = yAwalKeluhan + 20;
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 14px sans-serif';
    barisKeluhan.forEach((baris) => {
      ctx.fillText(baris, 32, yTeksKeluhan);
      yTeksKeluhan += 20;
    });

    if (bayarInfo.isLunas) {
      gambarStempelMerahBerbercakCanvas(
        ctx,
        canvas.width - 102,
        yAwalKeluhan + tinggiBlokKeluhan / 2 - 4,
        -0.21
      );
    }

    y = yAwalKeluhan + tinggiBlokKeluhan - 4;

    if (catatanCancel) {
      y += 4;
      ctx.fillStyle = '#fff1f2';
      ctx.fillRect(32, y - 10, canvas.width - 64, 42);
      ctx.fillStyle = '#be123c';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(`Catatan Cancel: ${catatanCancel.slice(0, 48)}`, 42, y + 14);
      y += 46;
    }

    ctx.strokeStyle = '#cbd5e1';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(32, y);
    ctx.lineTo(canvas.width - 32, y);
    ctx.stroke();
    ctx.setLineDash([]);

    y += 22;

    const rincianBawah = [
      ['Biaya', formatRupiah(bayarInfo.biaya), false],
      ['Diskon', `-${formatRupiah(bayarInfo.diskon)}`, false],
      ['Total Biaya', formatRupiah(bayarInfo.totalBiaya), true],
      ['DP', formatRupiah(bayarInfo.dp), false],
      [
        'Pelunasan Biaya',
        bayarInfo.isLunas ? 'Rp 0 (LUNAS)' : formatRupiah(bayarInfo.pelunasanBiaya),
        true,
      ],
    ];

    rincianBawah.forEach(([label, nilai, tebal]) => {
      ctx.fillStyle = tebal ? '#0f172a' : '#475569';
      ctx.font = tebal ? 'bold 14px sans-serif' : '600 13px sans-serif';
      ctx.fillText(label, 32, y);

      ctx.fillStyle =
        label === 'Pelunasan Biaya' && bayarInfo.isLunas ? '#be123c' : '#0f172a';
      ctx.font = tebal ? 'bold 15px sans-serif' : 'bold 13px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(nilai, canvas.width - 32, y);
      ctx.textAlign = 'left';

      y += tebal ? 28 : 25;
    });

    y += 14;
    ctx.fillStyle = '#64748b';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Simpan nota ini sebagai bukti pengambilan unit.', canvas.width / 2, y);
    ctx.fillText('Terima kasih atas kepercayaan Anda.', canvas.width / 2, y + 18);

    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `nota-${item.no_nota || 'servis'}.png`;
    link.click();
    return dataUrl;
  };

  const buatCaptionKonfirmasiNota = (item) => {
    const statusBersih = normalisasiStatus(item?.status);
    const bayarInfo = evaluasiPembayaranNota(item, petaBayar);
    const catatanCancel = isStatusCancelTerkait(statusBersih)
      ? getAlasanEfektifCancel(item, petaMetaCancel)
      : '';

    const barisPembayaran = [];
    if (bayarInfo.biaya > 0) {
      barisPembayaran.push(`- Biaya: *${formatRupiah(bayarInfo.biaya)}*`);
      if (bayarInfo.diskon > 0) {
        barisPembayaran.push(`- Diskon: *-${formatRupiah(bayarInfo.diskon)}*`);
      }
      barisPembayaran.push(`- Total Biaya: *${formatRupiah(bayarInfo.totalBiaya)}*`);
      barisPembayaran.push(`- DP: *${formatRupiah(bayarInfo.dp)}*`);
      barisPembayaran.push(
        `- Pelunasan Biaya: *${
          bayarInfo.isLunas
            ? 'LUNAS'
            : formatRupiah(bayarInfo.pelunasanBiaya)
        }*`
      );
    }
    if (catatanCancel) {
      barisPembayaran.push(`- Catatan: *${catatanCancel}*`);
    }

    return [
      `Halo Kak *${item?.nama_pelanggan || 'Kakak'}*!`,
      ``,
      `Terima kasih telah mempercayakan unit *${item?.tipe_hp || 'HP Kakak'}* di *${IDENTITAS_TOKO.nama}* (${IDENTITAS_TOKO.subjudul2}). Berikut rincian nota servis Kakak:`,
      ``,
      `- No. Nota: *${item?.no_nota || '-'}*`,
      `- Tipe HP: *${item?.tipe_hp || '-'}*`,
      `- Keluhan: *${item?.keluhan || '-'}*`,
      `- Status Unit: *${statusBersih}*`,
      ...barisPembayaran,
      ``,
      `Foto struk nota telah kami lampirkan/unduh sebagai bukti penerimaan unit.`,
      `Mohon konfirmasinya ya Kak. Terima kasih!`,
    ].join('\n');
  };

  const kirimFotoNotaDanCaptionWA = async (item) => {
    if (!item) return;
    buatGambarFotoNota(item);
    const caption = buatCaptionKonfirmasiNota(item);
    const nomor = formatWA(item.no_wa);

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(caption);
      } catch {
        // Abaikan jika izin clipboard diblokir browser
      }
    }

    setNotaDipilih(null);
    window.open(
      `https://wa.me/${nomor}?text=${encodeURIComponent(caption)}`,
      '_blank'
    );
    tampilkanNotif(
      `Foto nota ${item.no_nota} diunduh & caption disalin — WhatsApp Web dibuka.`
    );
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
        nama: kapitalkanAwalKata(namaMember.trim()),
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
        kategori: kapitalkanAwalKata(kategoriKeuangan.trim()) || 'Umum',
        keterangan: kapitalkanAwalKata(keteranganKeuangan.trim()),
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
            <p className="text-xs font-semibold text-blue-700 mt-1.5 tabular-nums">
              {formatHariTanggalJamRealtime(waktuSekarang)}
            </p>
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

  const jumlahKonfirmasi = daftarServis.filter(
    (s) => normalisasiStatus(s.status) === 'Konfirmasi'
  ).length;
  const jumlahProses = daftarServis.filter(
    (s) => normalisasiStatus(s.status) === 'Proses'
  ).length;
  const jumlahSelesai = daftarServis.filter(
    (s) => normalisasiStatus(s.status) === 'Selesai'
  ).length;
  const jumlahCancelBelumDiambil = daftarServis.filter(
    (s) => normalisasiStatus(s.status) === 'Cancel Belum Diambil'
  ).length;

  const bulanLalu = getBulanSebelumnya(bulanPantau);

  const jumlahDiambilBulanDipilih = daftarServis.filter(
    (s) =>
      normalisasiStatus(s.status) === 'Diambil' &&
      getBulanLokal(s.created_at) === bulanPantau
  ).length;
  const jumlahCancelBulanDipilih = daftarServis.filter(
    (s) =>
      normalisasiStatus(s.status) === 'Cancel' &&
      getBulanLokal(getTanggalEfektifCancel(s, petaMetaCancel)) === bulanPantau
  ).length;

  const jumlahDiambilBulanLalu = daftarServis.filter(
    (s) =>
      normalisasiStatus(s.status) === 'Diambil' &&
      getBulanLokal(s.created_at) === bulanLalu
  ).length;
  const jumlahCancelBulanLalu = daftarServis.filter(
    (s) =>
      normalisasiStatus(s.status) === 'Cancel' &&
      getBulanLokal(getTanggalEfektifCancel(s, petaMetaCancel)) === bulanLalu
  ).length;

  const selisihDiambil = jumlahDiambilBulanDipilih - jumlahDiambilBulanLalu;
  const selisihCancel = jumlahCancelBulanDipilih - jumlahCancelBulanLalu;

  const jumlahHpMasukBulanIni = daftarServis.filter(
    (s) => getBulanLokal(s.created_at) === bulanPantau
  ).length;
  const jumlahHpKeluarBulanIni = jumlahDiambilBulanDipilih + jumlahCancelBulanDipilih;

  const petaBulanan = {};
  daftarServis.forEach((s) => {
    const st = normalisasiStatus(s.status);
    if (st !== 'Diambil' && st !== 'Cancel') return;
    const bln =
      st === 'Cancel'
        ? getBulanLokal(getTanggalEfektifCancel(s, petaMetaCancel))
        : getBulanLokal(s.created_at);
    if (!bln) return;
    if (!petaBulanan[bln]) {
      petaBulanan[bln] = { bulan: bln, diambil: 0, cancel: 0 };
    }
    if (st === 'Diambil') petaBulanan[bln].diambil += 1;
    if (st === 'Cancel') petaBulanan[bln].cancel += 1;
  });

  if (!petaBulanan[bulanBerjalan]) {
    petaBulanan[bulanBerjalan] = { bulan: bulanBerjalan, diambil: 0, cancel: 0 };
  }

  const rekapPerBulan = Object.values(petaBulanan).sort((a, b) =>
    b.bulan.localeCompare(a.bulan)
  );

  const filterStatusAktif = isPemilik ? filterStatusPemilik : '';

  const servisTersaring = daftarServis.filter((s) => {
    const st = normalisasiStatus(s.status);

    if (filterStatusAktif) {
      if (st !== filterStatusAktif) return false;
      if (filterStatusAktif === 'Diambil') {
        return getBulanLokal(s.created_at) === bulanPantau;
      }
      if (filterStatusAktif === 'Cancel') {
        return getBulanLokal(getTanggalEfektifCancel(s, petaMetaCancel)) === bulanPantau;
      }
      return true;
    }

    if (tampilkanSemuaTanggal) return true;
    if (st === 'Cancel') {
      return getTanggalEfektifCancel(s, petaMetaCancel) === tanggalFilterServis;
    }
    const isDiKonter =
      st === 'Konfirmasi' ||
      st === 'Proses' ||
      st === 'Selesai' ||
      st === 'Cancel Belum Diambil';
    if (isDiKonter) return true;
    return getTanggalLokal(s.created_at) === tanggalFilterServis;
  });

  const daftarServisTerurut = [...servisTersaring].sort(bandingkanUrutanServis);

  const petaKelompokTanggal = {};
  daftarServisTerurut.forEach((item) => {
    const tglMasuk = getTanggalLokal(item.created_at) || 'tanpa-tanggal';
    if (!petaKelompokTanggal[tglMasuk]) {
      petaKelompokTanggal[tglMasuk] = {
        tanggal: tglMasuk,
        items: [],
      };
    }
    petaKelompokTanggal[tglMasuk].items.push(item);
  });

  const kelompokServisPerTanggal = Object.values(petaKelompokTanggal).sort((a, b) =>
    b.tanggal.localeCompare(a.tanggal)
  );

  // Agregasi progres bulanan dari Supabase + Google Sheets / CSV
  const petaProgresBulanan = {};

  dataCsvBulanan.forEach((itemSheet) => {
    if (!itemSheet?.bulan) return;
    petaProgresBulanan[itemSheet.bulan] = {
      bulan: itemSheet.bulan,
      biaya: Number(itemSheet.biaya || 0),
      modal: Number(itemSheet.modal || 0),
      labaKotor: Number(itemSheet.labaKotor || 0),
      admin5: Number(itemSheet.admin5 || 0),
      labaBersih: Number(itemSheet.labaBersih || 0),
      teknisi40: Number(itemSheet.teknisi40 || 0),
      toko60: Number(itemSheet.toko60 || 0),
      perbaikan: Number(itemSheet.perbaikan || 0),
      pergantian: Number(itemSheet.pergantian || 0),
      sumberList: [...(itemSheet.sumberList || ['Google Sheet'])],
    };
  });

  daftarServis.forEach((s) => {
    if (normalisasiStatus(s.status) !== 'Diambil') return;
    const bln = getBulanLokal(s.created_at);
    if (!bln) return;
    const infoBayar = evaluasiPembayaranNota(s, petaBayar);
    const bh = hitungBagiHasilServis(infoBayar.biaya, s.modal, infoBayar.diskon);

    if (!petaProgresBulanan[bln]) {
      petaProgresBulanan[bln] = {
        bulan: bln,
        biaya: 0,
        modal: 0,
        labaKotor: 0,
        admin5: 0,
        labaBersih: 0,
        teknisi40: 0,
        toko60: 0,
        perbaikan: 0,
        pergantian: 0,
        sumberList: ['Aplikasi (Diambil)'],
      };
    }

    petaProgresBulanan[bln].biaya += bh.biaya;
    petaProgresBulanan[bln].modal += bh.modal;
    petaProgresBulanan[bln].labaKotor += bh.labaKotor;
    petaProgresBulanan[bln].admin5 += bh.admin5;
    petaProgresBulanan[bln].labaBersih += bh.labaBersih;
    petaProgresBulanan[bln].teknisi40 += bh.teknisi40;
    petaProgresBulanan[bln].toko60 += bh.toko60;
    petaProgresBulanan[bln].perbaikan += 1;

    if (!petaProgresBulanan[bln].sumberList.includes('Aplikasi (Diambil)')) {
      petaProgresBulanan[bln].sumberList.push('Aplikasi (Diambil)');
    }
  });

  const daftarProgresBulanan = Object.values(petaProgresBulanan).sort((a, b) =>
    a.bulan.localeCompare(b.bulan)
  );

  const bulanAktifPresentasi =
    bulanPresentasi && petaProgresBulanan[bulanPresentasi]
      ? bulanPresentasi
      : daftarProgresBulanan[daftarProgresBulanan.length - 1]?.bulan || bulanBerjalan;

  const dataBulanPresentasi = petaProgresBulanan[bulanAktifPresentasi] || {
    bulan: bulanAktifPresentasi,
    biaya: 0,
    modal: 0,
    labaKotor: 0,
    admin5: 0,
    labaBersih: 0,
    teknisi40: 0,
    toko60: 0,
    perbaikan: 0,
    pergantian: 0,
    sumberList: ['Belum ada data'],
  };

  const bulanSebelumPresentasi = getBulanSebelumnya(bulanAktifPresentasi);
  const dataBulanSebelumPresentasi = petaProgresBulanan[bulanSebelumPresentasi] || null;
  const selisihBiayaPresentasi =
    Number(dataBulanPresentasi.biaya || 0) - Number(dataBulanSebelumPresentasi?.biaya || 0);
  const selisihTokoPresentasi =
    Number(dataBulanPresentasi.toko60 || 0) - Number(dataBulanSebelumPresentasi?.toko60 || 0);

  const nilaiMaksimalGrafik = Math.max(
    1,
    ...daftarProgresBulanan.map((b) =>
      Math.max(Number(b.biaya || 0), Number(b.labaBersih || 0), Number(b.toko60 || 0))
    )
  );

  const buatGambarDiagramPresentasi = () => {
    if (typeof document === 'undefined') return;
    const itemsGrafik = daftarProgresBulanan.slice(-8);
    const canvas = document.createElement('canvas');
    canvas.width = 920;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(24, 24, canvas.width - 48, canvas.height - 48, 16);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('PROGRES KEUANGAN BULANAN — TOOLUNGAGUNG FLASHER', 48, 62);

    ctx.fillStyle = '#475569';
    ctx.font = '13px sans-serif';
    ctx.fillText(
      `Periode Fokus: ${formatNamaBulan(bulanAktifPresentasi)} • Omzet: ${formatRupiah(
        dataBulanPresentasi.biaya
      )} • Toko 60%: ${formatRupiah(dataBulanPresentasi.toko60)}`,
      48,
      86
    );

    ctx.fillStyle = '#2563eb';
    ctx.fillRect(48, 108, 14, 14);
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('Omzet / Biaya', 68, 120);

    ctx.fillStyle = '#059669';
    ctx.fillRect(175, 108, 14, 14);
    ctx.fillText('Toko 60%', 195, 120);

    ctx.fillStyle = '#d97706';
    ctx.fillRect(280, 108, 14, 14);
    ctx.fillText('Teknisi 40%', 300, 120);

    const areaX = 64;
    const areaY = 155;
    const areaW = canvas.width - 128;
    const areaH = 290;
    const maxVal = Math.max(
      1,
      ...itemsGrafik.map((d) =>
        Math.max(Number(d.biaya || 0), Number(d.toko60 || 0), Number(d.teknisi40 || 0))
      )
    );

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(areaX, areaY);
    ctx.lineTo(areaX, areaY + areaH);
    ctx.lineTo(areaX + areaW, areaY + areaH);
    ctx.stroke();

    const jumlahBlok = Math.max(1, itemsGrafik.length);
    const lebarKelompok = areaW / jumlahBlok;

    itemsGrafik.forEach((blnItem, idx) => {
      const xBase = areaX + idx * lebarKelompok + lebarKelompok * 0.16;
      const lebarBar = Math.max(10, Math.min(28, (lebarKelompok * 0.68) / 3));

      const tinggiBiaya = Math.max(
        2,
        (Math.max(0, Number(blnItem.biaya || 0)) / maxVal) * (areaH - 28)
      );
      const tinggiToko = Math.max(
        2,
        (Math.max(0, Number(blnItem.toko60 || 0)) / maxVal) * (areaH - 28)
      );
      const tinggiTeknisi = Math.max(
        2,
        (Math.max(0, Number(blnItem.teknisi40 || 0)) / maxVal) * (areaH - 28)
      );

      const yDasar = areaY + areaH;

      ctx.fillStyle = '#2563eb';
      ctx.fillRect(xBase, yDasar - tinggiBiaya, lebarBar, tinggiBiaya);

      ctx.fillStyle = '#059669';
      ctx.fillRect(xBase + lebarBar + 3, yDasar - tinggiToko, lebarBar, tinggiToko);

      ctx.fillStyle = '#d97706';
      ctx.fillRect(xBase + (lebarBar + 3) * 2, yDasar - tinggiTeknisi, lebarBar, tinggiTeknisi);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(blnItem.bulan, xBase + lebarBar + 3, yDasar + 18);

      ctx.fillStyle = '#475569';
      ctx.font = '10px sans-serif';
      ctx.fillText(formatSingkatRupiah(blnItem.biaya), xBase + lebarBar + 3, yDasar + 33);
      ctx.textAlign = 'left';
    });

    ctx.fillStyle = '#64748b';
    ctx.font = '11px sans-serif';
    ctx.fillText(
      `Dicetak pada: ${formatHariTanggalJamRealtime(waktuSekarang)}`,
      48,
      canvas.height - 36
    );

    const dataUrl = canvas.toDataURL('image/png');
    setPreviewDiagramUrl(dataUrl);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `diagram-keuangan-${bulanAktifPresentasi || 'bulanan'}.png`;
    link.click();
    tampilkanNotif('Gambar diagram progres bulanan berhasil diunduh.');
  };

  const servisDiambilHariIni = daftarServis.filter(
    (s) =>
      normalisasiStatus(s.status) === 'Diambil' &&
      getTanggalLokal(s.created_at) === tanggalRekap
  );

  const barisServisHarian = servisDiambilHariIni.map((item) => {
    const infoBayar = evaluasiPembayaranNota(item, petaBayar);
    return {
      ...item,
      ...hitungBagiHasilServis(infoBayar.biaya, item.modal, infoBayar.diskon),
    };
  });

  const totalBiayaServisHarian = barisServisHarian.reduce((a, b) => a + b.biaya, 0);
  const totalModalServisHarian = barisServisHarian.reduce((a, b) => a + b.modal, 0);
  const totalLabaKotorHarian = barisServisHarian.reduce((a, b) => a + b.labaKotor, 0);
  const totalAdmin5Harian = barisServisHarian.reduce((a, b) => a + b.admin5, 0);
  const totalLabaBersihHarian = barisServisHarian.reduce((a, b) => a + b.labaBersih, 0);
  const totalTeknisi40Harian = barisServisHarian.reduce((a, b) => a + b.teknisi40, 0);
  const totalToko60Harian = barisServisHarian.reduce((a, b) => a + b.toko60, 0);

  const itemRekapTanggal = daftarRekapHarian.filter((r) => r.tanggal === tanggalRekap);
  const listAksesorisHarian = itemRekapTanggal.filter((r) => r.bagian === 'aksesoris');
  const listPengeluaranTokoHarian = itemRekapTanggal.filter(
    (r) => r.bagian === 'pengeluaran_toko'
  );
  const listPengeluaranTeknisiHarian = itemRekapTanggal.filter(
    (r) => r.bagian === 'pengeluaran_teknisi'
  );

  const totalJualAksesorisHarian = listAksesorisHarian.reduce(
    (a, b) => a + Number(b.harga_jual || 0),
    0
  );
  const totalModalAksesorisHarian = listAksesorisHarian.reduce(
    (a, b) => a + Number(b.modal || 0),
    0
  );
  const totalPengeluaranTokoHarian = listPengeluaranTokoHarian.reduce(
    (a, b) => a + Number(b.modal || 0),
    0
  );
  const totalPengeluaranTeknisiHarian = listPengeluaranTeknisiHarian.reduce(
    (a, b) => a + Number(b.modal || 0),
    0
  );

  const totalSetorUangToko =
    totalToko60Harian + totalJualAksesorisHarian - totalPengeluaranTokoHarian;

  const daftarGabunganRekap = [
    ...barisServisHarian.map((u, idx) => ({
      label: `${idx + 1}. ${u.tipe_hp} (${u.keluhan})`,
      nilai: `${formatRupiah(u.biaya)} • Toko: ${formatRupiah(u.toko60)}`,
    })),
    {
      label: 'Laba Kotor Servis',
      nilai: formatRupiah(totalLabaKotorHarian),
    },
    {
      label: 'Admin (5%)',
      nilai: formatRupiah(totalAdmin5Harian),
    },
    {
      label: 'Teknisi (40%)',
      nilai: formatRupiah(totalTeknisi40Harian),
    },
    {
      label: 'Uang Toko (60%)',
      nilai: formatRupiah(totalToko60Harian),
    },
    {
      label: 'Total Penjualan Aksesoris',
      nilai: formatRupiah(totalJualAksesorisHarian),
    },
    {
      label: 'Pengeluaran Toko',
      nilai: `-${formatRupiah(totalPengeluaranTokoHarian)}`,
    },
    {
      label: 'Pengeluaran Teknisi',
      nilai: `-${formatRupiah(totalPengeluaranTeknisiHarian)}`,
    },
  ];

  const teksRekapWA = [
    `*REKAPITULASI HARIAN - TOOLUNGAGUNG FLASHER*`,
    `Tanggal: *${tanggalRekap}*`,
    ``,
    ...daftarGabunganRekap.map((item) => `- ${item.label}: *${item.nilai}*`),
    ``,
    `*TOTAL SETOR UANG TOKO:* *${formatRupiah(totalSetorUangToko)}*`,
    `_(Toko 60% + Penjualan Aksesoris - Pengeluaran Toko)_`,
  ].join('\n');

  const buatGambarRekap = () => {
    if (typeof document === 'undefined') return;
    const canvas = document.createElement('canvas');
    canvas.width = 760;

    const tinggiBaris = 52;
    const tinggiDaftar = daftarGabunganRekap.length * tinggiBaris;
    canvas.height = 285 + tinggiDaftar;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#111113';
    ctx.strokeStyle = '#27272a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(24, 24, canvas.width - 48, canvas.height - 48, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(42, 42, canvas.width - 84, 74, 12);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText('TOOLUNGAGUNG FLASHER', 62, 74);

    ctx.fillStyle = '#475569';
    ctx.font = '13px sans-serif';
    ctx.fillText(`Rekap Harian • Tanggal: ${tanggalRekap} • Status: Ready`, 62, 98);

    let y = 128;
    daftarGabunganRekap.forEach((item) => {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(42, y, canvas.width - 84, 42, 10);
      ctx.fill();

      const labelSingkat =
        item.label.length > 36 ? `${item.label.slice(0, 36)}...` : item.label;

      ctx.fillStyle = '#1e293b';
      ctx.font = '600 14px sans-serif';
      ctx.fillText(labelSingkat, 60, y + 26);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(item.nilai, canvas.width - 60, y + 26);
      ctx.textAlign = 'left';

      y += tinggiBaris;
    });

    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(42, y + 4, canvas.width - 84, 96, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#d4d4d8';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(
      'TOTAL SETOR UANG TOKO (Toko 60% + Aksesoris - Keluar Toko)',
      62,
      y + 36
    );

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(formatRupiah(totalSetorUangToko), 62, y + 78);

    const dataUrl = canvas.toDataURL('image/png');
    setPreviewGambarUrl(dataUrl);

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `rekap-setor-toko-${tanggalRekap}.png`;
    link.click();
    tampilkanNotif(
      `Gambar rekap harian (${tanggalRekap}) berhasil dibuat & diunduh.`
    );
  };

  const kirimRekapKeWA = () => {
    window.open(
      `https://wa.me/?text=${encodeURIComponent(teksRekapWA)}`,
      '_blank'
    );
  };

  const salinTeksRekapWA = async () => {
    try {
      await navigator.clipboard.writeText(teksRekapWA);
      tampilkanNotif('Teks rekapitulasi harian disalin untuk ditempel ke grup WA.');
    } catch {
      tampilkanNotif('Silakan gunakan tombol Kirim Teks ke WA.');
    }
  };

  const notaBayarInfo = notaDipilih ? evaluasiPembayaranNota(notaDipilih, petaBayar) : null;

  return (
    <div className="min-h-screen flex flex-col">
      <style jsx global>{`
        @media print {
          @page {
            size: 58mm auto;
            margin: 0mm;
          }
          html,
          body {
            width: 58mm !important;
            max-width: 58mm !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
          }
          body * {
            visibility: hidden;
          }
          #area-cetak-nota,
          #area-cetak-nota * {
            visibility: visible;
          }
          #area-cetak-nota {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 58mm !important;
            max-width: 58mm !important;
            padding: 2mm 2.5mm 4mm 2.5mm !important;
            margin: 0 !important;
            background: #ffffff !important;
            color: #000000 !important;
            font-size: 9px !important;
            line-height: 1.25 !important;
            overflow: visible !important;
            max-height: none !important;
            box-shadow: none !important;
          }
        }
      `}</style>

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

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="bg-slate-800/90 border border-slate-700 px-3 py-1.5 rounded-lg text-xs font-semibold text-amber-300 tabular-nums">
              {formatHariTanggalJamRealtime(waktuSekarang)}
            </div>
            <button
              onClick={handleLogout}
              className="bg-slate-800 hover:bg-slate-700 text-xs font-semibold px-3.5 py-2 rounded-lg border border-slate-700"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto p-4 space-y-5 flex-1 no-print">
        {pesanSukses && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm font-medium">
            {pesanSukses}
          </div>
        )}

        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {isPemilik ? (
              <p className="text-[11px] font-medium text-slate-600">
                Pemilik: Klik kartu <strong>Diambil</strong>, <strong>Cancel</strong>, atau status lainnya untuk melihat rincian unit HP masuk & keluar.
              </p>
            ) : (
              <span />
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 ml-auto">
              {bulanPantau !== bulanBerjalan && (
                <button
                  type="button"
                  onClick={() => setBulanPantau(bulanBerjalan)}
                  className="text-blue-600 text-xs font-semibold hover:underline"
                >
                  Kembali ke bulan ini
                </button>
              )}
              <input
                type="month"
                value={bulanPantau}
                onChange={(e) => setBulanPantau(e.target.value || bulanBerjalan)}
                aria-label="Pilih bulan evaluasi Diambil dan Cancel"
                className="border border-slate-300 bg-white rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-800"
              />
              <button
                type="button"
                onClick={() => setBukaRiwayatBulanan((prev) => !prev)}
                className="bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-semibold px-3 py-1 rounded-lg text-xs"
              >
                {bukaRiwayatBulanan ? 'Tutup Perbandingan Bulanan' : 'Bandingkan Antarbulan'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div
              role={isPemilik ? 'button' : undefined}
              tabIndex={isPemilik ? 0 : undefined}
              onClick={() => handleKlikKartuStatusPemilik('Konfirmasi')}
              onKeyDown={(e) => {
                if (isPemilik && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  handleKlikKartuStatusPemilik('Konfirmasi');
                }
              }}
              className={`bg-white p-3.5 rounded-xl shadow-sm border transition ${
                isPemilik
                  ? filterStatusAktif === 'Konfirmasi'
                    ? 'border-amber-500 ring-2 ring-amber-300 cursor-pointer'
                    : 'border-slate-200 hover:border-amber-400 cursor-pointer'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <p className="text-xs text-amber-700 font-semibold">Konfirmasi</p>
                {isPemilik && (
                  <span className="text-[10px] font-semibold text-amber-700 underline">
                    Lihat
                  </span>
                )}
              </div>
              <p className="text-xl font-extrabold text-amber-600 mt-1">
                {jumlahKonfirmasi} Unit
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">Di konter (kumulatif)</p>
            </div>

            <div
              role={isPemilik ? 'button' : undefined}
              tabIndex={isPemilik ? 0 : undefined}
              onClick={() => handleKlikKartuStatusPemilik('Proses')}
              onKeyDown={(e) => {
                if (isPemilik && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  handleKlikKartuStatusPemilik('Proses');
                }
              }}
              className={`bg-white p-3.5 rounded-xl shadow-sm border transition ${
                isPemilik
                  ? filterStatusAktif === 'Proses'
                    ? 'border-blue-600 ring-2 ring-blue-300 cursor-pointer'
                    : 'border-slate-200 hover:border-blue-400 cursor-pointer'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <p className="text-xs text-blue-700 font-semibold">Proses</p>
                {isPemilik && (
                  <span className="text-[10px] font-semibold text-blue-700 underline">
                    Lihat
                  </span>
                )}
              </div>
              <p className="text-xl font-extrabold text-blue-600 mt-1">
                {jumlahProses} Unit
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">Di konter (kumulatif)</p>
            </div>

            <div
              role={isPemilik ? 'button' : undefined}
              tabIndex={isPemilik ? 0 : undefined}
              onClick={() => handleKlikKartuStatusPemilik('Selesai')}
              onKeyDown={(e) => {
                if (isPemilik && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  handleKlikKartuStatusPemilik('Selesai');
                }
              }}
              className={`bg-white p-3.5 rounded-xl shadow-sm border transition ${
                isPemilik
                  ? filterStatusAktif === 'Selesai'
                    ? 'border-emerald-600 ring-2 ring-emerald-300 cursor-pointer'
                    : 'border-slate-200 hover:border-emerald-400 cursor-pointer'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <p className="text-xs text-emerald-700 font-semibold">Selesai</p>
                {isPemilik && (
                  <span className="text-[10px] font-semibold text-emerald-700 underline">
                    Lihat
                  </span>
                )}
              </div>
              <p className="text-xl font-extrabold text-emerald-600 mt-1">
                {jumlahSelesai} Unit
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">Di konter (kumulatif)</p>
            </div>

            <div
              role={isPemilik ? 'button' : undefined}
              tabIndex={isPemilik ? 0 : undefined}
              onClick={() => handleKlikKartuStatusPemilik('Diambil')}
              onKeyDown={(e) => {
                if (isPemilik && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  handleKlikKartuStatusPemilik('Diambil');
                }
              }}
              className={`bg-white p-3.5 rounded-xl shadow-sm border transition ${
                isPemilik
                  ? filterStatusAktif === 'Diambil'
                    ? 'border-purple-600 ring-2 ring-purple-300 cursor-pointer'
                    : 'border-slate-200 hover:border-purple-400 cursor-pointer'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <p className="text-xs text-purple-700 font-semibold">Diambil</p>
                {isPemilik && (
                  <span className="text-[10px] font-semibold text-purple-700 underline">
                    Lihat
                  </span>
                )}
              </div>
              <p className="text-xl font-extrabold text-purple-600 mt-1">
                {jumlahDiambilBulanDipilih} Unit
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">
                {formatSelisihBulanLalu(selisihDiambil, jumlahDiambilBulanLalu)}
              </p>
            </div>

            <div
              role={isPemilik ? 'button' : undefined}
              tabIndex={isPemilik ? 0 : undefined}
              onClick={() => handleKlikKartuStatusPemilik('Cancel Belum Diambil')}
              onKeyDown={(e) => {
                if (isPemilik && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  handleKlikKartuStatusPemilik('Cancel Belum Diambil');
                }
              }}
              className={`bg-white p-3.5 rounded-xl shadow-sm border transition ${
                isPemilik
                  ? filterStatusAktif === 'Cancel Belum Diambil'
                    ? 'border-orange-500 ring-2 ring-orange-300 cursor-pointer'
                    : 'border-slate-200 hover:border-orange-400 cursor-pointer'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <p className="text-xs text-orange-700 font-semibold">Cancel Belum Diambil</p>
                {isPemilik && (
                  <span className="text-[10px] font-semibold text-orange-700 underline">
                    Lihat
                  </span>
                )}
              </div>
              <p className="text-xl font-extrabold text-orange-600 mt-1">
                {jumlahCancelBelumDiambil} Unit
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">Di konter (kumulatif)</p>
            </div>

            <div
              role={isPemilik ? 'button' : undefined}
              tabIndex={isPemilik ? 0 : undefined}
              onClick={() => handleKlikKartuStatusPemilik('Cancel')}
              onKeyDown={(e) => {
                if (isPemilik && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  handleKlikKartuStatusPemilik('Cancel');
                }
              }}
              className={`bg-white p-3.5 rounded-xl shadow-sm border transition ${
                isPemilik
                  ? filterStatusAktif === 'Cancel'
                    ? 'border-rose-600 ring-2 ring-rose-300 cursor-pointer'
                    : 'border-slate-200 hover:border-rose-400 cursor-pointer'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <p className="text-xs text-rose-700 font-semibold">Cancel</p>
                {isPemilik && (
                  <span className="text-[10px] font-semibold text-rose-700 underline">
                    Lihat
                  </span>
                )}
              </div>
              <p className="text-xl font-extrabold text-rose-600 mt-1">
                {jumlahCancelBulanDipilih} Unit
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">
                {formatSelisihBulanLalu(selisihCancel, jumlahCancelBulanLalu)}
              </p>
            </div>
          </div>

          {bukaRiwayatBulanan && (
            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Evaluasi & Perbandingan Bulanan (Diambil & Cancel)
                </h3>
                <span className="text-[11px] text-slate-400">
                  Klik bulan untuk memuat angkanya ke kartu atas
                </span>
              </div>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase">
                    <th className="py-2 pr-3">Bulan</th>
                    <th className="py-2 pr-3">Diambil</th>
                    <th className="py-2 pr-3">Cancel</th>
                    <th className="py-2">% Cancel</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rekapPerBulan.map((row) => {
                    const totalSelesaiTransaksi = row.diambil + row.cancel;
                    const persenCancel =
                      totalSelesaiTransaksi > 0
                        ? Math.round((row.cancel / totalSelesaiTransaksi) * 100)
                        : 0;
                    const sedangDipilih = row.bulan === bulanPantau;

                    return (
                      <tr
                        key={row.bulan}
                        onClick={() => setBulanPantau(row.bulan)}
                        className={`cursor-pointer hover:bg-slate-50 ${
                          sedangDipilih ? 'bg-blue-50/60 font-semibold' : ''
                        }`}
                      >
                        <td className="py-2 pr-3 text-slate-900">
                          {formatNamaBulan(row.bulan)} ({row.bulan})
                        </td>
                        <td className="py-2 pr-3 text-purple-700 font-bold">
                          {row.diambil} Unit
                        </td>
                        <td className="py-2 pr-3 text-rose-700 font-bold">
                          {row.cancel} Unit
                        </td>
                        <td className="py-2 text-slate-600">{persenCancel}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {isPemilik && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
              <p className="text-xs text-slate-500 font-medium">Total Pemasukan</p>
              <p className="text-2xl font-extrabold text-emerald-600 mt-1">
                {formatRupiah(totalPemasukan)}
              </p>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
              <p className="text-xs text-slate-500 font-medium">Saldo Bersih Toko</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">
                {formatRupiah(saldoBersih)}
              </p>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
              <p className="text-xs text-slate-500 font-medium">
                HP Masuk ({formatNamaBulan(bulanPantau)})
              </p>
              <p className="text-2xl font-extrabold text-blue-600 mt-1">
                {jumlahHpMasukBulanIni} Unit
              </p>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
              <p className="text-xs text-slate-500 font-medium">
                HP Keluar — Diambil + Cancel ({formatNamaBulan(bulanPantau)})
              </p>
              <p className="text-2xl font-extrabold text-purple-700 mt-1">
                {jumlahHpKeluarBulanIni} Unit
              </p>
            </div>
          </div>
        )}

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
            onClick={() => setMenuAktif('rekap_harian')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold ${
              menuAktif === 'rekap_harian'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            Rekap Harian (Admin 5% & Teknisi 40%)
          </button>
          <button
            onClick={() => setMenuAktif('diagram_keuangan')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold ${
              menuAktif === 'diagram_keuangan'
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            Diagram & Presentasi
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
          {isPemilik && (
            <button
              onClick={() => setMenuAktif('perangkat_login')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold ${
                menuAktif === 'perangkat_login'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-white text-slate-700 border border-slate-200'
              }`}
            >
              Perangkat Login ({riwayatPerangkat.length})
            </button>
          )}
        </div>

        {menuAktif === 'diagram_keuangan' && (
          <div className="space-y-5">
            <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Diagram Progres & Presentasi Keuangan Bulanan
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Dapat dibuka oleh Admin maupun Pemilik untuk mempresentasikan progres bulanan dari Google Spreadsheet & aplikasi.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={bulanAktifPresentasi}
                    onChange={(e) => setBulanPresentasi(e.target.value)}
                    className="border border-slate-300 bg-white rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-800"
                  >
                    {daftarProgresBulanan.map((b) => (
                      <option key={b.bulan} value={b.bulan}>
                        Presentasi: {formatNamaBulan(b.bulan)} ({b.bulan})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={buatGambarDiagramPresentasi}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg"
                  >
                    Unduh Slide Diagram (.PNG)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                <div className="lg:col-span-2 space-y-2.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Link / ID Google Spreadsheet (Satu File Banyak Sheet Bulan)
                  </label>
                  <input
                    type="text"
                    value={urlSpreadsheet}
                    onChange={(e) => setUrlSpreadsheet(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={daftarGidInput}
                      onChange={(e) => setDaftarGidInput(e.target.value)}
                      placeholder="GID sheet bulan, misal: 0, 123456789"
                      className="flex-1 min-w-[200px] border border-slate-300 rounded-lg px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      disabled={memuatSheet}
                      onClick={tarikDataDariGoogleSheets}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg disabled:opacity-50"
                    >
                      {memuatSheet ? 'Memuat...' : 'Sinkronkan Link Sheet'}
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <label className="block text-xs font-bold text-slate-800">
                    Unggah Cadangan File CSV (.csv)
                  </label>
                  <p className="text-[11px] text-slate-500">
                    Pilih satu atau beberapa file `.csv` hasil unduhan per sheet bulan.
                  </p>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    multiple
                    onChange={handleUploadFileCsv}
                    className="block w-full text-xs text-slate-700 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700"
                  />
                  {dataCsvBulanan.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setDataCsvBulanan([]);
                        setStatusSinkronSheet('Data CSV/Sheet eksternal dibersihkan.');
                      }}
                      className="text-[11px] font-semibold text-rose-600 hover:underline"
                    >
                      Hapus data CSV/Sheet tersimpan ({dataCsvBulanan.length} bulan)
                    </button>
                  )}
                </div>
              </div>

              {statusSinkronSheet && (
                <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-blue-900 text-xs">
                  {statusSinkronSheet}
                </div>
              )}
            </div>

            {previewDiagramUrl && (
              <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-800">
                    Pratinjau Gambar Diagram Presentasi ({formatNamaBulan(bulanAktifPresentasi)})
                  </p>
                  <button
                    type="button"
                    onClick={() => setPreviewDiagramUrl('')}
                    className="text-xs text-slate-500 hover:text-slate-800"
                  >
                    Sembunyikan
                  </button>
                </div>
                <img
                  src={previewDiagramUrl}
                  alt="Pratinjau Diagram Keuangan Bulanan"
                  className="max-w-2xl w-full rounded-lg border border-slate-200"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                <p className="text-xs text-slate-500 font-medium">
                  Omzet / Biaya ({formatNamaBulan(bulanAktifPresentasi)})
                </p>
                <p className="text-xl font-extrabold text-blue-600 mt-1">
                  {formatRupiah(dataBulanPresentasi.biaya)}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  {dataBulanSebelumPresentasi
                    ? `${selisihBiayaPresentasi >= 0 ? '+' : ''}${formatRupiah(
                        selisihBiayaPresentasi
                      )} vs ${bulanSebelumPresentasi}`
                    : 'Bulan awal tercatat'}
                </p>
              </div>

              <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                <p className="text-xs text-slate-500 font-medium">
                  Laba Bersih ({formatNamaBulan(bulanAktifPresentasi)})
                </p>
                <p className="text-xl font-extrabold text-slate-900 mt-1">
                  {formatRupiah(dataBulanPresentasi.labaBersih)}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Laba Kotor: {formatRupiah(dataBulanPresentasi.labaKotor)}
                </p>
              </div>

              <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                <p className="text-xs text-slate-500 font-medium">
                  Bagian Toko 60% ({formatNamaBulan(bulanAktifPresentasi)})
                </p>
                <p className="text-xl font-extrabold text-emerald-600 mt-1">
                  {formatRupiah(dataBulanPresentasi.toko60)}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  {dataBulanSebelumPresentasi
                    ? `${selisihTokoPresentasi >= 0 ? '+' : ''}${formatRupiah(
                        selisihTokoPresentasi
                      )} vs bulan lalu`
                    : 'Siap dipresentasikan'}
                </p>
              </div>

              <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                <p className="text-xs text-slate-500 font-medium">
                  Teknisi 40% & Admin 5%
                </p>
                <p className="text-xl font-extrabold text-amber-600 mt-1">
                  {formatRupiah(dataBulanPresentasi.teknisi40)}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Admin 5%: {formatRupiah(dataBulanPresentasi.admin5)}
                </p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Grafik Batang Progres Bulanan ({daftarProgresBulanan.length} Bulan Terdata)
                </h3>
                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-blue-700">
                    <span className="w-3 h-3 rounded-sm bg-blue-600 inline-block" />
                    Biaya / Omzet
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-emerald-700">
                    <span className="w-3 h-3 rounded-sm bg-emerald-600 inline-block" />
                    Toko 60%
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-amber-700">
                    <span className="w-3 h-3 rounded-sm bg-amber-500 inline-block" />
                    Teknisi 40%
                  </span>
                </div>
              </div>

              {daftarProgresBulanan.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-400 border border-dashed border-slate-200 rounded-xl">
                  Belum ada data progres bulanan. Sinkronkan link Google Sheets, unggah file CSV, atau selesaikan servis berstatus Diambil.
                </div>
              ) : (
                <div className="space-y-4">
                  {daftarProgresBulanan.map((bln) => {
                    const persenBiaya = Math.min(
                      100,
                      Math.max(2, (Math.max(0, bln.biaya) / nilaiMaksimalGrafik) * 100)
                    );
                    const persenToko = Math.min(
                      100,
                      Math.max(2, (Math.max(0, bln.toko60) / nilaiMaksimalGrafik) * 100)
                    );
                    const persenTeknisi = Math.min(
                      100,
                      Math.max(2, (Math.max(0, bln.teknisi40) / nilaiMaksimalGrafik) * 100)
                    );
                    const isFokus = bln.bulan === bulanAktifPresentasi;

                    return (
                      <div
                        key={bln.bulan}
                        onClick={() => setBulanPresentasi(bln.bulan)}
                        className={`p-3.5 rounded-xl border cursor-pointer transition ${
                          isFokus
                            ? 'bg-indigo-50/50 border-indigo-300'
                            : 'bg-slate-50/50 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <div>
                            <span className="text-sm font-extrabold text-slate-900">
                              {formatNamaBulan(bln.bulan)} ({bln.bulan})
                            </span>
                            <span className="ml-2 text-[11px] text-slate-500">
                              Sumber: {(bln.sumberList || []).join(' + ')}
                            </span>
                          </div>
                          <span className="text-xs font-bold text-slate-700">
                            Omzet: {formatRupiah(bln.biaya)} • Toko: {formatRupiah(bln.toko60)}
                          </span>
                        </div>

                        <div className="space-y-1.5 text-[11px]">
                          <div className="flex items-center gap-2">
                            <span className="w-20 text-slate-600 font-semibold shrink-0">
                              Biaya/Omzet
                            </span>
                            <div className="flex-1 bg-slate-200/80 rounded-full h-3 overflow-hidden">
                              <div
                                className="bg-blue-600 h-full rounded-full"
                                style={{ width: `${persenBiaya}%` }}
                              />
                            </div>
                            <span className="w-28 text-right font-bold text-slate-800 shrink-0">
                              {formatRupiah(bln.biaya)}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="w-20 text-emerald-700 font-semibold shrink-0">
                              Toko 60%
                            </span>
                            <div className="flex-1 bg-slate-200/80 rounded-full h-3 overflow-hidden">
                              <div
                                className="bg-emerald-600 h-full rounded-full"
                                style={{ width: `${persenToko}%` }}
                              />
                            </div>
                            <span className="w-28 text-right font-bold text-emerald-700 shrink-0">
                              {formatRupiah(bln.toko60)}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="w-20 text-amber-700 font-semibold shrink-0">
                              Teknisi 40%
                            </span>
                            <div className="flex-1 bg-slate-200/80 rounded-full h-3 overflow-hidden">
                              <div
                                className="bg-amber-500 h-full rounded-full"
                                style={{ width: `${persenTeknisi}%` }}
                              />
                            </div>
                            <span className="w-28 text-right font-bold text-amber-700 shrink-0">
                              {formatRupiah(bln.teknisi40)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
              <h3 className="text-sm font-bold text-slate-900 mb-3">
                Tabel Ringkasan Progres Bulanan (Siap Presentasi)
              </h3>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase">
                    <th className="py-2 pr-3">Bulan</th>
                    <th className="py-2 pr-3">Biaya / Omzet</th>
                    <th className="py-2 pr-3">Modal</th>
                    <th className="py-2 pr-3">Laba Kotor</th>
                    <th className="py-2 pr-3">Admin 5%</th>
                    <th className="py-2 pr-3">Laba Bersih</th>
                    <th className="py-2 pr-3">Teknisi 40%</th>
                    <th className="py-2">Toko 60%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {daftarProgresBulanan.map((row) => (
                    <tr
                      key={row.bulan}
                      onClick={() => setBulanPresentasi(row.bulan)}
                      className={`cursor-pointer hover:bg-slate-50 ${
                        row.bulan === bulanAktifPresentasi ? 'bg-indigo-50/60 font-semibold' : ''
                      }`}
                    >
                      <td className="py-2.5 pr-3 font-bold text-slate-900 whitespace-nowrap">
                        {formatNamaBulan(row.bulan)} ({row.bulan})
                      </td>
                      <td className="py-2.5 pr-3 font-semibold text-blue-700">
                        {formatRupiah(row.biaya)}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-700">{formatRupiah(row.modal)}</td>
                      <td className="py-2.5 pr-3 font-semibold text-slate-800">
                        {formatRupiah(row.labaKotor)}
                      </td>
                      <td className="py-2.5 pr-3 text-amber-700">{formatRupiah(row.admin5)}</td>
                      <td className="py-2.5 pr-3 font-semibold text-slate-900">
                        {formatRupiah(row.labaBersih)}
                      </td>
                      <td className="py-2.5 pr-3 font-semibold text-amber-700">
                        {formatRupiah(row.teknisi40)}
                      </td>
                      <td className="py-2.5 font-bold text-emerald-700">
                        {formatRupiah(row.toko60)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {menuAktif === 'perangkat_login' && isPemilik && (
          <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Riwayat Perangkat & Login Akun Kasir / Staff
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Memantau perangkat/HP dan browser yang dipakai masuk ke akun aplikasi. Jika ada HP tidak dikenal, ganti password akun kasir di Supabase Auth.
                </p>
              </div>
              <button
                type="button"
                onClick={() => muatSemuaData(profil)}
                className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-3.5 py-2 rounded-lg"
              >
                Refresh Daftar Perangkat
              </button>
            </div>

            {statusLogPerangkat && (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                {statusLogPerangkat}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase">
                    <th className="py-2.5 pr-3">Akun & Role</th>
                    <th className="py-2.5 pr-3">Perangkat / Browser</th>
                    <th className="py-2.5 pr-3">Login Terakhir</th>
                    <th className="py-2.5">Aktivitas Terakhir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {riwayatPerangkat.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-3">
                        <p className="font-bold text-slate-900">
                          {log.nama_login || log.email || '-'}
                        </p>
                        <p className="text-[11px] text-slate-500">{log.email}</p>
                        <span
                          className={`inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                            log.role === 'pemilik'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {log.role || 'kasir'}
                        </span>
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-bold text-slate-800">{log.device_label}</p>
                        <p className="text-[10px] text-slate-400 break-all max-w-md mt-0.5">
                          {log.user_agent || '-'}
                        </p>
                      </td>
                      <td className="py-3 pr-3 text-slate-700 font-medium whitespace-nowrap">
                        {formatTanggal(log.login_at)}
                      </td>
                      <td className="py-3 text-slate-700 font-semibold whitespace-nowrap">
                        {formatTanggal(log.last_active_at)}
                      </td>
                    </tr>
                  ))}
                  {riwayatPerangkat.length === 0 && (
                    <tr>
                      <td colSpan="4" className="py-6 text-center text-slate-400">
                        Belum ada riwayat perangkat login tercatat.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {menuAktif === 'servis' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <form
              onSubmit={handleTambahServis}
              className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 space-y-3.5"
            >
              <h2 className="text-base font-bold text-slate-900">Input Servis HP Baru</h2>
              <p className="text-xs text-slate-500">
                Setelah disimpan, nota langsung muncul dan siap dikirim foto + <em>caption</em> ke WhatsApp.
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nama Admin *
                </label>
                <input
                  type="text"
                  required
                  value={adminPenerima}
                  onChange={(e) => setAdminPenerima(kapitalkanAwalKata(e.target.value))}
                  placeholder="Ketik nama admin..."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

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
                  onChange={(e) => setNamaPelanggan(kapitalkanAwalKata(e.target.value))}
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
                  inputMode="numeric"
                  required
                  value={noWaServis}
                  onChange={(e) => setNoWaServis(hanyaAngka(e.target.value))}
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
                  onChange={(e) => setTipeHp(kapitalkanAwalKata(e.target.value))}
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
                  onChange={(e) => setKeluhan(kapitalkanAwalKata(e.target.value))}
                  placeholder="Lupa pola / mati total / ganti LCD"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Status Awal *
                </label>
                <select
                  value={statusAwalServis}
                  onChange={(e) => setStatusAwalServis(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-semibold"
                >
                  <option value="Konfirmasi">Konfirmasi (Perlu konfirmasi harga)</option>
                  <option value="Proses">Proses (Sudah deal di awal)</option>
                </select>
              </div>

              {statusAwalServis === 'Proses' && (
                <div className="p-3 rounded-lg bg-blue-50/70 border border-blue-200 space-y-2.5">
                  <p className="text-[11px] font-bold text-blue-900">
                    Detail Proses Langsung (Biaya, DP, Diskon & Nota)
                  </p>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Biaya Servis Deal (Rp) *
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      required={statusAwalServis === 'Proses'}
                      value={biayaAwalProses}
                      onChange={(e) => setBiayaAwalProses(hanyaAngka(e.target.value))}
                      placeholder="Contoh: 125000"
                      className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        DP (Rp)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={dpAwalProses}
                        onChange={(e) => setDpAwalProses(hanyaAngka(e.target.value))}
                        placeholder="Kosongkan jika lunas awal"
                        className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Diskon (Rp)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={diskonAwalProses}
                        onChange={(e) => setDiskonAwalProses(hanyaAngka(e.target.value))}
                        placeholder="0"
                        className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    {Number(biayaAwalProses || 0) > 0 && Number(dpAwalProses || 0) === 0
                      ? 'Biaya terisi tanpa DP → otomatis berstatus LUNAS di awal.'
                      : 'Jika DP diisi, sisa pelunasan dihitung dari Total Biaya dikurangi DP.'}
                  </p>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Modal Sparepart (Rp)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={modalAwalProses}
                      onChange={(e) => setModalAwalProses(hanyaAngka(e.target.value))}
                      placeholder="Kosongkan atau isi nominal modal"
                      className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nama Teknisi
                    </label>
                    <input
                      type="text"
                      value={teknisiAwalProses}
                      onChange={(e) => setTeknisiAwalProses(kapitalkanAwalKata(e.target.value))}
                      placeholder="Nama teknisi"
                      className="w-full border border-slate-300 bg-white rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg text-sm"
              >
                {submitting
                  ? 'Menyimpan...'
                  : statusAwalServis === 'Proses'
                  ? 'Simpan & Tampilkan Nota Proses'
                  : 'Simpan & Tampilkan Nota'}
              </button>
            </form>

            <div className="lg:col-span-2 bg-white p-5 rounded-xl shadow-sm border border-slate-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {filterStatusAktif
                      ? `Data Unit HP Status "${filterStatusAktif}" (${daftarServisTerurut.length} Unit)`
                      : `Daftar Servis HP (${daftarServisTerurut.length} Unit)`}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {filterStatusAktif
                      ? filterStatusAktif === 'Diambil' || filterStatusAktif === 'Cancel'
                        ? `Filter Pemilik aktif: Menampilkan unit "${filterStatusAktif}" pada bulan ${formatNamaBulan(
                            bulanPantau
                          )}`
                        : `Filter Pemilik aktif: Menampilkan seluruh unit "${filterStatusAktif}" yang masih di konter`
                      : tampilkanSemuaTanggal
                      ? 'Menampilkan seluruh unit yang pernah masuk, dikelompokkan per tanggal masuk'
                      : 'Unit di konter selalu tampil • Status Cancel masuk pada tanggal saat di-cancel • Urutan: Konfirmasi → Proses → Selesai → Diambil → Cancel Belum Diambil → Cancel'}
                  </p>
                </div>

                {filterStatusAktif ? (
                  <button
                    type="button"
                    onClick={() => setFilterStatusPemilik('')}
                    className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-3 py-1.5 rounded-lg text-xs"
                  >
                    Tampilkan Semua Unit (Reset Filter)
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTampilkanSemuaTanggal(false)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                        !tampilkanSemuaTanggal
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      Di Konter + Tgl Ini
                    </button>
                    <button
                      type="button"
                      onClick={() => setTampilkanSemuaTanggal(true)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                        tampilkanSemuaTanggal
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      Semua Tanggal ({daftarServis.length})
                    </button>
                    {!tampilkanSemuaTanggal && (
                      <input
                        type="date"
                        value={tanggalFilterServis}
                        onChange={(e) => setTanggalFilterServis(e.target.value)}
                        className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                      />
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 bg-slate-50 px-3 py-2 rounded-lg border border-slate-100">
                <span className="font-semibold text-slate-700">Legenda Status:</span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
                  Konfirmasi
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" />
                  Proses
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                  Selesai
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-600 inline-block" />
                  Diambil
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-orange-500 inline-block" />
                  Cancel Belum Diambil
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-600 inline-block" />
                  Cancel
                </span>
              </div>

              {kelompokServisPerTanggal.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-400 border border-dashed border-slate-200 rounded-xl">
                  Belum ada data servis HP untuk ditampilkan.
                </div>
              ) : (
                <div className="space-y-5">
                  {kelompokServisPerTanggal.map((kelompok) => (
                    <div
                      key={kelompok.tanggal}
                      className="border border-slate-200 rounded-xl overflow-hidden"
                    >
                      <div className="bg-slate-100/90 px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-slate-800">
                          Tanggal Masuk: {formatLabelTanggalKelompok(kelompok.tanggal)}
                        </span>
                        <span className="text-xs font-bold bg-white text-slate-700 border border-slate-300 px-2.5 py-0.5 rounded-full">
                          {kelompok.items.length} Unit
                        </span>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[680px] text-left border-collapse text-sm">
                          <thead>
                            <tr className="border-b border-slate-200 bg-slate-50/50 text-xs text-slate-500 uppercase">
                              <th className="py-2.5 px-3">Nota, Admin & Pelanggan</th>
                              <th className="py-2.5 pr-3">HP & Keluhan</th>
                              <th className="py-2.5 pr-3">Biaya & Modal</th>
                              <th className="py-2.5 pr-3">Status</th>
                              <th className="py-2.5 pr-3">Aksi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {kelompok.items.map((item) => {
                              const statusAktif = normalisasiStatus(item.status);
                              const bayarRow = evaluasiPembayaranNota(item, petaBayar);
                              const tglCancelUnit =
                                statusAktif === 'Cancel'
                                  ? getTanggalEfektifCancel(item, petaMetaCancel)
                                  : null;
                              const alasanCancelUnit = isStatusCancelTerkait(statusAktif)
                                ? getAlasanEfektifCancel(item, petaMetaCancel)
                                : '';

                              return (
                                <tr key={item.id} className="hover:bg-slate-50/60">
                                  <td className="py-3 px-3">
                                    <div className="flex items-start gap-3">
                                      <span
                                        title={statusAktif}
                                        className={`mt-1.5 w-3 h-3 rounded-full shrink-0 ${getStyleDotStatus(
                                          statusAktif
                                        )}`}
                                      />
                                      <div>
                                        <p className="font-bold text-slate-900">{item.no_nota}</p>
                                        <p className="text-xs text-slate-600">
                                          {item.nama_pelanggan}
                                        </p>
                                        <p className="text-xs text-slate-400">
                                          Admin: {item.admin_penerima || '-'} • {item.no_wa}
                                        </p>
                                        <p className="text-[11px] text-slate-400">
                                          Masuk: {formatTanggal(item.created_at)}
                                        </p>
                                        {tglCancelUnit && (
                                          <p className="text-[11px] font-semibold text-rose-600 mt-0.5">
                                            Tgl Cancel: {tglCancelUnit}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  </td>
                                  <td className="py-3 pr-3">
                                    <p className="font-semibold text-slate-800">{item.tipe_hp}</p>
                                    <p className="text-xs text-slate-500">{item.keluhan}</p>
                                    {item.teknisi && (
                                      <p className="text-[11px] text-blue-700 mt-0.5">
                                        Teknisi: {item.teknisi}
                                      </p>
                                    )}
                                    {isStatusCancelTerkait(statusAktif) && alasanCancelUnit && (
                                      <p
                                        className={`text-[11px] font-medium rounded px-2 py-1 mt-1 border ${
                                          statusAktif === 'Cancel Belum Diambil'
                                            ? 'text-orange-800 bg-orange-50 border-orange-200'
                                            : 'text-rose-700 bg-rose-50 border-rose-200'
                                        }`}
                                      >
                                        Catatan Cancel: {alasanCancelUnit}
                                      </p>
                                    )}
                                  </td>
                                  <td className="py-3 pr-3 text-xs">
                                    {statusAktif === 'Konfirmasi' &&
                                    bayarRow.biaya === 0 ? (
                                      <span className="text-amber-700 font-semibold">
                                        Menunggu deal
                                      </span>
                                    ) : (
                                      <>
                                        <p className="font-bold text-slate-800">
                                          {formatRupiah(bayarRow.totalBiaya)}
                                        </p>
                                        {bayarRow.dp > 0 && (
                                          <p className="text-[11px] text-blue-700 font-medium">
                                            DP: {formatRupiah(bayarRow.dp)}
                                          </p>
                                        )}
                                        {bayarRow.isLunas && (
                                          <span className="inline-block mt-0.5 text-[10px] font-extrabold bg-rose-100 text-rose-700 px-1.5 py-0.5 rounded">
                                            LUNAS
                                          </span>
                                        )}
                                        <p className="text-slate-500">
                                          Modal: {formatRupiah(item.modal)}
                                        </p>
                                      </>
                                    )}
                                  </td>
                                  <td className="py-3 pr-3 whitespace-nowrap">
                                    <select
                                      value={statusAktif}
                                      onChange={(e) =>
                                        handleUbahStatusServis(item, e.target.value)
                                      }
                                      className="border border-slate-300 bg-white rounded-md px-2.5 py-1.5 text-xs font-semibold text-slate-800 cursor-pointer"
                                    >
                                      <option value="Konfirmasi">Konfirmasi</option>
                                      <option value="Proses">Proses</option>
                                      <option value="Selesai">Selesai</option>
                                      <option value="Diambil">Diambil</option>
                                      <option value="Cancel Belum Diambil">
                                        Cancel Belum Diambil
                                      </option>
                                      <option value="Cancel">Cancel</option>
                                    </select>
                                  </td>
                                  <td className="py-3 pr-3 whitespace-nowrap">
                                    <div className="flex flex-wrap gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => bukaNotaSaja(item)}
                                        className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg"
                                      >
                                        Nota
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => kirimFotoNotaDanCaptionWA(item)}
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg"
                                      >
                                        WA
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {menuAktif === 'rekap_harian' && (
          <div className="space-y-5">
            <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Rekapitulasi Keuangan Harian (Servis Diambil Hari Ini)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Bagian Admin 5% dan Teknisi 40% dihitung langsung per unit agar siap diserahkan di hari yang sama.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-xs font-semibold text-slate-600">Tanggal Rekap:</label>
                <input
                  type="date"
                  value={tanggalRekap}
                  onChange={(e) => setTanggalRekap(e.target.value)}
                  className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
                />
                <button
                  type="button"
                  onClick={buatGambarRekap}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg"
                >
                  Unduh Foto Rekap (.PNG)
                </button>
                <button
                  type="button"
                  onClick={kirimRekapKeWA}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg"
                >
                  Kirim ke Grup WA
                </button>
                <button
                  type="button"
                  onClick={salinTeksRekapWA}
                  className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold px-3.5 py-2 rounded-lg"
                >
                  Salin Teks WA
                </button>
              </div>
            </div>

            {previewGambarUrl && (
              <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-800">
                    Pratinjau Gambar Rekap Setor Toko ({tanggalRekap}) — Siap dikirim ke Grup WA
                  </p>
                  <button
                    type="button"
                    onClick={() => setPreviewGambarUrl('')}
                    className="text-xs text-slate-500 hover:text-slate-800"
                  >
                    Sembunyikan
                  </button>
                </div>
                <img
                  src={previewGambarUrl}
                  alt={`Rekap Setor Toko ${tanggalRekap}`}
                  className="max-w-md w-full rounded-lg border border-slate-200"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                <p className="text-xs text-slate-500 font-medium">Laba Kotor Servis</p>
                <p className="text-xl font-extrabold text-slate-900 mt-1">
                  {formatRupiah(totalLabaKotorHarian)}
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                <p className="text-xs text-slate-500 font-medium">Admin (5%)</p>
                <p className="text-xl font-extrabold text-amber-600 mt-1">
                  {formatRupiah(totalAdmin5Harian)}
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                <p className="text-xs text-slate-500 font-medium">Teknisi (40%)</p>
                <p className="text-xl font-extrabold text-blue-600 mt-1">
                  {formatRupiah(totalTeknisi40Harian)}
                </p>
              </div>
              <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                <p className="text-xs text-slate-500 font-medium">Uang Toko (60%)</p>
                <p className="text-xl font-extrabold text-emerald-600 mt-1">
                  {formatRupiah(totalToko60Harian)}
                </p>
              </div>
              <div className="bg-slate-900 text-white p-4 rounded-xl shadow-sm border border-slate-800">
                <p className="text-xs text-slate-300 font-semibold">Total Setor Uang Toko</p>
                <p className="text-xl font-extrabold text-amber-300 mt-1">
                  {formatRupiah(totalSetorUangToko)}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Toko 60% + Aksesoris - Keluar Toko
                </p>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase">
                    <th className="py-2 pr-3">Uang Toko (60%)</th>
                    <th className="py-2 pr-3">Total Penjualan Aksesoris</th>
                    <th className="py-2 pr-3">Pengeluaran Toko</th>
                    <th className="py-2">Total Setor Uang Toko</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="font-semibold text-slate-800">
                    <td className="py-2.5 pr-3 text-emerald-700">
                      {formatRupiah(totalToko60Harian)}
                    </td>
                    <td className="py-2.5 pr-3 text-blue-700">
                      {formatRupiah(totalJualAksesorisHarian)}
                    </td>
                    <td className="py-2.5 pr-3 text-rose-700">
                      -{formatRupiah(totalPengeluaranTokoHarian)}
                    </td>
                    <td className="py-2.5 font-extrabold text-slate-900">
                      {formatRupiah(totalSetorUangToko)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 overflow-x-auto">
              <h3 className="text-sm font-bold text-slate-900 mb-3">
                Rekapan Servis HP/Laptop Diambil ({tanggalRekap}) — {barisServisHarian.length} Unit
              </h3>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase">
                    <th className="py-2 pr-3">Tipe HP/Laptop</th>
                    <th className="py-2 pr-3">Kerusakan</th>
                    <th className="py-2 pr-3">Biaya</th>
                    <th className="py-2 pr-3">Modal</th>
                    <th className="py-2 pr-3">Laba Kotor</th>
                    <th className="py-2 pr-3">5% Admin</th>
                    <th className="py-2 pr-3">Laba Bersih</th>
                    <th className="py-2 pr-3">Teknisi 40%</th>
                    <th className="py-2">Toko 60%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {barisServisHarian.map((row) => (
                    <tr key={row.id}>
                      <td className="py-2.5 pr-3 font-bold text-slate-900">{row.tipe_hp}</td>
                      <td className="py-2.5 pr-3 text-slate-600">{row.keluhan}</td>
                      <td className="py-2.5 pr-3 font-semibold">{formatRupiah(row.biaya)}</td>
                      <td className="py-2.5 pr-3">
                        <input
                          type="text"
                          inputMode="numeric"
                          defaultValue={row.modal ? String(row.modal) : ''}
                          onBlur={(e) => handleUpdateModalServis(row, e.target.value)}
                          placeholder="0"
                          className="w-24 border border-slate-300 rounded px-2 py-1 text-xs"
                        />
                      </td>
                      <td className="py-2.5 pr-3 font-semibold">
                        {formatRupiah(row.labaKotor)}
                      </td>
                      <td className="py-2.5 pr-3 font-semibold text-amber-700">
                        {formatRupiah(row.admin5)}
                      </td>
                      <td className="py-2.5 pr-3 font-semibold">
                        {formatRupiah(row.labaBersih)}
                      </td>
                      <td className="py-2.5 pr-3 font-semibold text-blue-700">
                        {formatRupiah(row.teknisi40)}
                      </td>
                      <td className="py-2.5 font-semibold text-emerald-700">
                        {formatRupiah(row.toko60)}
                      </td>
                    </tr>
                  ))}
                  {barisServisHarian.length === 0 && (
                    <tr>
                      <td colSpan="9" className="py-5 text-center text-slate-400">
                        Belum ada servis berstatus "Diambil" pada tanggal {tanggalRekap}.
                      </td>
                    </tr>
                  )}
                </tbody>
                {barisServisHarian.length > 0 && (
                  <tfoot>
                    <tr className="border-t-2 border-slate-300 font-extrabold bg-slate-50 text-slate-900">
                      <td className="py-2.5 pr-3" colSpan="2">
                        JUMLAH SERVIS
                      </td>
                      <td className="py-2.5 pr-3">{formatRupiah(totalBiayaServisHarian)}</td>
                      <td className="py-2.5 pr-3">{formatRupiah(totalModalServisHarian)}</td>
                      <td className="py-2.5 pr-3">{formatRupiah(totalLabaKotorHarian)}</td>
                      <td className="py-2.5 pr-3 text-amber-700">
                        {formatRupiah(totalAdmin5Harian)}
                      </td>
                      <td className="py-2.5 pr-3">{formatRupiah(totalLabaBersihHarian)}</td>
                      <td className="py-2.5 pr-3 text-blue-700">
                        {formatRupiah(totalTeknisi40Harian)}
                      </td>
                      <td className="py-2.5 text-emerald-700">
                        {formatRupiah(totalToko60Harian)}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 space-y-4">
                <h3 className="text-sm font-bold text-slate-900">
                  Penjualan Aksesoris Harian ({tanggalRekap})
                </h3>
                <form
                  onSubmit={handleTambahAksesorisHarian}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-2.5"
                >
                  <input
                    type="text"
                    required
                    value={namaAksesoris}
                    onChange={(e) => setNamaAksesoris(kapitalkanAwalKata(e.target.value))}
                    placeholder="Nama aksesoris"
                    className="sm:col-span-2 border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={jmlAksesoris}
                    onChange={(e) => setJmlAksesoris(hanyaAngka(e.target.value))}
                    placeholder="Jml"
                    className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={hargaJualAksesoris}
                    onChange={(e) => setHargaJualAksesoris(hanyaAngka(e.target.value))}
                    placeholder="Harga jual"
                    className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    value={modalAksesoris}
                    onChange={(e) => setModalAksesoris(hanyaAngka(e.target.value))}
                    placeholder="Modal (opsional)"
                    className="sm:col-span-2 border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="sm:col-span-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-1.5 rounded-lg text-sm"
                  >
                    Tambah Aksesoris
                  </button>
                </form>

                <div className="divide-y divide-slate-100 text-xs">
                  {listAksesorisHarian.map((a) => (
                    <div key={a.id} className="py-2 flex justify-between">
                      <span>
                        <strong>{a.nama_atau_keterangan}</strong> ({a.jumlah}x) — Modal:{' '}
                        {formatRupiah(a.modal)}
                      </span>
                      <span className="font-bold">{formatRupiah(a.harga_jual)}</span>
                    </div>
                  ))}
                  <div className="pt-2 flex justify-between font-extrabold text-slate-900">
                    <span>Total Jual / Modal Aksesoris</span>
                    <span>
                      {formatRupiah(totalJualAksesorisHarian)} /{' '}
                      {formatRupiah(totalModalAksesorisHarian)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 space-y-4">
                <h3 className="text-sm font-bold text-slate-900">
                  Pengeluaran Toko & Teknisi ({tanggalRekap})
                </h3>
                <form
                  onSubmit={handleTambahPengeluaranHarian}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
                >
                  <select
                    value={jenisPengeluaranHarian}
                    onChange={(e) => setJenisPengeluaranHarian(e.target.value)}
                    className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
                  >
                    <option value="pengeluaran_toko">Pengeluaran Toko</option>
                    <option value="pengeluaran_teknisi">Pengeluaran Teknisi</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={ketPengeluaranHarian}
                    onChange={(e) => setKetPengeluaranHarian(kapitalkanAwalKata(e.target.value))}
                    placeholder="Keterangan (misal: tabungan)"
                    className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={nominalPengeluaranHarian}
                    onChange={(e) => setNominalPengeluaranHarian(hanyaAngka(e.target.value))}
                    placeholder="Nominal (Rp)"
                    className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="sm:col-span-3 bg-slate-900 hover:bg-slate-800 text-white font-semibold py-1.5 rounded-lg text-sm"
                  >
                    Simpan Pengeluaran Harian
                  </button>
                </form>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                  <div className="border border-slate-100 rounded-lg p-3">
                    <p className="font-bold text-slate-800 mb-1.5">Pengeluaran Toko</p>
                    {listPengeluaranTokoHarian.map((p) => (
                      <div key={p.id} className="flex justify-between py-1">
                        <span>{p.nama_atau_keterangan}</span>
                        <span className="font-semibold">{formatRupiah(p.modal)}</span>
                      </div>
                    ))}
                    <p className="font-extrabold text-slate-900 border-t border-slate-100 mt-1.5 pt-1.5 flex justify-between">
                      <span>Total Toko</span>
                      <span>{formatRupiah(totalPengeluaranTokoHarian)}</span>
                    </p>
                  </div>

                  <div className="border border-slate-100 rounded-lg p-3">
                    <p className="font-bold text-slate-800 mb-1.5">Pengeluaran Teknisi</p>
                    {listPengeluaranTeknisiHarian.map((p) => (
                      <div key={p.id} className="flex justify-between py-1">
                        <span>{p.nama_atau_keterangan}</span>
                        <span className="font-semibold">{formatRupiah(p.modal)}</span>
                      </div>
                    ))}
                    <p className="font-extrabold text-slate-900 border-t border-slate-100 mt-1.5 pt-1.5 flex justify-between">
                      <span>Total Teknisi</span>
                      <span>{formatRupiah(totalPengeluaranTeknisiHarian)}</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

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
                  onChange={(e) => setNamaMember(kapitalkanAwalKata(e.target.value))}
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
                  inputMode="numeric"
                  required
                  value={noWaMember}
                  onChange={(e) => setNoWaMember(hanyaAngka(e.target.value))}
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
                  onChange={(e) => setKategoriKeuangan(kapitalkanAwalKata(e.target.value))}
                  placeholder="Penjualan Aksesoris / Beli Sparepart / Listrik"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nominal (Rp) *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={nominalKeuangan}
                  onChange={(e) => setNominalKeuangan(hanyaAngka(e.target.value))}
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
                  onChange={(e) => setKeteranganKeuangan(kapitalkanAwalKata(e.target.value))}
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

      {cancelModalItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSimpanKonfirmasiCancel}
            className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden"
          >
            <div
              className={`px-5 py-3.5 text-white flex items-center justify-between ${
                statusCancelTarget === 'Cancel Belum Diambil' ? 'bg-orange-600' : 'bg-rose-700'
              }`}
            >
              <div>
                <h3 className="text-sm font-bold">
                  Catatan Alasan ({statusCancelTarget}) — Nota {cancelModalItem.no_nota}
                </h3>
                <p className="text-xs text-white/90">
                  {cancelModalItem.nama_pelanggan} • {cancelModalItem.tipe_hp}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCancelModalItem(null);
                  setAlasanCancelInput('');
                }}
                className="text-xs bg-black/25 hover:bg-black/40 px-2.5 py-1 rounded-md"
              >
                Tutup
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-sm">
              <p
                className={`text-xs text-slate-600 rounded-lg p-3 border ${
                  statusCancelTarget === 'Cancel Belum Diambil'
                    ? 'bg-orange-50 border-orange-200'
                    : 'bg-rose-50 border-rose-200'
                }`}
              >
                {statusCancelTarget === 'Cancel' ? (
                  <>
                    Unit akan dicatat berstatus <strong>Cancel</strong> pada tanggal hari ini (
                    <strong>{getTanggalLokal(waktuSekarang)}</strong>). Catatan ini juga akan tetap dipakai jika unit sebelumnya berstatus <strong>Cancel Belum Diambil</strong>.
                  </>
                ) : (
                  <>
                    Unit akan dicatat berstatus <strong>Cancel Belum Diambil</strong>. Jika nantinya diubah menjadi <strong>Cancel</strong>, catatan yang sama akan tetap tersimpan.
                  </>
                )}
              </p>

              <div>
                <span className="block text-[11px] font-semibold text-slate-500 mb-1.5">
                  Pilihan Cepat Alasan (Klik untuk mengisi):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {OPSI_ALASAN_CANCEL.map((opsi) => (
                    <button
                      key={opsi}
                      type="button"
                      onClick={() => setAlasanCancelInput(kapitalkanAwalKata(opsi))}
                      className="text-[11px] font-medium bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-800 border border-slate-200 rounded-full px-2.5 py-1 transition"
                    >
                      {opsi}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alasan Unit {statusCancelTarget} *
                </label>
                <textarea
                  rows="3"
                  required
                  autoFocus
                  value={alasanCancelInput}
                  onChange={(e) => setAlasanCancelInput(kapitalkanAwalKata(e.target.value))}
                  placeholder="Contoh: Harga ganti LCD tidak cocok / sparepart kosong..."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-600"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setCancelModalItem(null);
                  setAlasanCancelInput('');
                }}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`px-4 py-2 rounded-lg text-xs font-semibold text-white disabled:opacity-50 ${
                  statusCancelTarget === 'Cancel Belum Diambil'
                    ? 'bg-orange-600 hover:bg-orange-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {submitting ? 'Menyimpan...' : `Simpan & Tandai ${statusCancelTarget}`}
              </button>
            </div>
          </form>
        </div>
      )}

      {prosesModalItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSimpanKonfirmasiProses}
            className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-blue-700 text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">
                  Konfirmasi Lanjut Proses — Nota {prosesModalItem.no_nota}
                </h3>
                <p className="text-xs text-blue-100">
                  {prosesModalItem.nama_pelanggan} • {prosesModalItem.tipe_hp}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProsesModalItem(null)}
                className="text-xs bg-blue-900/60 hover:bg-blue-900 px-2.5 py-1 rounded-md"
              >
                Tutup
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-sm">
              <p className="text-xs text-slate-600 bg-blue-50 border border-blue-200 rounded-lg p-3">
                Jika biaya diisi tanpa DP, nota otomatis berstatus <strong>LUNAS</strong> di awal. Jika pelanggan memberikan DP, isi nominalnya pada kolom <strong>DP</strong>.
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Biaya Servis Deal (Rp) *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={biayaProsesInput}
                  onChange={(e) => setBiayaProsesInput(hanyaAngka(e.target.value))}
                  placeholder="125000"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    DP (Rp)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={dpProsesInput}
                    onChange={(e) => setDpProsesInput(hanyaAngka(e.target.value))}
                    placeholder="Kosongkan jika lunas awal"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Diskon (Rp)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={diskonProsesInput}
                    onChange={(e) => setDiskonProsesInput(hanyaAngka(e.target.value))}
                    placeholder="0"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Biaya Modal Sparepart / Bahan (Rp)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={modalProsesInput}
                  onChange={(e) => setModalProsesInput(hanyaAngka(e.target.value))}
                  placeholder="Kosongkan jika tidak ada modal"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nama Teknisi
                </label>
                <input
                  type="text"
                  value={teknisiProsesInput}
                  onChange={(e) => setTeknisiProsesInput(kapitalkanAwalKata(e.target.value))}
                  placeholder="Nama teknisi yang mengerjakan"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setProsesModalItem(null)}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
              >
                {submitting ? 'Menyimpan...' : 'Simpan & Ubah ke Proses'}
              </button>
            </div>
          </form>
        </div>
      )}

      {notaDipilih && notaBayarInfo && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between no-print">
              <span className="text-sm font-bold">
                Pratinjau Struk Nota (Kertas 58mm)
              </span>
              <button
                type="button"
                onClick={() => setNotaDipilih(null)}
                className="text-xs bg-slate-800 hover:bg-slate-700 px-2.5 py-1 rounded-md"
              >
                Tutup
              </button>
            </div>

            <div
              id="area-cetak-nota"
              className="bg-white p-6 text-slate-900 font-mono text-xs space-y-3 print:space-y-1.5 overflow-y-auto"
            >
              <div className="text-center border-b border-dashed border-slate-400 pb-3 print:pb-1.5 space-y-1 print:space-y-0.5">
                <p className="text-base print:text-[11px] font-extrabold tracking-wide leading-tight">
                  {IDENTITAS_TOKO.nama}
                </p>
                <p className="text-[11px] print:text-[8.5px] font-semibold text-slate-700 print:text-black">
                  {IDENTITAS_TOKO.subjudul1}
                </p>
                <p className="text-[11px] print:text-[8.5px] font-bold text-slate-800 print:text-black">
                  {IDENTITAS_TOKO.subjudul2}
                </p>
                <p className="text-[10px] print:text-[8px] leading-snug text-slate-600 print:text-black pt-0.5">
                  {IDENTITAS_TOKO.alamat}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-[10px] print:text-[8px] pt-0.5">
                  <span className="text-slate-600 print:text-black">
                    {IDENTITAS_TOKO.patokan}
                  </span>
                  <span className="font-bold text-slate-800 print:text-black">
                    {IDENTITAS_TOKO.wa}
                  </span>
                </div>
                <p className="text-[10px] print:text-[8px] text-slate-500 print:text-black pt-0.5">
                  Tgl: {formatTanggal(notaDipilih.created_at)}
                </p>
              </div>

              <div className="space-y-1.5 print:space-y-1 border-b border-dashed border-slate-400 pb-3 print:pb-1.5 print:text-[8.5px]">
                <div className="flex justify-between gap-1">
                  <span className="text-slate-600 print:text-black shrink-0">No. Nota</span>
                  <span className="font-bold text-right">{notaDipilih.no_nota}</span>
                </div>
                <div className="flex justify-between gap-1">
                  <span className="text-slate-600 print:text-black shrink-0">Admin</span>
                  <span className="font-bold text-right">
                    {notaDipilih.admin_penerima || '-'}
                  </span>
                </div>
                <div className="flex justify-between gap-1">
                  <span className="text-slate-600 print:text-black shrink-0">Pelanggan</span>
                  <span className="font-bold text-right">{notaDipilih.nama_pelanggan}</span>
                </div>
                <div className="flex justify-between gap-1">
                  <span className="text-slate-600 print:text-black shrink-0">No. WA</span>
                  <span className="text-right">{notaDipilih.no_wa}</span>
                </div>
                <div className="flex justify-between gap-1">
                  <span className="text-slate-600 print:text-black shrink-0">Tipe HP</span>
                  <span className="font-bold text-right">{notaDipilih.tipe_hp}</span>
                </div>
                <div className="flex justify-between gap-1">
                  <span className="text-slate-600 print:text-black shrink-0">Status</span>
                  <span className="font-bold text-right">
                    {notaDipilih.status}
                    {notaBayarInfo.isLunas ? ' • LUNAS' : ''}
                  </span>
                </div>
                {notaDipilih.teknisi && (
                  <div className="flex justify-between gap-1">
                    <span className="text-slate-600 print:text-black shrink-0">Teknisi</span>
                    <span className="font-bold text-right">{notaDipilih.teknisi}</span>
                  </div>
                )}
              </div>

              <div className="border-b border-dashed border-slate-400 pb-3 print:pb-1.5 space-y-1 print:space-y-0.5 print:text-[8.5px]">
                <p className="text-slate-600 print:text-black">Keluhan / Kerusakan:</p>
                <p className="font-semibold break-words">{notaDipilih.keluhan}</p>
              </div>

              {isStatusCancelTerkait(notaDipilih.status) &&
                getAlasanEfektifCancel(notaDipilih, petaMetaCancel) && (
                  <div className="border-b border-dashed border-slate-400 pb-3 print:pb-1.5 space-y-1 print:space-y-0.5 print:text-[8.5px]">
                    <p className="text-rose-700 print:text-black font-bold">Catatan Cancel:</p>
                    <p className="font-semibold text-rose-800 print:text-black">
                      {getAlasanEfektifCancel(notaDipilih, petaMetaCancel)}
                    </p>
                  </div>
                )}

              <div className="space-y-1.5 print:space-y-1 pt-1 print:pt-0.5 print:text-[8.5px]">
                <div className="flex justify-between gap-1">
                  <span className="text-slate-600 print:text-black">Biaya</span>
                  <span className="font-bold">{formatRupiah(notaBayarInfo.biaya)}</span>
                </div>
                <div className="flex justify-between gap-1">
                  <span className="text-slate-600 print:text-black">Diskon</span>
                  <span className="font-bold">-{formatRupiah(notaBayarInfo.diskon)}</span>
                </div>
                <div className="flex justify-between gap-1 text-sm print:text-[9.5px] font-extrabold border-t border-slate-200 print:border-black pt-1.5 print:pt-1">
                  <span>Total Biaya</span>
                  <span>{formatRupiah(notaBayarInfo.totalBiaya)}</span>
                </div>
                <div className="flex justify-between gap-1">
                  <span className="text-slate-600 print:text-black">DP</span>
                  <span className="font-bold">{formatRupiah(notaBayarInfo.dp)}</span>
                </div>
                <div className="flex justify-between gap-1 text-xs print:text-[9px] font-extrabold border-t border-dashed border-slate-300 print:border-black pt-1.5 print:pt-1">
                  <span>Pelunasan</span>
                  <span>
                    {notaBayarInfo.isLunas
                      ? 'Rp 0 (LUNAS)'
                      : formatRupiah(notaBayarInfo.pelunasanBiaya)}
                  </span>
                </div>
              </div>

              <div className="text-center text-[11px] print:text-[8px] text-slate-600 print:text-black pt-2 print:pt-1.5 border-t border-dashed border-slate-400 space-y-1 print:space-y-0.5">
                <p>Simpan nota ini sebagai bukti pengambilan unit.</p>
                <p>Terima kasih atas kepercayaan Anda.</p>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap gap-2 justify-between items-center no-print">
              <button
                type="button"
                onClick={() => handleToggleLunasNota(notaDipilih)}
                className={`text-xs font-semibold px-3 py-2 rounded-lg border ${
                  notaBayarInfo.isLunas
                    ? 'bg-red-50 border-red-300 text-red-800 hover:bg-red-100'
                    : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                }`}
              >
                {notaBayarInfo.isLunas ? 'Status: LUNAS (Klik Ubah)' : 'Tandai Lunas'}
              </button>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => kirimFotoNotaDanCaptionWA(notaDipilih)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg"
                >
                  Kirim Foto & WA
                </button>
                <button
                  type="button"
                  onClick={handleCetakNota}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded-lg"
                >
                  Cetak Nota (58mm)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
