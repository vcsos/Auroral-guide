// Shared by frontmatter validation and the Markdown pipeline.
export function safeLink(value: string): boolean {
  if (!value || /[\u0000-\u001f\u007f\\]/.test(value) || value !== value.trim() || value.startsWith('//')) return false;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(value)) return true;
  if (!/^(https?:\/\/|mailto:|tel:)/i.test(value)) return false;
  try {
    const url = new URL(value);
    return !url.username && !url.password;
  } catch {
    return false;
  }
}

export function safeImage(value: string): boolean {
  if (!safeLink(value) || !value.startsWith('/assets/')) return false;
  try {
    const path = decodeURIComponent(value.split(/[?#]/)[0]);
    return !path.includes('\\') && !path.split('/').some(segment => segment.startsWith('.'));
  } catch {
    return false;
  }
}
