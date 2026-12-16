import "dotenv/config";
import express from "express";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer, WebSocket } from "ws";
import { GoogleGenAI, Modality } from "@google/genai";
import type { LiveServerMessage } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === "production";

const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

async function startServer() {
  const app = express();
  const server = http.createServer(app);

  // Serve self-contained standalone index.html with embedded GIF data URIs so offline Lively Wallpaper works with zero broken assets
  const EMBEDDED_GIF_PATHS = [
    "/assets/aistudio/1797307978845_a02874d1.gif",
    "/assets/aistudio/1797307634709_1f4e3a24.gif",
    "/assets/aistudio/1797307750938_5d0b3be8.gif",
  ];
  let cachedStandaloneHtml: string | null = null;
  let cachedHtmlMtimeMs = 0;

  // Serve public Firebase web config for index.html CDN ESM cloud sync
  app.get("/firebase-applet-config.json", (req, res, next) => {
    if ("import" in req.query || "raw" in req.query || "url" in req.query) {
      next();
      return;
    }
    const cfgPath = path.resolve(__dirname, "firebase-applet-config.json");
    if (!fs.existsSync(cfgPath)) {
      res.status(404).json({ error: "firebase-applet-config.json tidak ditemukan." });
      return;
    }
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.sendFile(cfgPath);
  });

  app.get("/api/standalone-html", (_req, res) => {
    const htmlPath = path.resolve(__dirname, "index.html");
    const cfgPath = path.resolve(__dirname, "firebase-applet-config.json");
    if (!fs.existsSync(htmlPath)) {
      res.status(404).json({ error: "index.html tidak ditemukan." });
      return;
    }
    try {
      const stat = fs.statSync(htmlPath);
      const cfgMtime = fs.existsSync(cfgPath) ? fs.statSync(cfgPath).mtimeMs : 0;
      const cacheKey = stat.mtimeMs + cfgMtime;
      if (!cachedStandaloneHtml || cacheKey !== cachedHtmlMtimeMs) {
        let html = fs.readFileSync(htmlPath, "utf-8");
        for (const webPath of EMBEDDED_GIF_PATHS) {
          const diskPath = path.resolve(__dirname, "public", webPath.replace(/^\/+/, ""));
          if (fs.existsSync(diskPath)) {
            const b64 = fs.readFileSync(diskPath).toString("base64");
            const dataUri = `data:image/gif;base64,${b64}`;
            html = html.split(`src="${webPath}"`).join(`src="${dataUri}"`);
          }
        }
        if (fs.existsSync(cfgPath)) {
          const safeCfg = fs.readFileSync(cfgPath, "utf-8").trim().replace(/<\//g, "<\\/");
          const cfgScript = `<script>window.__FIREBASE_CONFIG__=${safeCfg};</scr` + `ipt>`;
          html = html.replace("</head>", `  ${cfgScript}\n</head>`);
        }
        cachedStandaloneHtml = html;
        cachedHtmlMtimeMs = cacheKey;
      }
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader("Content-Disposition", 'attachment; filename="index.html"');
      res.send(cachedStandaloneHtml);
    } catch {
      res.status(500).json({ error: "Gagal menyiapkan file standalone wallpaper." });
    }
  });

  // WebSocket bridge for Gemini Live API (gemini-4-live)
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (request, socket, head) => {
    try {
      const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
      if (url.pathname === "/live") {
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit("connection", ws, request);
        });
      } else {
        socket.destroy();
      }
    } catch {
      socket.destroy();
    }
  });

  wss.on("connection", async (clientWs: WebSocket) => {
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === "MY_GEMINI_API_KEY") {
      clientWs.send(
        JSON.stringify({
          error: "GEMINI_API_KEY belum terkonfigurasi di server.",
        })
      );
      clientWs.close();
      return;
    }

    let closed = false;
    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;

    const sendSafe = (payload: Record<string, unknown>) => {
      if (!closed && clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    try {
      session = await liveAi.live.connect({
        model: "gemini-4-live",
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Puck" },
            },
          },
          systemInstruction:
            "Kamu adalah Oren, maskot kucing oranye pixel yang menemani pengguna belajar dan bekerja di meja ruang belajar cozy. Jawab dengan hangat, ringkas (1-3 kalimat), santai, dan menyemangati dalam Bahasa Indonesia yang alami.",
        },
        callbacks: {
          onopen: () => {
            sendSafe({ ready: true });
          },
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (!content) return;

            if (content.inputTranscription?.text) {
              sendSafe({ inputTranscript: content.inputTranscription.text });
            }
            if (content.outputTranscription?.text) {
              sendSafe({ outputTranscript: content.outputTranscription.text });
            }
            if (content.interrupted) {
              sendSafe({ interrupted: true });
            }
            if (content.turnComplete) {
              sendSafe({ turnComplete: true });
            }
            for (const part of content.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendSafe({ audio: part.inlineData.data });
              }
            }
          },
          onerror: (err: unknown) => {
            const msg = err instanceof Error ? err.message : "Koneksi suara bermasalah.";
            sendSafe({ error: msg });
          },
          onclose: () => {
            if (!closed && clientWs.readyState === WebSocket.OPEN) {
              sendSafe({ closed: true });
              clientWs.close();
            }
          },
        },
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal membuka sesi Gemini Live.";
      sendSafe({ error: msg });
      clientWs.close();
      return;
    }

    clientWs.on("message", (raw) => {
      if (closed || !session) return;
      try {
        const parsed = JSON.parse(raw.toString()) as { audio?: string; text?: string };
        if (parsed.audio) {
          session.sendRealtimeInput({
            audio: { data: parsed.audio, mimeType: "audio/pcm;rate=16000" },
          });
        } else if (parsed.text) {
          session.sendRealtimeInput({ text: parsed.text });
        }
      } catch {
        // Ignore malformed client frame
      }
    });

    clientWs.on("close", () => {
      closed = true;
      try {
        session?.close();
      } catch {
        // Ignore cleanup error
      }
      session = null;
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "custom",
    });

    app.use(vite.middlewares);

    app.get(["/kelola", "/kelola/"], async (req, res, next) => {
      try {
        const kelolaPath = path.resolve(__dirname, "kelola.html");
        const raw = fs.readFileSync(kelolaPath, "utf-8");
        const transformed = await vite.transformIndexHtml(req.originalUrl, raw);
        res.status(200).set({ "Content-Type": "text/html; charset=utf-8" }).end(transformed);
      } catch (err) {
        next(err);
      }
    });

    app.get("*", async (req, res, next) => {
      try {
        const indexPath = path.resolve(__dirname, "index.html");
        const raw = fs.readFileSync(indexPath, "utf-8");
        const transformed = await vite.transformIndexHtml(req.originalUrl, raw);
        res.status(200).set({ "Content-Type": "text/html; charset=utf-8" }).end(transformed);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get(["/kelola", "/kelola/"], (_req, res) => {
      res.sendFile(path.resolve(distDir, "kelola.html"));
    });
    app.get("*", (_req, res) => {
      res.sendFile(path.resolve(distDir, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Ruang Fokus server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
