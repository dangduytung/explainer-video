import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { REPO_ROOT, startStaticServer } from "../../core/render/server.mjs";
import { launchHeadlessBrowser, SCENE_TIMEOUT_MS } from "../../core/render/browser.mjs";

const project = path.basename(fileURLToPath(new URL(".", import.meta.url)));
const output = path.join(REPO_ROOT, "out", project, "voice-studio");
mkdirSync(output, { recursive: true });
const server = await startStaticServer();
let browser;
try {
  browser = await launchHeadlessBrowser();
  for (const [name, width, height, aspect] of [
    ["reels-shorts", 1080, 1920, "9:16"],
    ["youtube", 1920, 1080, "16:9"],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } });
    const query = new URLSearchParams({ aspect, capture: "1", cover: "1" });
    await page.goto(server.baseUrl + "/projects/" + project + "/index.html?" + query);
    await page.waitForFunction(() => window.READY, null, { timeout: SCENE_TIMEOUT_MS });
    await page.screenshot({ path: path.join(output, name + ".jpg"), type: "jpeg", quality: 97 });
    await page.close();
  }
} finally {
  await browser?.close();
  await server.close();
}
