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

export type DayPhase = "fajar" | "siang" | "senja" | "malam";

export type WeatherKind =
  | "clear"
  | "partly_cloudy"
  | "overcast"
  | "fog"
  | "drizzle"
  | "rain"
  | "heavy_rain"
  | "snow"
  | "thunderstorm";

export interface WmoWeatherClassification {
  text: string;
  kind: WeatherKind;
  cond: "clear" | "cloudy" | "rain";
  icon: "sun" | "partly" | "cloud" | "fog" | "drizzle" | "rain" | "snow" | "storm";
  defaultCloudCover: number;
  rainIntensity: number;
  snowIntensity: number;
  fogDensity: number;
  lightningLevel: number;
}

export function classifyWmoWeather(code: number): WmoWeatherClassification {
  if (code === 0) {
    return {
      text: "Cerah",
      kind: "clear",
      cond: "clear",
      icon: "sun",
      defaultCloudCover: 0.08,
      rainIntensity: 0,
      snowIntensity: 0,
      fogDensity: 0,
      lightningLevel: 0,
    };
  }
  if (code === 1 || code === 2) {
    return {
      text: code === 1 ? "Sebagian Cerah" : "Cerah Berawan",
      kind: "partly_cloudy",
      cond: "clear",
      icon: "partly",
      defaultCloudCover: code === 1 ? 0.3 : 0.55,
      rainIntensity: 0,
      snowIntensity: 0,
      fogDensity: 0,
      lightningLevel: 0,
    };
  }
  if (code === 3) {
    return {
      text: "Berawan Tebal",
      kind: "overcast",
      cond: "cloudy",
      icon: "cloud",
      defaultCloudCover: 0.92,
      rainIntensity: 0,
      snowIntensity: 0,
      fogDensity: 0.12,
      lightningLevel: 0,
    };
  }
  if (code === 45 || code === 48) {
    return {
      text: code === 48 ? "Kabut Tebal" : "Berkabut",
      kind: "fog",
      cond: "cloudy",
      icon: "fog",
      defaultCloudCover: 0.78,
      rainIntensity: 0,
      snowIntensity: 0,
      fogDensity: code === 48 ? 0.92 : 0.72,
      lightningLevel: 0,
    };
  }
  if (code >= 51 && code <= 57) {
    return {
      text: "Gerimis",
      kind: "drizzle",
      cond: "rain",
      icon: "drizzle",
      defaultCloudCover: 0.85,
      rainIntensity: code >= 55 ? 0.42 : 0.28,
      snowIntensity: 0,
      fogDensity: 0.22,
      lightningLevel: 0,
    };
  }
  if (code === 65 || code === 67 || code === 82) {
    return {
      text: "Hujan Deras",
      kind: "heavy_rain",
      cond: "rain",
      icon: "rain",
      defaultCloudCover: 0.98,
      rainIntensity: 0.92,
      snowIntensity: 0,
      fogDensity: 0.34,
      lightningLevel: 0.15,
    };
  }
  if ((code >= 61 && code <= 66) || code === 80 || code === 81) {
    return {
      text: code === 61 || code === 80 ? "Hujan Ringan" : "Hujan Sedang",
      kind: "rain",
      cond: "rain",
      icon: "rain",
      defaultCloudCover: 0.9,
      rainIntensity: code === 61 || code === 80 ? 0.55 : 0.72,
      snowIntensity: 0,
      fogDensity: 0.22,
      lightningLevel: 0,
    };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return {
      text: code === 75 || code === 86 ? "Salju Lebat" : "Bersalju",
      kind: "snow",
      cond: "cloudy",
      icon: "snow",
      defaultCloudCover: 0.85,
      rainIntensity: 0,
      snowIntensity: code === 75 || code === 86 ? 0.9 : 0.58,
      fogDensity: 0.28,
      lightningLevel: 0,
    };
  }
  if (code >= 95) {
    return {
      text: code >= 96 ? "Badai Petir Hebat" : "Badai Petir",
      kind: "thunderstorm",
      cond: "rain",
      icon: "storm",
      defaultCloudCover: 1,
      rainIntensity: 1,
      snowIntensity: 0,
      fogDensity: 0.38,
      lightningLevel: 1,
    };
  }
  return {
    text: "Berawan",
    kind: "overcast",
    cond: "cloudy",
    icon: "cloud",
    defaultCloudCover: 0.7,
    rainIntensity: 0,
    snowIntensity: 0,
    fogDensity: 0.08,
    lightningLevel: 0,
  };
}

