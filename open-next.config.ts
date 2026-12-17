import { defineCloudflareConfig } from '@opennextjs/cloudflare';

// Semua halaman dinamis (data per pengguna), jadi tidak perlu incremental cache R2.
export default defineCloudflareConfig({});
