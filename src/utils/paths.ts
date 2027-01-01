/**
 * Base-path-safe URL helper and design-v4 route mapper.
 * Supports root deployment (http://IP/ or domain) and subpath deployment without hardcoded domains.
 */
export function withBase(path: string, base: string = import.meta.env.BASE_URL || '/'): string {
  if (!path) return base;
  if (/^(https?:|mailto:|tel:|data:|#)/i.test(path)) return path;
  const cleanBase = base.endsWith('/') ? base.slice(0, -1) : base;
  const cleanPath = path.startsWith('/') ? path : '/' + path;
  return (cleanBase + cleanPath) || '/';
}

/**
 * Maps design-v4 hash routes (#read/rag-basics/9, #library/java, #project/interview, etc.)
 * to clean Astro MPA URLs (/notes/rag-basics#part9, /notes/category/java, /projects/interview).
 */
export function mapV4Href(raw: string, base: string = import.meta.env.BASE_URL || '/'): string {
  if (!raw) return withBase('/', base);
  if (/^https?:\/\//i.test(raw)) return raw;
  if (!raw.startsWith('#')) return withBase(raw, base);

  const [key, id, fragment] = raw.slice(1).split('/');
  switch (key) {
    case 'home':
    case '':
      return withBase('/', base);
    case 'library':
      return id ? withBase(`/notes/category/${id}`, base) : withBase('/notes', base);
    case 'paths':
      return withBase('/paths', base);
    case 'read': {
      if (!id) return withBase('/notes', base);
      const anchor = fragment !== undefined ? `#part${fragment}` : '';
      return withBase(`/notes/${id}`, base) + anchor;
    }
    case 'projects':
      return withBase('/projects', base);
    case 'project':
      return id ? withBase(`/projects/${id}`, base) : withBase('/projects', base);
    case 'opensource':
      return withBase('/opensource', base);
    case 'devlog':
      return withBase('/devlog', base);
    case 'picks':
      return id ? withBase(`/picks/${id}`, base) : withBase('/picks', base);
    case 'about':
      return withBase('/about', base);
    case 'now':
      return withBase('/now', base);
    case 'goals':
      return withBase('/goals', base);
    default:
      return raw;
  }
}

export function esc(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/**
 * Safely serializes JSON for embedding inside `<script type="application/json">` or JSON-LD,
 * preventing `</script>`, `<!--`, and Unicode line-separator breakouts.
 */
export function safeJsonHtml(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

// Use CSSOM for dynamic percentages under style-src 'self'.
export function paintBars(container: ParentNode) {
  for (const bar of container.querySelectorAll<HTMLElement>('[data-bar-width]')) {
    const width = Number(bar.dataset.barWidth);
    if (Number.isFinite(width)) bar.style.width = Math.min(100, Math.max(0, width)) + '%';
  }
}
