// out/ 폴더를 인터넷 없이 보여주는 작은 서버 (외부 패키지 없음)
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { exec } from "node:child_process";

const root = fileURLToPath(new URL("../out", import.meta.url));
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".txt": "text/plain; charset=utf-8", ".woff2": "font/woff2",
  ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".mp4": "video/mp4", ".webm": "video/webm", ".ico": "image/x-icon",
};
let port = Number(process.env.PORT) || 4173;

const server = createServer(async (req, res) => {
  try {
    const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
    let file = join(root, path);
    if (file !== root && !file.startsWith(root + sep)) throw new Error("outside");
    if ((await stat(file)).isDirectory()) file = join(file, "index.html");
    const body = await readFile(file);
    res.writeHead(200, { "Content-Type": types[extname(file)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("없는 주소입니다.");
  }
});
server.on("error", (e) => {
  if (e.code === "EADDRINUSE") server.listen(++port, "127.0.0.1");
  else throw e;
});
server.on("listening", () => {
  const url = `http://localhost:${port}`;
  console.log(`\n  발표 화면   ${url}\n  종료하려면  Ctrl + C\n`);
  if (process.env.NO_OPEN) return;
  const open = { win32: `start "" "${url}"`, darwin: `open "${url}"` }[process.platform] ?? `xdg-open "${url}"`;
  exec(open);
});
server.listen(port, "127.0.0.1");
