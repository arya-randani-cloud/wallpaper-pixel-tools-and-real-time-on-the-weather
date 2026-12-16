import test from "node:test";
import assert from "node:assert/strict";
import {
  getWetonJawa,
  clientToCanvasContain,
  resolveSkyMode,
  formatCountdownDays,
  classifyWmoWeather,
  resolveDayPhase,
  resolveRealtimeAtmosphere,
  computeCityLocalMinutes,
  computeCanvasSubRect,
  computeDynamicPixelGrid,
  resolveGifSceneState,
  sanitizeShortcutUrl,
} from "./wallpaperLogic";

test("Weton Jawa anchor: 17 Agustus 1945 is Jumat Legi with Neptu 11", () => {
  const w = getWetonJawa(1945, 7, 17);
  assert.equal(w.label, "Jumat Legi");
  assert.equal(w.neptuHari, 6);
  assert.equal(w.neptuPasaran, 5);
  assert.equal(w.neptuTotal, 11);
});

test("Weton Jawa adjacent dates cycle Pasaran properly before and after anchor", () => {
  const prev = getWetonJawa(1945, 7, 16);
  assert.equal(prev.label, "Kamis Kliwon");
  assert.equal(prev.neptuTotal, 16);

  const next = getWetonJawa(1945, 7, 18);
  assert.equal(next.label, "Sabtu Pahing");
  assert.equal(next.neptuTotal, 18);

  // Full 35-day Selapan cycle returns to Jumat Legi
  const selapan = getWetonJawa(1945, 8, 21);
  assert.equal(selapan.label, "Jumat Legi");
});

test("clientToCanvasContain maps pillarboxed and letterboxed coordinates accurately", () => {
  const wideRect = { left: 100, top: 50, width: 1000, height: 432 };
  assert.equal(clientToCanvasContain(150, 100, wideRect), null);
  const center = clientToCanvasContain(100 + 500, 50 + 216, wideRect);
  assert.deepEqual(center, { x: 144, y: 108 });

  const tallRect = { left: 0, top: 0, width: 576, height: 800 };
  const topLeft = clientToCanvasContain(0, 184, tallRect);
  assert.deepEqual(topLeft, { x: 0, y: 0 });
});

test("resolveSkyMode handles manual overrides, time of day, and live weather", () => {
  assert.equal(resolveSkyMode("senja", 10, "rain"), "senja");
  assert.equal(resolveSkyMode("auto", 11, "rain"), "hujan");
  assert.equal(resolveSkyMode("auto", 11, "cloudy"), "mendung");
  assert.equal(resolveSkyMode("auto", 11, "clear"), "siang");
  assert.equal(resolveSkyMode("auto", 17, "clear"), "senja");
  assert.equal(resolveSkyMode("auto", 22, "clear"), "malam");
  assert.equal(resolveSkyMode("auto", 3, "clear"), "malam");
});

test("classifyWmoWeather distinguishes clear, partly cloudy, overcast, fog, drizzle, rain, heavy rain, snow, and thunderstorm", () => {
  assert.equal(classifyWmoWeather(0).kind, "clear");
  assert.equal(classifyWmoWeather(2).kind, "partly_cloudy");
  assert.equal(classifyWmoWeather(3).kind, "overcast");
  assert.equal(classifyWmoWeather(45).kind, "fog");
  assert.equal(classifyWmoWeather(53).kind, "drizzle");
  assert.equal(classifyWmoWeather(61).kind, "rain");
  assert.equal(classifyWmoWeather(82).kind, "heavy_rain");
  assert.equal(classifyWmoWeather(73).kind, "snow");
  assert.equal(classifyWmoWeather(95).kind, "thunderstorm");
  assert.ok(classifyWmoWeather(95).lightningLevel >= 0.9);
  assert.ok(classifyWmoWeather(82).rainIntensity > classifyWmoWeather(53).rainIntensity);
});

