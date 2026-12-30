const table = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
function crc(bytes: Uint8Array) {
  let c = ~0;
  for (const b of bytes) c = table[(c ^ b) & 255] ^ (c >>> 8);
  return ~c >>> 0;
}
/** An uncompressed zip. The images are JPEGs, which would not shrink. */
export function zip(files: [name: string, data: Uint8Array<ArrayBuffer>][]) {
  const body: BlobPart[] = [];
  const index: BlobPart[] = [];
  let offset = 0;
  let indexSize = 0;
  for (const [name, data] of files) {
    const label = new TextEncoder().encode(name);
    const sum = crc(data);
    const header = (central: boolean) => {
      const view = new DataView(new ArrayBuffer(central ? 46 : 30));
      let at = 0;
      const u16 = (v: number) => (view.setUint16(at, v, true), (at += 2));
      const u32 = (v: number) => (view.setUint32(at, v, true), (at += 4));
      u32(central ? 0x02014b50 : 0x04034b50);
      if (central) u16(20);
      u16(20);
      u16(0x800); // UTF-8 names
      u16(0);
      u16(0);
      u16(0x21); // 1 January 1980
      u32(sum);
      u32(data.length);
      u32(data.length);
      u16(label.length);
      u16(0);
      if (central) {
        u16(0);
        u16(0);
        u16(0);
        u32(0);
        u32(offset);
      }
      return view.buffer;
    };
    const entry = header(true);
    index.push(entry, label);
    indexSize += 46 + label.length;
    body.push(header(false), label, data);
    offset += 30 + label.length + data.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, indexSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...body, ...index, end.buffer], { type: "application/zip" });
}