export function parseIsoLocalMinutes(isoLike?: string | null): number | null {
  if (!isoLike || typeof isoLike !== "string") return null;
  const match = isoLike.match(/T(\d{2}):(\d{2})/);
  if (!match) return null;
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
  return hh * 60 + mm;
}

export function resolveDayPhase(
  localMinutes: number,
  sunriseMinutes?: number | null,
  sunsetMinutes?: number | null,
  isDayFlag?: number | null
): { phase: DayPhase; sunProgress: number } {
  const sr = typeof sunriseMinutes === "number" && Number.isFinite(sunriseMinutes) ? sunriseMinutes : 355; // 05:55
  const ss = typeof sunsetMinutes === "number" && Number.isFinite(sunsetMinutes) ? sunsetMinutes : 1075; // 17:55
  const daySpan = Math.max(60, ss - sr);
  const rawProgress = (localMinutes - sr) / daySpan;
  const sunProgress = Math.max(0, Math.min(1, rawProgress));

  if (localMinutes >= sr - 35 && localMinutes <= sr + 45) {
    return { phase: "fajar", sunProgress };
  }
  if (localMinutes >= ss - 55 && localMinutes <= ss + 35) {
    return { phase: "senja", sunProgress };
  }
  if (localMinutes > sr + 45 && localMinutes < ss - 55) {
    return { phase: "siang", sunProgress };
  }
  if (isDayFlag === 1 && localMinutes >= sr - 60 && localMinutes <= ss + 60) {
    return { phase: "siang", sunProgress };
  }
  return { phase: "malam", sunProgress };
}

export interface LiveWeatherInput {
  weather_code: number;
  wind_speed_10m?: number;
  cloud_cover?: number;
  precipitation?: number;
  is_day?: number;
  utc_offset_seconds?: number;
  sunrise?: string | null;
  sunset?: string | null;
}

export interface RealtimeAtmosphere {
  dayPhase: DayPhase;
  weatherKind: WeatherKind;
  cloudCover: number;
  rainIntensity: number;
  snowIntensity: number;
  fogDensity: number;
  lightningLevel: number;
  windFactor: number;
  sunProgress: number;
  isLive: boolean;
  label: string;
}

export function computeCityLocalMinutes(now: Date, utcOffsetSeconds?: number | null): number {
  if (typeof utcOffsetSeconds === "number" && Number.isFinite(utcOffsetSeconds)) {
    const shifted = new Date(now.getTime() + utcOffsetSeconds * 1000);
    return shifted.getUTCHours() * 60 + shifted.getUTCMinutes();
  }
  return now.getHours() * 60 + now.getMinutes();
}

