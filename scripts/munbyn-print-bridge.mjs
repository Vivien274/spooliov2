#!/usr/bin/env node
/**
 * Spoolio Local Print Bridge for MUNBYN ITPP130 (4x6 / 10x15cm thermal printer)
 * Listens on http://127.0.0.1:9123 and prints raw PDF payloads directly via macOS CUPS (`lp`).
 */

import http from "http";
import fs from "fs";
import os from "os";
import path from "path";
import { execFile } from "child_process";

const PORT = Number(process.env.PRINT_BRIDGE_PORT || 9123);
const PRINTER_NAME = process.env.MUNBYN_PRINTER_NAME || "ITPP130_Printer_0";
const MEDIA_SIZE = process.env.MUNBYN_MEDIA_SIZE || "w288h432"; // 4x6 in (10x15cm)
const MAX_BODY_BYTES = 15 * 1024 * 1024; // 15 MB

const ALLOWED_ORIGINS = new Set([
  "https://www.spoolio.fr",
  "https://spoolio.fr",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
]);

function setCorsHeaders(req, res) {
  const origin = req.headers.origin || "";
  if (ALLOWED_ORIGINS.has(origin) || origin.endsWith(".vercel.app")) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  } else {
    res.setHeader("Access-Control-Allow-Origin", "*");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Private-Network", "true");
}

function sendJson(req, res, statusCode, payload) {
  setCorsHeaders(req, res);
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function checkPrinterStatus() {
  return new Promise((resolve) => {
    execFile("lpstat", ["-p", PRINTER_NAME], (err, stdout, stderr) => {
      if (err) {
        resolve({ available: false, statusText: (stderr || err.message || "").trim() });
      } else {
        resolve({ available: true, statusText: (stdout || "").trim() });
      }
    });
  });
}

function printPdfBuffer(pdfBuffer, jobName = "Spoolio-Label") {
  return new Promise((resolve, reject) => {
    const tmpFile = path.join(
      os.tmpdir(),
      `spoolio-label-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.pdf`
    );

    fs.writeFile(tmpFile, pdfBuffer, (writeErr) => {
      if (writeErr) return reject(writeErr);

      const args = [
        "-d",
        PRINTER_NAME,
        "-t",
        jobName,
        "-o",
        `media=${MEDIA_SIZE}`,
        "-o",
        "fit-to-page",
        tmpFile,
      ];

      execFile("lp", args, (lpErr, stdout, stderr) => {
        // Clean up temp file shortly after spooling
        setTimeout(() => {
          fs.unlink(tmpFile, () => {});
        }, 5000);

        if (lpErr) {
          return reject(new Error((stderr || lpErr.message || "Erreur lp").trim()));
        }
        resolve((stdout || "Imprimé").trim());
      });
    });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://127.0.0.1:${PORT}`);

  if (req.method === "OPTIONS") {
    setCorsHeaders(req, res);
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === "GET" && url.pathname === "/health") {
    const status = await checkPrinterStatus();
    sendJson(req, res, 200, {
      ok: true,
      printer: PRINTER_NAME,
      media: MEDIA_SIZE,
      available: status.available,
      statusText: status.statusText,
    });
    return;
  }

  if (req.method === "POST" && url.pathname === "/print") {
    const chunks = [];
    let totalBytes = 0;

    req.on("data", (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", async () => {
      try {
        const pdfBuffer = Buffer.concat(chunks);
        if (pdfBuffer.length < 100 || pdfBuffer.subarray(0, 4).toString("ascii") !== "%PDF") {
          sendJson(req, res, 400, {
            ok: false,
            error: "Le fichier reçu n'est pas un PDF valide.",
          });
          return;
        }

        const jobName = url.searchParams.get("job") || "Spoolio-Label";
        const output = await printPdfBuffer(pdfBuffer, jobName);
        console.log(`[MUNBYN Bridge] Printed ${jobName} (${pdfBuffer.length} bytes): ${output}`);
        sendJson(req, res, 200, {
          ok: true,
          printer: PRINTER_NAME,
          message: output,
        });
      } catch (err) {
        console.error("[MUNBYN Bridge] Print error:", err);
        sendJson(req, res, 500, {
          ok: false,
          error: err instanceof Error ? err.message : "Erreur d'impression.",
        });
      }
    });

    req.on("error", (err) => {
      sendJson(req, res, 500, { ok: false, error: err.message });
    });
    return;
  }

  sendJson(req, res, 404, { ok: false, error: "Not found" });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(
    `[MUNBYN Bridge] Listening on http://127.0.0.1:${PORT} -> printer "${PRINTER_NAME}" (${MEDIA_SIZE})`
  );
});
