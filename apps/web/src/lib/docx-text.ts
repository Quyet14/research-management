// Read only the document XML. Never load external relationships or embed Word HTML.
export async function docxText(blob: Blob) {
  const bytes = await blob.arrayBuffer();
  const view = new DataView(bytes);
  const u16 = (p: number) => view.getUint16(p, true);
  const u32 = (p: number) => view.getUint32(p, true);
  let end = bytes.byteLength - 22;
  while (end >= 0 && u32(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error('Không đọc được cấu trúc Word');
  let offset = u32(end + 16);
  for (let i = 0; i < u16(end + 10); i++) {
    if (u32(offset) !== 0x02014b50) break;
    const len = u16(offset + 28);
    const name = new TextDecoder().decode(new Uint8Array(bytes, offset + 46, len));
    if (name === 'word/document.xml') {
      const local = u32(offset + 42);
      const start = local + 30 + u16(local + 26) + u16(local + 28);
      const raw = blob.slice(start, start + u32(offset + 20)).stream();
      const stream = u16(offset + 10) === 0 ? raw : raw.pipeThrough(new DecompressionStream('deflate-raw'));
      const reader = stream.getReader();
      const decoder = new TextDecoder();
      let xml = '';
      for (;;) {
        const chunk = await reader.read();
        if (chunk.done) break;
        xml += decoder.decode(chunk.value, { stream: true });
        if (xml.length > 4000000) {
          await reader.cancel();
          throw new Error('Bản xem trước quá lớn');
        }
      }
      const doc = new DOMParser().parseFromString(xml + decoder.decode(), 'application/xml');
      if (doc.querySelector('parsererror')) break;
      const text = Array.from(doc.getElementsByTagNameNS('*', 'p'), p =>
        Array.from(p.getElementsByTagNameNS('*', 't'), t => t.textContent).join('')).join('\n');
      if (text.trim()) return text;
      break;
    }
    offset += 46 + len + u16(offset + 30) + u16(offset + 32);
  }
  throw new Error('Không có nội dung văn bản để xem trước');
}