export function resolveRealtimeAtmosphere(
  skyMode: string,
  now: Date,
  weather: LiveWeatherInput | null
): RealtimeAtmosphere {
  if (skyMode !== "auto") {
    if (skyMode === "siang") {
      return {
        dayPhase: "siang",
        weatherKind: "clear",
        cloudCover: 0.22,
        rainIntensity: 0,
        snowIntensity: 0,
        fogDensity: 0,
        lightningLevel: 0,
        windFactor: 1,
        sunProgress: 0.55,
        isLive: false,
        label: "Preview Siang Cerah",
      };
    }
    if (skyMode === "senja") {
      return {
        dayPhase: "senja",
        weatherKind: "partly_cloudy",
        cloudCover: 0.42,
        rainIntensity: 0,
        snowIntensity: 0,
        fogDensity: 0.08,
        lightningLevel: 0,
        windFactor: 1.05,
        sunProgress: 0.94,
        isLive: false,
        label: "Preview Senja",
      };
    }
    if (skyMode === "malam") {
      return {
        dayPhase: "malam",
        weatherKind: "clear",
        cloudCover: 0.16,
        rainIntensity: 0,
        snowIntensity: 0,
        fogDensity: 0,
        lightningLevel: 0,
        windFactor: 0.8,
        sunProgress: 0,
        isLive: false,
        label: "Preview Malam",
      };
    }
    // "hujan"
    return {
      dayPhase: "malam",
      weatherKind: "thunderstorm",
      cloudCover: 0.98,
      rainIntensity: 0.92,
      snowIntensity: 0,
      fogDensity: 0.28,
      lightningLevel: 0.85,
      windFactor: 1.75,
      sunProgress: 0,
      isLive: false,
      label: "Preview Hujan",
    };
  }

  const localMins = computeCityLocalMinutes(now, weather?.utc_offset_seconds);
  const srMins = parseIsoLocalMinutes(weather?.sunrise);
  const ssMins = parseIsoLocalMinutes(weather?.sunset);
  const { phase, sunProgress } = resolveDayPhase(localMins, srMins, ssMins, weather?.is_day);

  const cls = classifyWmoWeather(weather ? weather.weather_code : 0);
  const liveCloud =
    weather && typeof weather.cloud_cover === "number" && Number.isFinite(weather.cloud_cover)
      ? Math.max(0, Math.min(1, weather.cloud_cover / 100))
      : cls.defaultCloudCover;
  const cloudCover = Math.max(cls.defaultCloudCover * 0.5, liveCloud);

  let rainIntensity = cls.rainIntensity;
  if (weather && typeof weather.precipitation === "number" && weather.precipitation > 0 && cls.snowIntensity === 0) {
    const precipBoost = Math.min(1, 0.25 + weather.precipitation / 8);
    rainIntensity = Math.max(rainIntensity, precipBoost);
  }

  const windKmh =
    weather && typeof weather.wind_speed_10m === "number" && Number.isFinite(weather.wind_speed_10m)
      ? weather.wind_speed_10m
      : 8;
  const windFactor = Math.max(0.45, Math.min(2.8, 0.55 + windKmh / 18));

  const phaseLabel =
    phase === "fajar" ? "Fajar" :
    phase === "siang" ? "Siang" :
    phase === "senja" ? "Senja" : "Malam";

  return {
    dayPhase: phase,
    weatherKind: cls.kind,
    cloudCover,
    rainIntensity,
    snowIntensity: cls.snowIntensity,
    fogDensity: cls.fogDensity,
    lightningLevel: cls.lightningLevel,
    windFactor,
    sunProgress,
    isLive: true,
    label: `${cls.text} · ${phaseLabel}`,
  };
}

export function resolveSkyMode(
  skyMode: string,
  hour: number,
  weatherCondition: "clear" | "cloudy" | "rain"
): string {
  if (skyMode !== "auto") return skyMode;
  if (weatherCondition === "rain") return "hujan";
  if (hour >= 19 || hour < 5) return "malam";
  if (hour >= 16 && hour < 19) return "senja";
  if (weatherCondition === "cloudy") return "mendung";
  return "siang";
}

export function formatCountdownDays(targetYmd: string, todayYmd: string): string {
  const [ty, tm, td] = targetYmd.split("-").map(Number);
  const [cy, cm, cd] = todayYmd.split("-").map(Number);
  const diff = Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(cy, cm - 1, cd)) / 86400000);
  if (diff > 0) return `H-${diff}`;
  if (diff === 0) return "Hari H!";
  return `H+${Math.abs(diff)}`;
}

export interface CanvasSubRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ProjectedCssRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function computeCanvasSubRect(
  sub: CanvasSubRect,
  stageWidth: number,
  stageHeight: number,
  canvasW = 288,
  canvasH = 216
): ProjectedCssRect | null {
  const scale = Math.min(stageWidth / canvasW, stageHeight / canvasH);
  if (scale <= 0) return null;
  const renderW = canvasW * scale;
  const renderH = canvasH * scale;
  const offsetX = (stageWidth - renderW) / 2;
  const offsetY = (stageHeight - renderH) / 2;
  return {
    left: offsetX + sub.x * scale,
    top: offsetY + sub.y * scale,
    width: sub.w * scale,
    height: sub.h * scale,
  };
}

export interface DynamicPixelGrid {
  gridW: number;
  gridH: number;
  offsetX: number;
  offsetY: number;
}

export function computeDynamicPixelGrid(
  stageWidth: number,
  stageHeight: number,
  coreW = 288,
  coreH = 216,
  minBottomPad = 14
): DynamicPixelGrid {
  if (stageWidth <= 0 || stageHeight <= 0) {
    return { gridW: coreW, gridH: coreH + minBottomPad, offsetX: 0, offsetY: 2 };
  }
  const needH = coreH + minBottomPad;
  const stageRatio = stageWidth / stageHeight;
  const needRatio = coreW / needH;

  if (stageRatio >= needRatio) {
    const gridH = needH;
    const gridW = Math.max(coreW, Math.round(gridH * stageRatio));
    const offsetX = Math.floor((gridW - coreW) / 2);
    const offsetY = 2;
    return { gridW, gridH, offsetX, offsetY };
  }

  const gridW = coreW;
  const gridH = Math.max(needH, Math.round(gridW / stageRatio));
  const extraY = gridH - coreH - minBottomPad;
  const offsetY = Math.max(2, Math.floor(extraY * 0.45) + 2);
  return { gridW, gridH, offsetX: 0, offsetY };
}

