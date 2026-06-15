/** 1234567 -> "1,2 Tr lượt xem" */
export function formatViews(count?: string): string {
  if (!count) return '';
  const n = Number(count);
  if (isNaN(n)) return '';
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)} Tỷ lượt xem`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)} Tr lượt xem`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)} N lượt xem`;
  return `${n} lượt xem`;
}

/** ISO date -> "3 ngày trước" */
export function timeAgo(iso?: string): string {
  if (!iso) return '';
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  const units: [number, string][] = [
    [60, 'giây'],
    [60, 'phút'],
    [24, 'giờ'],
    [30, 'ngày'],
    [12, 'tháng'],
    [Infinity, 'năm'],
  ];
  let value = diff;
  let unit = 'giây';
  for (const [step, name] of units) {
    if (value < step) {
      unit = name;
      break;
    }
    value /= step;
    unit = name;
  }
  return `${Math.floor(value)} ${unit} trước`;
}

/** PT4M13S -> "4:13" */
export function formatDuration(iso?: string): string {
  if (!iso) return '';
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return '';
  const h = Number(m[1] || 0);
  const min = Number(m[2] || 0);
  const s = Number(m[3] || 0);
  const pad = (x: number) => String(x).padStart(2, '0');
  return h > 0 ? `${h}:${pad(min)}:${pad(s)}` : `${min}:${pad(s)}`;
}
