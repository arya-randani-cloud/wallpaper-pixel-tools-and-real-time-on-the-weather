export const HARI_ID = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;
export const NEPTU_HARI = [5, 4, 3, 7, 8, 6, 9] as const;
export const PASARAN_ID = ["Legi", "Pahing", "Pon", "Wage", "Kliwon"] as const;
export const NEPTU_PASARAN = [5, 9, 7, 4, 8] as const;

// Anchor: 17 Agustus 1945 = Jumat Legi
const WETON_ANCHOR_UTC_DAY = Math.floor(Date.UTC(1945, 7, 17) / 86400000);

export interface WetonInfo {
  hari: string;
  pasaran: string;
  label: string;
  neptuHari: number;
  neptuPasaran: number;
  neptuTotal: number;
}

export function getWetonJawa(year: number, monthIndex: number, day: number): WetonInfo {
  const targetUtcDay = Math.floor(Date.UTC(year, monthIndex, day) / 86400000);
  const dow = new Date(Date.UTC(year, monthIndex, day)).getUTCDay();
  const diff = targetUtcDay - WETON_ANCHOR_UTC_DAY;
  const pasaranIdx = ((diff % 5) + 5) % 5;
  const hari = HARI_ID[dow];
  const pasaran = PASARAN_ID[pasaranIdx];
  const neptuHari = NEPTU_HARI[dow];
  const neptuPasaran = NEPTU_PASARAN[pasaranIdx];
  return {
    hari,
    pasaran,
    label: `${hari} ${pasaran}`,
    neptuHari,
    neptuPasaran,
    neptuTotal: neptuHari + neptuPasaran,
  };
}

export interface RectBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function clientToCanvasContain(
  clientX: number,
  clientY: number,
  rect: RectBox,
  canvasW = 288,
  canvasH = 216
): { x: number; y: number } | null {
  const scale = Math.min(rect.width / canvasW, rect.height / canvasH);
  if (scale <= 0) return null;
  const renderW = canvasW * scale;
  const renderH = canvasH * scale;
  const offsetX = (rect.width - renderW) / 2;
  const offsetY = (rect.height - renderH) / 2;
  const cx = (clientX - rect.left - offsetX) / scale;
  const cy = (clientY - rect.top - offsetY) / scale;
  if (cx < 0 || cx > canvasW || cy < 0 || cy > canvasH) return null;
  return { x: cx, y: cy };
}

export type WeatherKind =
  | "cerah"
  | "cerah_berawan"
  | "berawan"
  | "kabut"
  | "gerimis"
  | "hujan"
  | "hujan_deras"
  | "badai_petir"
  | "salju";

export type DayPhase = "fajar" | "siang" | "senja" | "malam";

export function classifyWmoWeather(code: number): { text: string; kind: WeatherKind } {
  if (code === 0) return { text: "Cerah", kind: "cerah" };
  if (code === 1 || code === 2) return { text: "Cerah Berawan", kind: "cerah_berawan" };
  if (code === 3) return { text: "Mendung", kind: "berawan" };
  if (code === 45 || code === 48) return { text: "Berkabut", kind: "kabut" };
  if (code >= 51 && code <= 57) return { text: "Gerimis", kind: "gerimis" };
  if (code === 61 || code === 63 || code === 80 || code === 81) return { text: "Hujan", kind: "hujan" };
  if (code === 65 || code === 66 || code === 67 || code === 82) return { text: "Hujan Deras", kind: "hujan_deras" };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { text: "Salju", kind: "salju" };
  if (code >= 95) return { text: "Badai Petir", kind: "badai_petir" };
  return { text: "Berawan", kind: "berawan" };
}

export function resolveDayPhase(
  minutesOfDay: number,
  sunriseMinutes?: number | null,
  sunsetMinutes?: number | null
): DayPhase {
  const sr = typeof sunriseMinutes === "number" ? sunriseMinutes : 6 * 60;
  const ss = typeof sunsetMinutes === "number" ? sunsetMinutes : 18 * 60;
  if (minutesOfDay >= sr - 35 && minutesOfDay <= sr + 40) return "fajar";
  if (minutesOfDay >= ss - 45 && minutesOfDay <= ss + 35) return "senja";
  if (minutesOfDay > sr + 40 && minutesOfDay < ss - 45) return "siang";
  return "malam";
}

