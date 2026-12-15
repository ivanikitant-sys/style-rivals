import { NextRequest, NextResponse } from 'next/server';

const SEARCH_TERMS: Record<string, string> = {
  tee: 'T-shirt',
  jacket: 'Leather_jacket',
  sneakers: 'Sneakers',
  hoodie: 'Hoodie',
  jeans: 'Jeans',
  pants: 'Trousers',
  cap: 'Baseball_cap',
  bag: 'Backpack',
  shell: 'Windbreaker',
  track: 'Athletic_shoe',
};

export async function GET(request: NextRequest) {
  const item = request.nextUrl.searchParams.get('item') || 'tee';
  const topic = SEARCH_TERMS[item] || 'T-shirt';

  try {
    // Запрашиваем превью реального фото товара через Wikipedia Page Summary API
    const summaryUrl = ['https://', 'en.wikipedia.org', '/api/rest_v1/page/summary/', topic].join('');
    const metaRes = await fetch(summaryUrl, {
      headers: { 'User-Agent': 'StyleRivalsApp/1.0' },
    });

    if (metaRes.ok) {
      const data = await metaRes.json();
      const imgUrl: string | undefined = data?.originalimage?.source || data?.thumbnail?.source;

      if (imgUrl) {
        const imgRes = await fetch(imgUrl, {
          headers: { 'User-Agent': 'StyleRivalsApp/1.0' },
        });
        if (imgRes.ok) {
          const buffer = await imgRes.arrayBuffer();
          return new NextResponse(buffer, {
            headers: {
              'Content-Type': imgRes.headers.get('content-type') || 'image/jpeg',
              'Cache-Control': 'public, max-age=86400',
            },
          });
        }
      }
    }
  } catch {
    // Переходим к запасному минималистичному рендеру
  }

  const svg = `<svg xmlns="http://w3.org" width="400" height="400" viewBox="0 0 400 400">
    <rect width="400" height="400" fill="#F5F5F5"/>
    <text x="200" y="205" font-family="sans-serif" font-size="16" font-weight="bold" fill="#222222" text-anchor="middle">${item.toUpperCase()}</text>
  </svg>`;

  return new NextResponse(svg, {
    headers: { 'Content-Type': 'image/svg+xml' },
  });
}
