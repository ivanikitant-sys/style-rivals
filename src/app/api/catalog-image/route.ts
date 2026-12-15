import { NextRequest, NextResponse } from 'next/server';

const WIKI_FILES: Record<string, string> = {
  tee: 'White_T-shirt.jpg',
  jacket: 'Black_leather_jacket.jpg',
  sneakers: 'Sneakers_white.jpg',
  hoodie: 'Black_hoodie.jpg',
  jeans: 'Blue_jeans.jpg',
  pants: 'Chino_pants.jpg',
  cap: 'Baseball_cap_black.jpg',
  bag: 'Black_backpack.jpg',
  shell: 'Rain_jacket.jpg',
  track: 'Running_shoes.jpg',
};

export async function GET(request: NextRequest) {
  const item = request.nextUrl.searchParams.get('item') || 'tee';
  const fileName = WIKI_FILES[item] || WIKI_FILES.tee;

  // Официальный редирект Wikimedia Special:FilePath на реальное фото товара
  const targetUrl = `https://wikimedia.org{encodeURIComponent(fileName)}?width=600`;

  try {
    const res = await fetch(targetUrl, {
      headers: { 'User-Agent': 'StyleRivalsApp/1.0' },
      redirect: 'follow',
    });

    if (!res.ok) {
      return new NextResponse('Image not found', { status: 404 });
    }

    const buffer = await res.arrayBuffer();
    const contentType = res.headers.get('content-type') || 'image/jpeg';

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch {
    return new NextResponse('Failed to load image', { status: 500 });
  }
}
