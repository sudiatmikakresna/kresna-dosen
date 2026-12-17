import 'server-only';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { Client, Receiver } from '@upstash/qstash';
import { originAplikasi, qstashSiap } from './picu-review';

/**
 * Pekerjaan pendek setelah respons dikirim (notifikasi Telegram, menjadwalkan QStash).
 * Di Cloudflare Workers ini memakai ctx.waitUntil, yang dibatalkan 30 detik setelah respons.
 * Saat `next dev` tanpa konteks Cloudflare, promise dibiarkan berjalan sendiri.
 */
export function latar(p: Promise<unknown>) {
  const aman = p.catch((e) => console.error('Tugas latar gagal', e));
  try {
    getCloudflareContext().ctx.waitUntil(aman);
  } catch {
    void aman;
  }
}

/** Pekerjaan panjang (Claude API) yang bisa lebih dari 30 detik, jadi tidak boleh lewat waitUntil. */
export type TugasLatar =
  | { tugas: 'bot-wa'; payload: unknown; me: unknown }
  | { tugas: 'bot-uji'; id: number }
  | { tugas: 'review-antrian' }
  | { tugas: 'ekstrak-teks'; berkasId: number };

export const urlLatar = (origin: string) => `${origin}/api/latar`;

/**
 * Kirim tugas panjang ke QStash, yang memanggil /api/latar dan menunggu sampai selesai. Permintaan HTTP
 * di Workers tidak dibatasi waktu selama pemanggilnya menunggu, berbeda dengan waitUntil.
 * Tanpa QStash atau APP_URL, tugas dijalankan lewat waitUntil (bisa terpotong setelah 30 detik).
 */
export async function kirimTugasLatar(t: TugasLatar) {
  const origin = originAplikasi();
  if (qstashSiap() && origin) {
    await new Client({ token: process.env.QSTASH_TOKEN! }).publishJSON({
      url: urlLatar(origin),
      body: t,
      // Jawaban bot sudah dedup per ID pesan di database; ulangan hanya membuang biaya.
      retries: 0,
    });
    return;
  }
  console.error('QSTASH_TOKEN atau APP_URL belum diatur; tugas latar dijalankan lewat waitUntil.', t.tugas);
  const { jalankanTugas } = await import('./tugas-latar');
  latar(jalankanTugas(t));
}

/** Permintaan ke /api/latar sah bila bertanda tangan QStash untuk URL ini. */
export async function tandaLatarValid(req: Request, body: string) {
  const signature = req.headers.get('upstash-signature');
  const origin = originAplikasi();
  if (!signature || !origin) return false;
  try {
    return await new Receiver({
      currentSigningKey: process.env.QSTASH_CURRENT_SIGNING_KEY,
      nextSigningKey: process.env.QSTASH_NEXT_SIGNING_KEY,
    }).verify({ signature, body, url: urlLatar(origin), clockTolerance: 30 });
  } catch {
    return false;
  }
}
