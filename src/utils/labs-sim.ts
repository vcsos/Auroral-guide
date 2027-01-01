export interface RagChunk {
  index: number;
  start: number;
  end: number;
  overlapLen: number;
  text: string;
}

export function simulateRagChunks(text: string, chunkSize: number, overlap: number): RagChunk[] {
  const safeSize = Math.max(12, Math.floor(chunkSize));
  const safeOverlap = Math.min(Math.max(0, Math.floor(overlap)), safeSize - 4);
  const step = safeSize - safeOverlap;
  const chunks: RagChunk[] = [];
  let start = 0;
  let index = 1;
  while (start < text.length) {
    const end = Math.min(text.length, start + safeSize);
    chunks.push({
      index,
      start,
      end,
      overlapLen: index === 1 ? 0 : Math.min(safeOverlap, end - start),
      text: text.slice(start, end),
    });
    if (end >= text.length) break;
    start += step;
    index++;
  }
  return chunks;
}
