import { chromium } from "playwright";
import fs from "fs/promises";
import readline from "readline";

const BASE = "https://jasoseol.com";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

(async () => {
  console.log("=".repeat(50));
  console.log("📋 수동 세션 저장 가이드");
  console.log("=".repeat(50));
  console.log("\n이 방법은 브라우저에서 직접 쿠키를 복사하는 방법입니다.\n");

  const browser = await chromium.launch({
    headless: false,
    args: [
      "--disable-blink-features=AutomationControlled",
      "--disable-dev-shm-usage",
    ],
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    locale: "ko-KR",
  });

  const page = await context.newPage();

  // 자동화 감지 방지
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "webdriver", {
      get: () => false,
    });
    window.chrome = { runtime: {} };
  });

  console.log("1. 브라우저가 열립니다...");
  await page.goto(`${BASE}`, { waitUntil: "networkidle" });

  console.log("\n2. 브라우저에서 직접 로그인을 진행하세요.");
  console.log("3. 로그인 후, 개발자 도구를 열어주세요 (F12 또는 Ctrl+Shift+I)");
  console.log("4. Console 탭에서 다음 명령어를 실행하세요:\n");
  console.log('   document.cookie\n');
  console.log("5. 출력된 쿠키 문자열을 복사하세요");
  console.log("6. 아래에 붙여넣고 Enter를 누르세요\n");

  const cookieString = await question("쿠키 문자열을 붙여넣으세요: ");

  if (cookieString.trim()) {
    try {
      // 쿠키 파싱 및 설정
      const cookies = cookieString.split(";").map((cookie) => {
        const [name, ...valueParts] = cookie.trim().split("=");
        const value = valueParts.join("=");
        return {
          name: name.trim(),
          value: value.trim(),
          domain: ".jasoseol.com",
          path: "/",
          httpOnly: false,
          secure: true,
          sameSite: "Lax",
        };
      });

      await context.addCookies(cookies);
      await context.storageState({ path: "storageState.json" });

      console.log("\n✅ storageState.json 저장 완료!");
    } catch (error) {
      console.log("\n❌ 쿠키 저장 중 오류:", error.message);
    }
  } else {
    console.log("\n⚠️ 쿠키가 입력되지 않았습니다.");
  }

  rl.close();
  await browser.close();
})();