export function resolveRealtimeAtmosphere(
  skyMode: string,
  minutesOfDay: number,
  weather: {
    kind: WeatherKind;
    cloudCover: number;
    windSpeed: number;
    sunriseMinutes?: number | null;
    sunsetMinutes?: number | null;
  }
): { phase: DayPhase; weatherKind: WeatherKind; cloudCover: number; windSpeed: number } {
  if (skyMode === "siang") return { phase: "siang", weatherKind: "cerah_berawan", cloudCover: 28, windSpeed: 8 };
  if (skyMode === "senja") return { phase: "senja", weatherKind: "cerah_berawan", cloudCover: 40, windSpeed: 10 };
  if (skyMode === "malam") return { phase: "malam", weatherKind: "cerah", cloudCover: 18, windSpeed: 6 };
  if (skyMode === "hujan") return { phase: "malam", weatherKind: "hujan_deras", cloudCover: 92, windSpeed: 18 };
  return {
    phase: resolveDayPhase(minutesOfDay, weather.sunriseMinutes, weather.sunsetMinutes),
    weatherKind: weather.kind,
    cloudCover: Math.max(0, Math.min(100, weather.cloudCover)),
    windSpeed: Math.max(0, weather.windSpeed),
  };
}

export function formatCountdownDays(targetYmd: string, todayYmd: string): string {
  const [ty, tm, td] = targetYmd.split("-").map(Number);
  const [cy, cm, cd] = todayYmd.split("-").map(Number);
  const diff = Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(cy, cm - 1, cd)) / 86400000);
  if (diff > 0) return `H-${diff}`;
  if (diff === 0) return "Hari H!";
  return `H+${Math.abs(diff)}`;
}

export function computeCoverCrop(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number
): { sx: number; sy: number; sw: number; sh: number } {
  if (srcW <= 0 || srcH <= 0 || dstW <= 0 || dstH <= 0) {
    return { sx: 0, sy: 0, sw: Math.max(0, srcW), sh: Math.max(0, srcH) };
  }
  const srcRatio = srcW / srcH;
  const dstRatio = dstW / dstH;
  if (srcRatio > dstRatio) {
    const sw = srcH * dstRatio;
    return { sx: (srcW - sw) / 2, sy: 0, sw, sh: srcH };
  }
  const sh = srcW / dstRatio;
  return { sx: 0, sy: (srcH - sh) / 2, sw: srcW, sh };
}

export function quantizePixelChannel(value: number, levels = 6): number {
  const clamped = Math.max(0, Math.min(255, value));
  if (levels <= 1) return Math.round(clamped);
  const step = 255 / (levels - 1);
  return Math.round(Math.round(clamped / step) * step);
}

export function computeCanvasSubRect(
  containerW: number,
  containerH: number,
  subRect: { x: number; y: number; w: number; h: number },
  canvasW = 288,
  canvasH = 216
): RectBox | null {
  const scale = Math.min(containerW / canvasW, containerH / canvasH);
  if (scale <= 0) return null;
  const renderW = canvasW * scale;
  const renderH = canvasH * scale;
  const offsetX = (containerW - renderW) / 2;
  const offsetY = (containerH - renderH) / 2;
  return {
    left: offsetX + subRect.x * scale,
    top: offsetY + subRect.y * scale,
    width: subRect.w * scale,
    height: subRect.h * scale,
  };
}

export function sanitizeShortcutUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  // Reject unsafe executable/inline script schemes
  if (lower.startsWith("javascript:") || lower.startsWith("data:") || lower.startsWith("vbscript:")) {
    return null;
  }
  // Allow safe web URLs and desktop app URI protocols (e.g. vscode://, spotify://, discord://, ms-settings://, mailto:)
  if (/^[a-z][a-z0-9+.-]*:(\/\/)?/i.test(trimmed)) {
    return trimmed;
  }
  // Bare domain like "github.com" or "notion.so" -> default to https://
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return null;
}

