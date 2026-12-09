// Card pictures are asked for at card size (the live site stored resized copies of them).
// Only pictures kept in EmDash media are resized; any other address is returned as it is.
export function thumb(src: string, width: number): string {
  if (!src.startsWith("/_emdash/api/media/file/")) return src;
  return `/_image?href=${encodeURIComponent(src)}&w=${width}&f=webp`;
}
