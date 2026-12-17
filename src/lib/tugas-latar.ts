import 'server-only';
import type { TugasLatar } from './latar';

/** Jalankan satu tugas panjang. Dipanggil /api/latar (lewat QStash) atau, tanpa QStash, lewat waitUntil. */
export async function jalankanTugas(t: TugasLatar) {
  switch (t.tugas) {
    case 'bot-wa': {
      const { tanganiPesanBot } = await import('./bot-wa');
      return tanganiPesanBot(t.payload, t.me);
    }
    case 'bot-uji': {
      const { jalankanSatuUji } = await import('./bot-uji');
      return jalankanSatuUji(t.id);
    }
    case 'review-antrian': {
      const { reviewAntrian } = await import('./review-ai');
      return reviewAntrian();
    }
    case 'ekstrak-teks': {
      const { ekstrakTeksBerkas } = await import('./extract-berkas');
      return ekstrakTeksBerkas(t.berkasId);
    }
  }
}