export type SkyMode = "auto" | "siang" | "senja" | "malam" | "hujan";

export type GifSceneKey = "siang" | "senja" | "malam";

export interface GifSceneState {
  gifKey: GifSceneKey;
  filterCss: string;
  tintCss: string;
  rainIntensity: number;
  snowIntensity: number;
  fogDensity: number;
  lightningLevel: number;
  sceneLabel: string;
}

export function resolveGifSceneState(
  atmo: {
    dayPhase: DayPhase;
    weatherKind: WeatherKind;
    cloudCover: number;
    rainIntensity: number;
    snowIntensity: number;
    fogDensity: number;
    lightningLevel: number;
  },
  skyMode: SkyMode = "auto"
): GifSceneState {
  let gifKey: GifSceneKey;
  if (skyMode === "siang") {
    gifKey = "siang";
  } else if (skyMode === "senja") {
    gifKey = "senja";
  } else if (skyMode === "malam" || skyMode === "hujan") {
    gifKey = "malam";
  } else {
    if (atmo.dayPhase === "siang") gifKey = "siang";
    else if (atmo.dayPhase === "fajar" || atmo.dayPhase === "senja") gifKey = "senja";
    else gifKey = "malam";
  }

  let filterCss = "none";
  let tintCss = "transparent";

  if (atmo.weatherKind === "thunderstorm") {
    filterCss = gifKey === "siang"
      ? "brightness(0.56) saturate(0.58) contrast(1.12)"
      : "brightness(0.76) saturate(0.75) contrast(1.14)";
    tintCss = "rgba(18, 28, 52, 0.34)";
  } else if (atmo.rainIntensity >= 0.55) {
    filterCss = gifKey === "siang"
      ? "brightness(0.68) saturate(0.65) contrast(1.06)"
      : "brightness(0.84) saturate(0.82) contrast(1.06)";
    tintCss = "rgba(24, 38, 66, 0.26)";
  } else if (atmo.rainIntensity > 0) {
    filterCss = gifKey === "siang"
      ? "brightness(0.80) saturate(0.76)"
      : "brightness(0.90) saturate(0.88)";
    tintCss = "rgba(28, 44, 74, 0.16)";
  } else if (atmo.weatherKind === "snow") {
    filterCss = gifKey === "siang"
      ? "brightness(0.92) saturate(0.70) contrast(1.04)"
      : "brightness(0.94) saturate(0.78)";
    tintCss = "rgba(190, 212, 238, 0.14)";
  } else if (atmo.weatherKind === "fog") {
    filterCss = gifKey === "siang"
      ? "brightness(0.88) saturate(0.62) contrast(0.92)"
      : "brightness(0.92) saturate(0.72) contrast(0.92)";
    tintCss = "rgba(152, 170, 196, 0.22)";
  } else if (atmo.weatherKind === "overcast" || atmo.cloudCover >= 0.78) {
    filterCss = gifKey === "siang"
      ? "brightness(0.84) saturate(0.74) contrast(1.02)"
      : "brightness(0.92) saturate(0.86)";
    tintCss = "rgba(32, 46, 72, 0.14)";
  }

  const sceneLabel =
    skyMode === "hujan" ? "Malam Hujan" :
    gifKey === "siang" ? "Siang" :
    gifKey === "senja" ? (atmo.dayPhase === "fajar" ? "Fajar" : "Senja") :
    "Malam";

  return {
    gifKey,
    filterCss,
    tintCss,
    rainIntensity: atmo.rainIntensity,
    snowIntensity: atmo.snowIntensity,
    fogDensity: atmo.fogDensity,
    lightningLevel: atmo.lightningLevel,
    sceneLabel,
  };
}

const ALLOWED_SHORTCUT_PROTOCOLS = new Set([
  "http:",
  "https:",
  "vscode:",
  "spotify:",
  "discord:",
  "steam:",
  "figma:",
  "notion:",
  "slack:",
  "whatsapp:",
  "tg:",
  "ms-settings:",
  "ms-windows-store:",
  "calculator:",
  "mailto:",
  "file:",
]);

export function sanitizeShortcutUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (!ALLOWED_SHORTCUT_PROTOCOLS.has(parsed.protocol.toLowerCase())) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

