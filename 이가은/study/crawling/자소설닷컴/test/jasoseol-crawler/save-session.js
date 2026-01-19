import { chromium } from "playwright";

const BASE = "https://jasoseol.com";

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto(`${BASE}/users/sign_in`, { waitUntil: "domcontentloaded" });

  console.log(
    "브라우저에서 직접 로그인해줘. 로그인 완료되면 터미널로 돌아와 Enter."
  );
  await new Promise((r) => process.stdin.once("data", r));

  await context.storageState({ path: "storageState.json" });
  await browser.close();

  console.log("✅ storageState.json 저장 완료");
})();