export function computeDynamicCanvasLayout(
  stageW: number,
  stageH: number,
  coreW = 288,
  coreH = 216
): { canvasW: number; canvasH: number; offsetX: number; offsetY: number } {
  if (stageW <= 0 || stageH <= 0) {
    return { canvasW: coreW, canvasH: coreH, offsetX: 0, offsetY: 0 };
  }
  const stageRatio = stageW / stageH;
  const coreRatio = coreW / coreH;
  if (stageRatio >= coreRatio) {
    const canvasH = coreH;
    const canvasW = Math.max(coreW, Math.round(coreH * stageRatio));
    return {
      canvasW,
      canvasH,
      offsetX: Math.floor((canvasW - coreW) / 2),
      offsetY: 0,
    };
  }
  const canvasW = coreW;
  const canvasH = Math.max(coreH, Math.round(coreW / stageRatio));
  return {
    canvasW,
    canvasH,
    offsetX: 0,
    offsetY: Math.floor((canvasH - coreH) * 0.55),
  };
}

export type LocalVoiceCommand =
  | { action: "lamp"; value: boolean }
  | { action: "lamp_toggle" }
  | { action: "pomo_start"; mode: "focus" | "short" | "long" }
  | { action: "pomo_pause" }
  | { action: "sky"; value: "auto" | "siang" | "senja" | "malam" | "hujan" }
  | { action: "weather" }
  | { action: "time" }
  | { action: "agenda" }
  | { action: "notes" }
  | { action: "chat" };

export function parseLocalVoiceCommand(rawTranscript: string): LocalVoiceCommand {
  const t = (rawTranscript || "").toLowerCase().trim();
  if (!t) return { action: "chat" };

  if (/(mati|padam|tutup).*(lampu)|lampu.*(mati|off|padam)/.test(t)) {
    return { action: "lamp", value: false };
  }
  if (/(nyala|hidup|buka).*(lampu)|lampu.*(nyala|on|hidup)/.test(t)) {
    return { action: "lamp", value: true };
  }
  if (/\blampu\b/.test(t)) {
    return { action: "lamp_toggle" };
  }

  if (/(jeda|pause|hentikan|berhenti|stop).*(pomodoro|timer|fokus|rehat)/.test(t) || /^(jeda|pause)$/.test(t)) {
    return { action: "pomo_pause" };
  }
  if (/(rehat panjang|istirahat panjang|15 menit)/.test(t)) {
    return { action: "pomo_start", mode: "long" };
  }
  if (/(rehat|istirahat|break)/.test(t)) {
    return { action: "pomo_start", mode: "short" };
  }
  if (/(mulai|jalan|start).*(fokus|pomodoro|belajar|kerja)|\bpomodoro\b/.test(t)) {
    return { action: "pomo_start", mode: "focus" };
  }

  if (/(langit|mode|suasana).*(siang)/.test(t)) return { action: "sky", value: "siang" };
  if (/(langit|mode|suasana).*(senja|sore)/.test(t)) return { action: "sky", value: "senja" };
  if (/(langit|mode|suasana).*(malam)/.test(t)) return { action: "sky", value: "malam" };
  if (/(langit|mode|suasana).*(hujan)/.test(t)) return { action: "sky", value: "hujan" };
  if (/(langit|mode|suasana).*(auto|otomatis|asli)/.test(t)) return { action: "sky", value: "auto" };

  if (/(cuaca|suhu|temperatur|mendung|hujan nggak|panas nggak)/.test(t)) {
    return { action: "weather" };
  }
  if (/(jam berapa|pukul berapa|tanggal berapa|hari apa|weton|neptu)/.test(t)) {
    return { action: "time" };
  }
  if (/(agenda|tugas|to-do|todo|kerjaan)/.test(t)) {
    return { action: "agenda" };
  }
  if (/(catatan|note|bingkai)/.test(t)) {
    return { action: "notes" };
  }

  return { action: "chat" };
}

export function buildEmbeddedStatePatch(
  htmlSource: string,
  stateSnapshot: Record<string, unknown>,
  framePhoto: string | null
): string {
  const safeStateJson = JSON.stringify(stateSnapshot).replace(/<\//g, "<\\/");
  const safePhotoJson = JSON.stringify(framePhoto || "").replace(/<\//g, "<\\/");
  let patched = htmlSource.replace(
    /var EMBEDDED_INITIAL_STATE = [\s\S]*?;\s*\/\/\s*__EMBEDDED_STATE_END__/,
    `var EMBEDDED_INITIAL_STATE = ${safeStateJson}; // __EMBEDDED_STATE_END__`
  );
  patched = patched.replace(
    /var EMBEDDED_FRAME_PHOTO = "[^"]*";/,
    `var EMBEDDED_FRAME_PHOTO = ${safePhotoJson};`
  );
  return patched;
}
