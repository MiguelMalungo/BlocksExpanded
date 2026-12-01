// Every internal address goes through here, so the site works under any base path.
const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');

/** A page: href('block/sail') -> /BlocksExpanded/block/sail/ */
export const href = (path = '') => base + path.replace(/^\/+|\/+$/g, '') + (path && !/\.[a-z0-9]+$/i.test(path) ? '/' : '');
/** A file in public/: asset('cuts/cats-leap-1024.webp') */
export const asset = (path: string) => base + path.replace(/^\/+/, '');
export const blockPath = (slug: string) => href(`block/${slug}`);
