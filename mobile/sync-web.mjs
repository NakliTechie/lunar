// Copies the web app (the single index.html at the repo root) into mobile/www,
// then adds the native glue script. The web app stays a plain single file with
// no build step: this script only reads it, so the website is unaffected.
import { createHash } from "node:crypto";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..");
const www = join(here, "www");

// Scripts only the packaged app loads, injected here rather than added to the
// site's index.html, so the website carries nothing it does not use.
const GLUE = "native/native.js";

await rm(www, { recursive: true, force: true });
await mkdir(join(www, "native"), { recursive: true });
await cp(join(repo, "index.html"), join(www, "index.html"));
await cp(join(here, "src", "native.js"), join(www, GLUE));

// The web view caches the glue by URL, and a rebuild alone does not clear it,
// so the query string carries a hash of its contents.
const version = createHash("sha256")
  .update(await readFile(join(www, GLUE)))
  .digest("hex")
  .slice(0, 8);

const indexPath = join(www, "index.html");
let html = await readFile(indexPath, "utf8");

if (html.includes(GLUE)) {
  throw new Error("index.html already loads the native glue; sync aborted");
}
if (!html.includes("</body>")) {
  throw new Error("index.html has no </body>; sync aborted");
}
// The glue goes in after the app's own script, which has then defined its
// strings and functions but has not yet drawn its first screen: the boot waits
// on IndexedDB, which answers after this script has run.
const tag = `<script src="${GLUE}?v=${version}"></script>\n`;
html = html.replace("</body>", `${tag}</body>`);

// A packaged app has no network, so every asset it loads must be bundled.
// This checks loaded subresources (scripts, stylesheets, images, media) and
// network calls in the source, and fails loudly rather than shipping an app
// that waits on a server it cannot reach.
const remote = [
  ...(html.match(/\ssrc="https?:\/\/[^"]+"/g) || []),
  ...(html.match(/<link\b[^>]*\shref="https?:\/\/[^"]+"/g) || []),
  ...(html.match(/@import\s+url\(\s*["']?https?:/g) || []),
  ...(html.match(/url\(\s*["']?https?:\/\//g) || []),
  ...(html.match(/new\s+(XMLHttpRequest|WebSocket|EventSource)\s*\(/g) || []),
  ...(html.match(/sendBeacon\s*\(/g) || []),
];
if (remote.length) {
  throw new Error(
    `index.html loads remote assets or opens connections, which a packaged app must not do: ${remote
      .map((m) => m.trim())
      .join(", ")}`
  );
}

await writeFile(indexPath, html);
console.log(`Synced index.html into www and injected ${GLUE}`);
