// Render full-resolution cover art independently of the two 30 fps encodes.
import fs from "node:fs";
import path from "node:path";
import { launchHeadlessBrowser, SCENE_TIMEOUT_MS } from "../../core/render/browser.mjs";
import { REPO_ROOT, startStaticServer } from "../../core/render/server.mjs";
import { edition } from "./timeline.mjs";

const project = "001-tin-nhan-vuot-dai-duong";
const output =
  process.argv[2] ?? path.join(REPO_ROOT, "out", project, "facebook-youtube", edition, "voice-studio");
fs.mkdirSync(output, { recursive: true });
const server = await startStaticServer({ rootDir: REPO_ROOT });
let browser;
try {
  browser = await launchHeadlessBrowser();
  for (const [file, aspect, width, height] of [
    ["reels-shorts.jpg", "9:16", 1080, 1920],
    ["youtube.jpg", "16:9", 1920, 1080],
  ]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const query = new URLSearchParams({ aspect, cover: "1", capture: "1" });
    await page.goto(server.baseUrl + "/projects/" + project + "/index.html?" + query);
    await page.waitForFunction(() => window.READY === true, null, { timeout: SCENE_TIMEOUT_MS });
    await page.evaluate(() => window.seekTo(0));
    await page.screenshot({ path: path.join(output, file), type: "jpeg", quality: 97 });
    await context.close();
  }
} finally {
  await browser?.close();
  await server.close();
}
