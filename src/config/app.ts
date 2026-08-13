export const APP_CONFIG = {
  WEB_URL:
    import.meta.env.VITE_WEB_URL ||
    (typeof window !== 'undefined' ? window.location.origin : "https://dinemitras.vercel.app"),
};
