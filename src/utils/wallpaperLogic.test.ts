import test from "node:test";
import assert from "node:assert/strict";
import {
  getWetonJawa,
  clientToCanvasContain,
  classifyWmoWeather,
  resolveDayPhase,
  resolveRealtimeAtmosphere,
  formatCountdownDays,
  computeCoverCrop,
  quantizePixelChannel,
  computeCanvasSubRect,
  sanitizeShortcutUrl,
  computeDynamicCanvasLayout,
  parseLocalVoiceCommand,
  buildEmbeddedStatePatch,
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

test("classifyWmoWeather distinguishes clear, fog, drizzle, rain, heavy rain, snow, and thunderstorm", () => {
  assert.equal(classifyWmoWeather(0).kind, "cerah");
  assert.equal(classifyWmoWeather(2).kind, "cerah_berawan");
  assert.equal(classifyWmoWeather(3).kind, "berawan");
  assert.equal(classifyWmoWeather(45).kind, "kabut");
  assert.equal(classifyWmoWeather(53).kind, "gerimis");
  assert.equal(classifyWmoWeather(61).kind, "hujan");
  assert.equal(classifyWmoWeather(82).kind, "hujan_deras");
  assert.equal(classifyWmoWeather(73).kind, "salju");
  assert.equal(classifyWmoWeather(95).kind, "badai_petir");
});

test("resolveDayPhase and resolveRealtimeAtmosphere combine real-time phase and weather", () => {
  assert.equal(resolveDayPhase(340, 345, 1085), "fajar");
  assert.equal(resolveDayPhase(720, 345, 1085), "siang");
  assert.equal(resolveDayPhase(1070, 345, 1085), "senja");
  assert.equal(resolveDayPhase(1320, 345, 1085), "malam");

  const atmo = resolveRealtimeAtmosphere("auto", 800, {
    kind: "badai_petir",
    cloudCover: 95,
    windSpeed: 22,
    sunriseMinutes: 345,
    sunsetMinutes: 1085,
  });
  assert.deepEqual(atmo, {
    phase: "siang",
    weatherKind: "badai_petir",
    cloudCover: 95,
    windSpeed: 22,
  });

  const manual = resolveRealtimeAtmosphere("senja", 800, {
    kind: "badai_petir",
    cloudCover: 95,
    windSpeed: 22,
  });
  assert.equal(manual.phase, "senja");
  assert.equal(manual.weatherKind, "cerah_berawan");
});

test("formatCountdownDays formats future, today, and past targets", () => {
  assert.equal(formatCountdownDays("2026-12-27", "2026-12-13"), "H-14");
  assert.equal(formatCountdownDays("2026-12-13", "2026-12-13"), "Hari H!");
  assert.equal(formatCountdownDays("2026-12-10", "2026-12-13"), "H+3");
});

test("computeCoverCrop center-crops wide and tall photos into 40x30 pixel frame", () => {
  // Wide 16:9 image (1600x900) cropped to 4:3 -> sw=1200, sx=200
  const wide = computeCoverCrop(1600, 900, 40, 30);
  assert.equal(wide.sx, 200);
  assert.equal(wide.sy, 0);
  assert.equal(wide.sw, 1200);
  assert.equal(wide.sh, 900);

  // Portrait 3:4 image (600x800) cropped to 4:3 -> sh=450, sy=175
  const tall = computeCoverCrop(600, 800, 40, 30);
  assert.equal(tall.sx, 0);
  assert.equal(tall.sy, 175);
  assert.equal(tall.sw, 600);
  assert.equal(tall.sh, 450);
});

test("quantizePixelChannel snaps RGB channels cleanly to retro pixel steps", () => {
  assert.equal(quantizePixelChannel(0, 6), 0);
  assert.equal(quantizePixelChannel(255, 6), 255);
  assert.equal(quantizePixelChannel(127, 6), 102);
  assert.equal(quantizePixelChannel(130, 6), 153);
});

test("computeCanvasSubRect projects wall photo and note board frames accurately under object-fit contain", () => {
  const noteRect = computeCanvasSubRect(576, 500, { x: 214, y: 58, w: 54, h: 36 });
  assert.deepEqual(noteRect, {
    left: 428,
    top: 34 + 116,
    width: 108,
    height: 72,
  });
});

test("sanitizeShortcutUrl allows web and desktop URI protocols while blocking unsafe schemes", () => {
  assert.equal(sanitizeShortcutUrl("https://github.com"), "https://github.com");
  assert.equal(sanitizeShortcutUrl("vscode://"), "vscode://");
  assert.equal(sanitizeShortcutUrl("spotify://"), "spotify://");
  assert.equal(sanitizeShortcutUrl("notion.so"), "https://notion.so");
  assert.equal(sanitizeShortcutUrl("javascript:alert(1)"), null);
  assert.equal(sanitizeShortcutUrl("data:text/html,hi"), null);
});

test("computeDynamicCanvasLayout expands widescreen and tall stages edge-to-edge without cropping core room", () => {
  // Widescreen 1920x1080 center stage (~1250x750, ratio 1.67 > 4:3)
  const wide = computeDynamicCanvasLayout(1250, 750);
  assert.equal(wide.canvasH, 216);
  assert.equal(wide.canvasW, 360);
  assert.equal(wide.offsetX, 36);
  assert.equal(wide.offsetY, 0);

  // Taller stage (600x600, ratio 1.0 < 4:3)
  const tall = computeDynamicCanvasLayout(600, 600);
  assert.equal(tall.canvasW, 288);
  assert.equal(tall.canvasH, 288);
  assert.equal(tall.offsetX, 0);
  assert.ok(tall.offsetY > 0 && tall.offsetY < 72);
});

test("parseLocalVoiceCommand recognizes Indonesian wallpaper voice commands accurately", () => {
  assert.deepEqual(parseLocalVoiceCommand("matikan lampu meja"), { action: "lamp", value: false });
  assert.deepEqual(parseLocalVoiceCommand("nyalakan lampu"), { action: "lamp", value: true });
  assert.deepEqual(parseLocalVoiceCommand("mulai fokus sekarang"), { action: "pomo_start", mode: "focus" });
  assert.deepEqual(parseLocalVoiceCommand("istirahat sebentar"), { action: "pomo_start", mode: "short" });
  assert.deepEqual(parseLocalVoiceCommand("jeda timer"), { action: "pomo_pause" });
  assert.deepEqual(parseLocalVoiceCommand("mode langit senja"), { action: "sky", value: "senja" });
  assert.deepEqual(parseLocalVoiceCommand("bagaimana cuaca hari ini"), { action: "weather" });
  assert.deepEqual(parseLocalVoiceCommand("sekarang jam berapa dan weton apa"), { action: "time" });
  assert.deepEqual(parseLocalVoiceCommand("bacakan agenda hari ini"), { action: "agenda" });
  assert.deepEqual(parseLocalVoiceCommand("halo oren semangat ya"), { action: "chat" });
});

test("buildEmbeddedStatePatch embeds full user state safely and escapes closing script tags", () => {
  const html = `var EMBEDDED_INITIAL_STATE = null; // __EMBEDDED_STATE_END__\nvar EMBEDDED_FRAME_PHOTO = "";`;
  const patched = buildEmbeddedStatePatch(
    html,
    { userName: "Budi", notes: [{ id: "1", text: "</script>aman", color: "gold" }] },
    "data:image/jpeg;base64,ABC"
  );
  assert.ok(patched.includes('"userName":"Budi"'));
  assert.ok(patched.includes("<\\/script>aman"));
  assert.ok(!patched.includes("</script>aman"));
  assert.ok(patched.includes('var EMBEDDED_FRAME_PHOTO = "data:image/jpeg;base64,ABC";'));
});

