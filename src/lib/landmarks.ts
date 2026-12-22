// Hand-drawn landmarks for the map. One small set of inks, so the fifteen drawings read as one series.
const R = "#c23b2a", Y = "#e8b23a", N = "#1b2a41", W = "#ffffff", T = "#3a7f74", B = "#4a7fa6", O = "#d0763a", G = "#4f7d55", S = "#e0cda6", P = "#75566f", K = "#4d5b70";
const shape = (d: string, f: string) => `<path d="${d}" fill="${f}"/>`;
const box = (x: number, y: number, w: number, h: number, f: string, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
const dot = (x: number, y: number, r: number, f: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const windows = (x: number, y: number, n: number, m: number, f = Y, gx = 8, gy = 10) => Array.from({ length: n * m }, (_, i) => box(x + (i % n) * gx, y + Math.floor(i / n) * gy, 3.6, 5, f, 1)).join("");
const line = (d: string, s: string, w = 2) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round"/>`;
/** Drawn on a 100 by 100 grid, standing on y = 100. Keyed by city_id. */
export const LANDMARKS: Record<string, string> = {
  toronto: box(12, 58, 18, 42, B, 1) +
    windows(16, 63, 2, 3) +
    box(72, 48, 17, 52, T, 1) +
    windows(75.5, 53, 2, 4) +
    shape("M50 100Q50 78 74 78Q90 78 90 100Z", W) +
    line("M58 100Q60 80 72 78M82 100Q82 84 74 78", "#a9b8c6") +
    shape("M42 100L47.5 34H52.5L58 100Z", N) +
    shape("M37 36Q50 46 63 36L60 27H40Z", R) +
    box(41, 23, 18, 5, N, 2) +
    box(47, 14, 6, 10, N) +
    box(49, 0, 2, 16, R),
  montreal: line("M34 100L38 86M66 100L62 86", N, 5) +
    dot(50, 54, 40, T) +
    line("M50 14V94M10 54H90M16 34H84M16 74H84M50 14Q18 54 50 94M50 14Q82 54 50 94M22 26L78 82M78 26L22 82", "#d5e6df", 1.8) +
    box(38, 60, 24, 14, Y, 2) +
    box(24, 95, 52, 5, N, 2),
  vancouver: shape("M0 78L22 34L36 56L54 22L76 58L86 44L100 78Z", B) +
    shape("M22 34L30 47L23 50L16 46ZM54 22L64 38L55 43L46 37Z", W) +
    box(4, 80, 92, 12, N, 2) + [8, 25, 42, 59, 76].map((x) => shape(`M${x} 80Q${x + 3} 62 ${x + 8} 50Q${x + 12} 64 ${x + 17} 80Z`, W) +
    line(`M${x + 8} 50V80`, "#a9b8c6", 1.4)).join("") +
    box(0, 92, 100, 8, T, 3),
  ottawa: box(6, 66, 88, 34, S) +
    shape("M4 66L12 52H88L96 66Z", G) +
    windows(12, 74, 3, 2, N) +
    windows(68, 74, 3, 2, N) +
    box(38, 30, 24, 70, "#cdb384") +
    shape("M36 30L50 2L64 30Z", G) +
    box(49, 0, 2, 6, R) +
    dot(50, 42, 7, W) +
    line("M50 38V42H53", N, 1.6) +
    shape("M44 100V84Q50 74 56 84V100Z", N),
  calgary: shape("M4 100V80Q28 98 52 80V100Z", W) +
    shape("M0 72Q28 98 56 72V82Q28 106 0 82Z", K) +
    shape("M64 100L69 36H75L80 100Z", S) +
    shape("M54 26H90L83 40H61Z", R) +
    box(58, 18, 28, 8, N, 2) +
    shape("M66 18Q72 6 78 18Z", R) +
    box(71, 0, 2, 10, N),
  edmonton: shape("M8 100L30 50L52 100Z", T) +
    shape("M30 50L52 100H38Z", "#2b645c") +
    shape("M34 100L60 28L86 100Z", B) +
    shape("M60 28L86 100H70Z", "#38678a") +
    shape("M66 100L82 62L99 100Z", Y) +
    shape("M82 62L99 100H88Z", "#c08f22") +
    line("M19 76H41M46 66H74M40 84H80M74 82H91", "#ffffffa0", 1.8),
  winnipeg: shape("M0 84Q50 70 100 84V91Q50 77 0 91Z", N) +
    shape("M47 92L54 4H58L60 92Z", W) + [8, 18, 28, 38].map((x) => line(`M56 ${8 + x / 3}L${x} ${83 - x / 8}`, R, 1.7)).join("") + [94, 86, 78, 70].map((x) => line(`M56 ${8 + (100 - x) / 3}L${x} ${83 - (100 - x) / 8}`, R, 1.7)).join("") +
    shape("M42 80H66L62 70H46Z", Y) +
    box(0, 92, 100, 8, B, 3),
  quebec: box(6, 62, 88, 38, "#b5694a") +
    shape("M4 62L14 44H86L96 62Z", G) +
    box(34, 36, 32, 64, "#a2563a") +
    shape("M31 38L42 6H58L69 38Z", "#4d8a72") +
    box(41, 3, 18, 4, S, 1) +
    box(8, 50, 14, 50, "#a2563a") +
    shape("M6 52L15 26L24 52Z", "#4d8a72") +
    box(78, 50, 14, 50, "#a2563a") +
    shape("M76 52L85 26L94 52Z", "#4d8a72") +
    windows(39, 46, 3, 4) +
    windows(12, 60, 1, 3) +
    windows(83, 60, 1, 3) +
    windows(26, 70, 1, 2) +
    windows(70, 70, 1, 2),
  hamilton: shape("M4 100V34Q18 22 34 28V100Z", "#8a6a4f") +
    shape("M66 100V28Q84 22 96 36V100Z", "#75573f") +
    shape("M34 28H66V88H34Z", "#a4826a") +
    shape("M38 28Q50 22 62 28L64 90H36Z", W) +
    line("M44 34V82M50 30V86M56 34V82", "#9dc0d6", 2.4) +
    shape("M2 34Q10 12 20 26Q30 8 38 28Q20 30 2 34ZM98 36Q92 12 80 24Q70 8 62 28Q82 28 98 36Z", G) +
    shape("M10 100Q50 78 90 100Z", B) +
    line("M34 92Q42 86 50 91Q58 86 66 92", W, 2.4),
  waterloo: shape("M12 74Q22 50 56 56Q78 60 94 50Q90 84 56 86Q22 88 12 74Z", "#8b6b4e") +
    shape("M40 66Q64 58 88 60Q74 78 50 76Z", "#6d5139") +
    shape("M16 78Q34 90 60 85Q40 74 24 66Z", S) +
    shape("M14 72Q6 56 16 40Q22 28 16 18Q24 6 34 14Q40 22 34 40Q28 54 34 62Z", "#20262e") +
    shape("M22 26Q30 20 35 28L31 34Q24 34 22 26Z", W) +
    shape("M19 14L4 20L18 23Z", "#20262e") +
    dot(22, 17, 1.8, W) +
    line("M46 86V98M40 98H50M60 85V98M54 98H64", O, 3.4),
  london: box(10, 60, 80, 40, "#c3b1c1") +
    shape("M8 60V54H16V60M24 60V54H32V60M68 60V54H76V60M84 60V54H92V60", "#c3b1c1") +
    box(33, 24, 34, 76, P) +
    shape("M31 26V14H38V20H46V14H54V20H62V14H69V26Z", "#573d56") +
    box(49, 0, 2, 16, N) +
    shape("M51 1L66 5L51 9Z", Y) +
    shape("M43 60V42Q50 32 57 42V60Z", Y) +
    shape("M42 100V82Q50 70 58 82V100Z", N) +
    windows(15, 70, 2, 2, P) +
    windows(74, 70, 2, 2, P),
  halifax: shape("M2 100Q12 80 32 84Q50 76 70 84Q90 80 98 100Z", "#939c9f") +
    shape("M36 86L42 32H58L64 86Z", W) +
    shape("M39.6 54H60.4L62 68H38Z", R) +
    box(38, 28, 24, 5, N, 1) +
    box(42, 14, 16, 14, Y) +
    line("M50 14V28M42 21H58", N, 1.5) +
    shape("M39 14L50 2L61 14Z", R) +
    shape("M42 18L6 8V26ZM58 18L94 8V26Z", "#f6e2a6") +
    box(47, 74, 6, 12, N, 2),
  victoria: shape("M44 92Q50 60 48 44Q30 40 10 14Q34 12 50 34Q66 12 90 14Q70 40 52 44Q52 62 60 92Z", "#20262e") +
    shape("M20 20Q36 22 47 40Q32 36 20 20ZM80 20Q64 22 53 40Q68 36 80 20Z", W) +
    shape("M0 100V88Q12 78 25 88Q38 98 50 88Q62 78 75 88Q88 98 100 88V100Z", B) +
    dot(28, 70, 3, W) +
    dot(72, 74, 3, W) +
    dot(66, 62, 2, W),
  saskatoon: shape("M20 100V46L30 32V14H58V32L68 46V100Z", R) +
    shape("M27 16L44 4L61 16Z", N) +
    box(66, 66, 26, 34, "#983325") +
    shape("M63 68L79 54L95 68Z", N) +
    box(36, 44, 16, 12, W, 1) +
    box(38, 78, 12, 22, N) + [4, 11, 84, 92].map((x) => line(`M${x} 100V78`, "#a87c1c", 1.6) +
    shape(`M${x} 66Q${x + 5} 73 ${x} 84Q${x - 5} 73 ${x} 66Z`, Y)).join(""),
  kingston: shape("M52 4V70H90Q82 28 52 4Z", W) +
    shape("M47 14V70H16Q22 40 47 14Z", Y) +
    line("M49.5 0V78", N, 3) +
    shape("M50 0L64 4L50 8Z", R) +
    shape("M10 76H92Q84 94 70 94H28Q14 94 10 76Z", R) +
    box(24, 81, 54, 3, W, 1) +
    shape("M0 100V93Q12 86 25 93Q38 100 50 93Q62 86 75 93Q88 100 100 93V100Z", B),
};

export interface Spot {
  /** Centre of the drawing. */
  x: number;
  /** The line it stands on; the name goes underneath. */
  y: number;
  /** Where the line from the city's dot meets the drawing. */
  end: [number, number];
}

/** Hand-placed in map units so nothing overlaps; southern Ontario fans out over the lakes and New York State. */
export const SPOTS: Record<string, Spot> = {
  vancouver: { x: 100, y: 962, end: [104, 1002] },
  victoria: { x: 88, y: 1240, end: [90, 1112] },
  edmonton: { x: 334, y: 900, end: [340, 940] },
  calgary: { x: 296, y: 1248, end: [300, 1118] },
  saskatoon: { x: 505, y: 978, end: [490, 1018] },
  winnipeg: { x: 668, y: 1072, end: [660, 1112] },
  ottawa: { x: 985, y: 1105, end: [1040, 1140] },
  quebec: { x: 1200, y: 1052, end: [1212, 1092] },
  montreal: { x: 1352, y: 1366, end: [1300, 1262] },
  halifax: { x: 1512, y: 1366, end: [1490, 1240] },
  kingston: { x: 1408, y: 1570, end: [1362, 1470] },
  toronto: { x: 1236, y: 1586, end: [1226, 1456] },
  hamilton: { x: 1072, y: 1590, end: [1070, 1462] },
  london: { x: 904, y: 1578, end: [930, 1448] },
  waterloo: { x: 846, y: 1376, end: [908, 1330] },
};