test("resolveDayPhase computes dawn, day, sunset, night, and sun arc progress", () => {
  const dawn = resolveDayPhase(6 * 60, 5 * 60 + 50, 18 * 60);
  assert.equal(dawn.phase, "fajar");

  const noon = resolveDayPhase(12 * 60, 6 * 60, 18 * 60);
  assert.equal(noon.phase, "siang");
  assert.equal(noon.sunProgress, 0.5);

  const sunset = resolveDayPhase(17 * 60 + 40, 6 * 60, 18 * 60);
  assert.equal(sunset.phase, "senja");

  const night = resolveDayPhase(22 * 60, 6 * 60, 18 * 60);
  assert.equal(night.phase, "malam");
});

test("resolveRealtimeAtmosphere uses city timezone, real-time cloud cover, wind speed, and precipitation", () => {
  // 2026-12-13T05:00:00Z -> UTC+7 (Bandung) is 12:00 noon
  const utcDate = new Date("2026-12-13T05:00:00Z");
  assert.equal(computeCityLocalMinutes(utcDate, 7 * 3600), 12 * 60);

  const liveStorm = resolveRealtimeAtmosphere("auto", utcDate, {
    weather_code: 95,
    wind_speed_10m: 32,
    cloud_cover: 95,
    precipitation: 9.5,
    is_day: 1,
    utc_offset_seconds: 7 * 3600,
    sunrise: "2026-12-13T05:35",
    sunset: "2026-12-13T18:02",
  });
  assert.equal(liveStorm.isLive, true);
  assert.equal(liveStorm.dayPhase, "siang");
  assert.equal(liveStorm.weatherKind, "thunderstorm");
  assert.equal(liveStorm.rainIntensity, 1);
  assert.equal(liveStorm.lightningLevel, 1);
  assert.ok(liveStorm.windFactor > 2);

  // Same UTC instant in UTC-5 (New York = 00:00 midnight) with snow
  const nySnow = resolveRealtimeAtmosphere("auto", utcDate, {
    weather_code: 73,
    wind_speed_10m: 14,
    cloud_cover: 88,
    precipitation: 1.8,
    is_day: 0,
    utc_offset_seconds: -5 * 3600,
    sunrise: "2026-12-13T07:12",
    sunset: "2026-12-13T16:28",
  });
  assert.equal(nySnow.dayPhase, "malam");
  assert.equal(nySnow.weatherKind, "snow");
  assert.ok(nySnow.snowIntensity > 0.5);

  // Manual override still works cleanly
  const manualSunset = resolveRealtimeAtmosphere("senja", utcDate, {
    weather_code: 95,
    wind_speed_10m: 30,
    cloud_cover: 100,
    is_day: 1,
    utc_offset_seconds: 7 * 3600,
  });
  assert.equal(manualSunset.isLive, false);
  assert.equal(manualSunset.dayPhase, "senja");
  assert.equal(manualSunset.weatherKind, "partly_cloudy");
});

test("formatCountdownDays formats future, today, and past targets", () => {
  assert.equal(formatCountdownDays("2026-12-27", "2026-12-13"), "H-14");
  assert.equal(formatCountdownDays("2026-12-13", "2026-12-13"), "Hari H!");
  assert.equal(formatCountdownDays("2026-12-10", "2026-12-13"), "H+3");
});

test("computeCanvasSubRect projects wall photo frame accurately under object-fit contain", () => {
  // Exact 2x scale in wide pillarboxed stage (1000x432 -> renderW=576, offsetX=212, offsetY=0)
  const frame = { x: 220, y: 30, w: 40, h: 30 };
  const wide = computeCanvasSubRect(frame, 1000, 432);
  assert.deepEqual(wide, { left: 212 + 440, top: 60, width: 80, height: 60 });

  // Exact 2x scale in tall letterboxed stage (576x800 -> renderH=432, offsetX=0, offsetY=184)
  const tall = computeCanvasSubRect(frame, 576, 800);
  assert.deepEqual(tall, { left: 440, top: 184 + 60, width: 80, height: 60 });
});

