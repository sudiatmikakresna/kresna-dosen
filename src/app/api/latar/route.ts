import { tandaLatarValid, type TugasLatar } from '@/lib/latar';
import { jalankanTugas } from '@/lib/tugas-latar';

export const dynamic = 'force-dynamic';

/**
 * Menjalankan tugas panjang (jawaban bot WhatsApp, uji bot, review antrian) yang dikirim lewat QStash.
 * Tugas dijalankan sampai selesai sebelum membalas, karena waitUntil di Cloudflare Workers berhenti 30 detik
 * setelah respons. QStash menunggu balasan ini.
 */
export async function POST(req: Request) {
  const body = await req.text();
  if (!(await tandaLatarValid(req, body))) return Response.json({ error: 'Tidak diizinkan.' }, { status: 401 });
  let t: TugasLatar;
  try {
    t = JSON.parse(body);
  } catch {
    return Response.json({ error: 'Body bukan JSON.' }, { status: 400 });
  }
  try {
    await jalankanTugas(t);
    return Response.json({ selesai: true, tugas: t.tugas });
  } catch (e) {
    console.error('Tugas latar gagal', t.tugas, e);
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
