import type { Product } from '../shared/types.ts';

function setMetaContent(selector: string, content: string) {
  const el = document.querySelector(selector);
  if (el) el.setAttribute('content', content);
}

export function updatePageSeo(params: {
  title: string;
  description: string;
  image?: string;
  path?: string;
  product?: Product | null;
}) {
  document.title = params.title;
  setMetaContent('meta[name="description"]', params.description);
  setMetaContent('meta[property="og:title"]', params.title);
  setMetaContent('meta[property="og:description"]', params.description);
  setMetaContent('meta[name="twitter:title"]', params.title);
  setMetaContent('meta[name="twitter:description"]', params.description);

  const origin = window.location.origin;
  const fullUrl = `${origin}${params.path || window.location.pathname}`;
  const imgUrl = params.image
    ? params.image.startsWith('http')
      ? params.image
      : `${origin}${params.image}`
    : `${origin}/src/assets/images/mood_campaign_hero_1796590726356.jpg`;

  setMetaContent('meta[property="og:image"]', imgUrl);
  setMetaContent('meta[name="twitter:image"]', imgUrl);

  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', fullUrl);

  const existingJsonLd = document.getElementById('mood-product-jsonld');
  if (params.product) {
    const p = params.product;
    const primaryImage = p.images.find((i) => i.isPrimary)?.url || p.images[0]?.url || '';
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: p.name,
      description: p.description,
      image: primaryImage ? [`${origin}${primaryImage}`] : [],
      category: p.category,
      brand: {
        '@type': 'Brand',
        name: 'MOOD BOUTIQUE',
      },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'KES',
        price: p.priceKes,
        availability:
          p.stockQty > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        url: `${origin}/product/${p.slug}`,
      },
    };
    const script = existingJsonLd || document.createElement('script');
    script.id = 'mood-product-jsonld';
    script.setAttribute('type', 'application/ld+json');
    script.textContent = JSON.stringify(jsonLd);
    if (!existingJsonLd) document.head.appendChild(script);
  } else if (existingJsonLd) {
    existingJsonLd.remove();
  }
}