test("sanitizeShortcutUrl accepts web and desktop app URI schemes while blocking unsafe schemes", () => {
  assert.equal(sanitizeShortcutUrl("github.com"), "https://github.com/");
  assert.equal(sanitizeShortcutUrl("https://youtube.com"), "https://youtube.com/");
  assert.equal(sanitizeShortcutUrl("vscode://file/C:/projects"), "vscode://file/C:/projects");
  assert.equal(sanitizeShortcutUrl("spotify:"), "spotify:");
  assert.equal(sanitizeShortcutUrl("ms-settings:display"), "ms-settings:display");
  assert.equal(sanitizeShortcutUrl("javascript:alert(1)"), null);
  assert.equal(sanitizeShortcutUrl("data:text/html,<script>alert(1)</script>"), null);
  assert.equal(sanitizeShortcutUrl("   "), null);
});

test("computeDynamicPixelGrid expands pixel canvas edge-to-edge while preserving full core room", () => {
  // Widescreen stage (1428x838) extends horizontally and centers the 288px core room
  const wide = computeDynamicPixelGrid(1428, 838);
  assert.equal(wide.gridH, 230);
  assert.ok(wide.gridW > 380 && wide.gridW < 400);
  assert.ok(wide.offsetX >= 46);
  assert.ok(wide.gridH - (wide.offsetY + 216) >= 12);

  // Narrower/taller stage (1028x838) keeps core width 288 and extends vertically with floor pad
  const tall = computeDynamicPixelGrid(1028, 838);
  assert.equal(tall.gridW, 288);
  assert.equal(tall.offsetX, 0);
  assert.ok(tall.gridH >= 234);
  assert.ok(tall.gridH - (tall.offsetY + 216) >= 12);
});

test("resolveGifSceneState selects matching GIF for time-of-day and adapts grading for live weather", () => {
  const clearDay = resolveGifSceneState({
    dayPhase: "siang",
    weatherKind: "clear",
    cloudCover: 0.1,
    rainIntensity: 0,
    snowIntensity: 0,
    fogDensity: 0,
    lightningLevel: 0,
  }, "auto");
  assert.equal(clearDay.gifKey, "siang");
  assert.equal(clearDay.filterCss, "none");

  const sunset = resolveGifSceneState({
    dayPhase: "senja",
    weatherKind: "partly_cloudy",
    cloudCover: 0.35,
    rainIntensity: 0,
    snowIntensity: 0,
    fogDensity: 0,
    lightningLevel: 0,
  }, "auto");
  assert.equal(sunset.gifKey, "senja");

  const dawn = resolveGifSceneState({
    dayPhase: "fajar",
    weatherKind: "clear",
    cloudCover: 0.2,
    rainIntensity: 0,
    snowIntensity: 0,
    fogDensity: 0,
    lightningLevel: 0,
  }, "auto");
  assert.equal(dawn.gifKey, "senja");
  assert.equal(dawn.sceneLabel, "Fajar");

  const rainyDay = resolveGifSceneState({
    dayPhase: "siang",
    weatherKind: "rain",
    cloudCover: 0.95,
    rainIntensity: 0.72,
    snowIntensity: 0,
    fogDensity: 0.25,
    lightningLevel: 0,
  }, "auto");
  assert.equal(rainyDay.gifKey, "siang");
  assert.notEqual(rainyDay.filterCss, "none");
  assert.ok(rainyDay.rainIntensity > 0.5);

  const manualRain = resolveGifSceneState({
    dayPhase: "siang",
    weatherKind: "rain",
    cloudCover: 0.95,
    rainIntensity: 0.8,
    snowIntensity: 0,
    fogDensity: 0.2,
    lightningLevel: 0.2,
  }, "hujan");
  assert.equal(manualRain.gifKey, "malam");
  assert.equal(manualRain.sceneLabel, "Malam Hujan");
});
