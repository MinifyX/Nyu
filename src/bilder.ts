// Adressen der Teilbilder (von Vite aufgelöst). Wer anders bündelt, gibt `bilder` selbst an.
const gefunden = import.meta.glob(['../teile/*.webp', '!../teile/gesicht_voll.webp'], { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

export const BILDER: Record<string, string> = {};
for (const [pfad, url] of Object.entries(gefunden)) BILDER[pfad.slice(pfad.lastIndexOf('/') + 1, -5)] = url;
