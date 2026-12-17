// Multipart headers without filename* are read as Latin-1 by Busboy.
export function readableFilename(name: string): string {
  if (!/[^\x00-\x7F]/.test(name) || /[^\x00-\xFF]/.test(name)) return name;
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(Buffer.from(name, 'latin1'));
  } catch {
    return name;
  }
}
