import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ROUTE_MAP, SITE_META } from '@/data/routes';

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function RouteMetaManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const cleanPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';
    const route = ROUTE_MAP[cleanPath];
    const title = route ? route.title : `Page Not Found | ${SITE_META.brandName}`;
    const description = route ? route.description : SITE_META.defaultDescription;
    const isIndexable = route ? route.indexable : false;
    const canonicalUrl = `${window.location.origin}${cleanPath}`;

    document.title = title;
    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', isIndexable ? 'index, follow' : 'noindex, nofollow');
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);

    // Update dynamic BreadcrumbList JSON-LD
    const existingLd = document.getElementById('zb-breadcrumb-ld');
    if (existingLd) existingLd.remove();

    if (route && route.path !== '/') {
      const chain: { name: string; item: string }[] = [];
      let cursor: typeof route | undefined = route;
      while (cursor) {
        chain.unshift({
          name: cursor.breadcrumbLabel,
          item: `${window.location.origin}${cursor.path}`,
        });
        cursor = cursor.parentPath ? ROUTE_MAP[cursor.parentPath] : undefined;
      }

      const script = document.createElement('script');
      script.id = 'zb-breadcrumb-ld';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: chain.map((c, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: c.name,
          item: c.item,
        })),
      });
      document.head.appendChild(script);
    }

    // Handle hash anchor scrolling or scroll to top on navigation
    if (hash) {
      const targetId = hash.slice(1);
      requestAnimationFrame(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [pathname, hash]);

  return null;
}
