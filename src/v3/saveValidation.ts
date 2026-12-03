import type { ParsedPerjadinV3 } from './types';

export function getSaveIssue(
  parsed: ParsedPerjadinV3 | null,
  draft: boolean,
  hasAccount: boolean,
  total: number,
  delta: number,
): string {
  if (!parsed) return 'Tempel Detail Pertanggungjawaban ePerjadin terlebih dahulu.';
  if (!parsed.idKegiatan || !parsed.nomorST || !parsed.peserta) {
    return 'ID kegiatan, nomor ST, dan nama pelaksana wajib terbaca.';
  }
  if (!parsed.nomorSPD || (draft && !/^SPD-\d+\/\d+-\d+$/i.test(parsed.nomorSPD))) {
    return 'Nomor SPD belum terbaca. Salin bagian Ringkasan dari detail pelaksana.';
  }
  if (draft) return '';
  if (!hasAccount) return 'Pilih akun anggaran sebelum menyimpan.';
  if (total <= 0) return 'Total Pengeluaran Riil belum terbaca atau masih Rp0.';
  if (!parsed.components.length) return 'Komponen biaya belum terbaca.';
  if (Math.abs(delta) >= 1) return 'Total komponen belum sesuai dengan Total Pengeluaran Riil.';
  return '';
}
