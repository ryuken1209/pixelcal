import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'PixelCal — 3D Millennium Calendar',
    short_name: 'PixelCal',
    description:
      'Installable 3D glassmorphism 12-month color-coded calendar and daily note journal spanning 2000 to 3000.',
    start_url: '/',
    display: 'standalone',
    background_color: '#05030C',
    theme_color: '#05030C',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
