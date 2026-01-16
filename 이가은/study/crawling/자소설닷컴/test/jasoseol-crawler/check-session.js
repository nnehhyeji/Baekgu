import { chromium } from "playwright";
import fs from "fs/promises";

const BASE = "https://jasoseol.com";

(async () => {
  try {
    // storageState.json 파일 존재 확인
    await fs.access("storageState.json");
    console.log("✅ storageState.json 파일 존재 확인");
  } catch (error) {
    console.log(
      "❌ storageState.json 파일이 없습니다. save-session.js를 먼저 실행하세요."
    );
    process.exit(1);
  }

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({
    storageState: "storageState.json",
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
    locale: "ko-KR",
  });

  const page = await context.newPage();

  // 로그인 상태 확인을 위해 메인 페이지 접속
  await page.goto(`${BASE}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2000);

  // 로그인 상태 확인 (로그인 버튼이 없거나, 사용자 정보가 보이면 로그인된 것)
  const loginButton = await page
    .locator("text=로그인")
    .first()
    .isVisible()
    .catch(() => false);
  const userMenu = await page
    .locator('[href*="/users/"], [href*="/mypage"]')
    .first()
    .isVisible()
    .catch(() => false);

  if (!loginButton || userMenu) {
    console.log("✅ 로그인 세션이 유효합니다!");

    // 추가 확인: 프로필 페이지 접속 시도
    try {
      await page.goto(`${BASE}/mypage`, {
        waitUntil: "domcontentloaded",
        timeout: 5000,
      });
      await page.waitForTimeout(1000);
      const currentUrl = page.url();
      if (currentUrl.includes("/mypage") || currentUrl.includes("/users/")) {
        console.log("✅ 마이페이지 접속 성공 - 세션 정상 작동");
      }
    } catch (error) {
      console.log("⚠️ 마이페이지 접속 실패, 하지만 세션은 저장되어 있음");
    }
  } else {
    console.log(
      "❌ 로그인 세션이 유효하지 않습니다. save-session.js를 다시 실행하세요."
    );
  }

  await browser.close();
})();
