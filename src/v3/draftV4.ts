import type { ParsedPerjadinV3 } from './types';

const counted = /^(Dikirim|Disetujui(?: PPK)?|Dibayar|Selesai)$/i;
const pending = /^(Draft|Belum Dikirim)$/i;
const voided = /^(Ditolak(?: PPK)?|Dibatalkan)$/i;

export function spdKey(id: unknown, spd: unknown) {
  return [id, spd].map((value) => String(value ?? '').trim().toLowerCase()).join('|');
}

export function masterKeys(rows: unknown[]): Set<string> {
  const result = new Set<string>();
  for (const value of rows) {
    if (!value || typeof value !== 'object') continue;
    const row = value as Record<string, unknown>;
    const saved = String(row['Kunci SPD'] ?? '').trim().toLowerCase();
    if (saved) result.add(saved);
    if (row['ID Kegiatan'] && row['Nomor SPD']) result.add(spdKey(row['ID Kegiatan'], row['Nomor SPD']));
  }
  return result;
}

export function assessV4Finance(parsed: ParsedPerjadinV3 | null) {
  if (!parsed) return { sourceTotal: 0, sent: 0, delta: 0, note: '', issue: 'Detail pertanggungjawaban belum terbaca.' };
  const sent = parsed.components.filter((c) => counted.test(c.status)).reduce((sum, c) => sum + c.nilaiRiil, 0);
  const sourceTotal = parsed.totalPengeluaranRiil;
  const delta = sourceTotal - sent;
  const status = parsed.statusSPDSumber;
  const drafts = parsed.components.filter((c) => pending.test(c.status));
  const draftTotal = drafts.reduce((sum, c) => sum + c.nilaiRiil, 0);
  const inferredDraft = !status && drafts.length > 0 &&
    (parsed.components.every((c) => pending.test(c.status) || voided.test(c.status)) ||
      (draftTotal > 0 && delta >= 1 && Math.abs(delta - draftTotal) < 1));
  const note = status === 'Belum Lengkap' ? 'Belum Lengkap saat input; data belum final.'
    : inferredDraft || status === 'Draft' || status === 'Belum Dikirim'
      ? 'Draft / Belum Dikirim saat input; data belum final.' : '';

  let issue = '';
  if (note && !parsed.totalPengeluaranTerbaca) issue = 'Total Pengeluaran Riil belum terbaca dari sumber.';
  else if (!note && !parsed.components.length) issue = 'Rincian komponen belum terbaca.';
  else if (!note && (sourceTotal <= 0 || Math.abs(delta) >= 1)) issue = 'Total komponen belum sesuai dengan Total Pengeluaran Riil.';
  return { sourceTotal, sent, delta, note, issue };
}

export function draftInsertIssue(keys: ReadonlySet<string> | null, key: string) {
  if (!keys) return 'Tinjauan Master belum tersedia. Uji koneksi sebelum menyimpan draf.';
  return keys.has(key) ? 'SPD sudah tercatat. Data lama tidak ditimpa oleh draf.' : '';
}
