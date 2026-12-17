import 'server-only';
import { eq } from 'drizzle-orm';
import { berkas, db } from '@/db';
import { ekstrakTeks } from './extract';
import { unduhFile } from './google';

/**
 * Ambil teks berkas dari Google Drive lalu simpan ke database. Dijalankan di latar setelah unggahan selesai,
 * supaya PDF besar tidak membuat permintaan unggah melewati batas CPU Worker.
 */
export async function ekstrakTeksBerkas(berkasId: number) {
  const [b] = await db().select({ driveFileId: berkas.driveFileId, fileName: berkas.fileName, teks: berkas.teks }).from(berkas).where(eq(berkas.id, berkasId)).limit(1);
  if (!b?.driveFileId || !b.fileName || b.teks) return;
  const res = await unduhFile(b.driveFileId);
  const teks = await ekstrakTeks(Buffer.from(await res.arrayBuffer()), b.fileName);
  if (teks) await db().update(berkas).set({ teks }).where(eq(berkas.id, berkasId));
}
