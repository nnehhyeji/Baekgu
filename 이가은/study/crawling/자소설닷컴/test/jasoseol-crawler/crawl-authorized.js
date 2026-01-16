import { chromium } from "playwright";
import fs from "fs/promises";

const BASE = "https://jasoseol.com";
const SEARCH_URL =
  "https://jasoseol.com/search?dutyGroupIds=160%2C164%2C165%2C166%2C167%2C168%2C169%2C170%2C171%2C172%2C173%2C174%2C175%2C176%2C177%2C178%2C179%2C180%2C181%2C182&excludeClosed=true";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * 검색 페이지에서 공고 목록을 수집하고 각 공고의 recruitId를 추출
 */
async function collectRecruitIdsFromSearch(page) {
  console.log("🔍 검색 페이지 접속 중...");
  await page.goto(SEARCH_URL, { waitUntil: "networkidle", timeout: 30000 });
  await sleep(2000); // 페이지 로딩 대기

  const recruitIds = [];
  let pageNum = 1;

  while (true) {
    console.log(`📄 페이지 ${pageNum} 크롤링 중...`);

    // 공고 링크 추출 - 여러 선택자 시도
    const recruitLinks = await page
      .$$eval('a[href*="/recruit/"]', (links) => {
        return links
          .map((link) => {
            const href = link.getAttribute("href");
            if (href && href.includes("/recruit/")) {
              const match = href.match(/\/recruit\/(\d+)/);
              return match ? parseInt(match[1]) : null;
            }
            return null;
          })
          .filter((id) => id !== null);
      })
      .catch(() => []);

    if (recruitLinks.length === 0) {
      // 다른 선택자 시도
      const allLinks = await page
        .$$eval("a", (links) => {
          return links
            .map((link) => {
              const href = link.getAttribute("href");
              if (href && href.includes("/recruit/")) {
                const match = href.match(/\/recruit\/(\d+)/);
                return match ? parseInt(match[1]) : null;
              }
              return null;
            })
            .filter((id) => id !== null);
        })
        .catch(() => []);

      recruitLinks.push(...allLinks);
    }

    const uniqueIds = [...new Set(recruitLinks)];
    recruitIds.push(...uniqueIds);
    console.log(`✅ 페이지 ${pageNum}에서 ${uniqueIds.length}개 공고 발견`);

    // 다음 페이지로 이동 시도
    const nextPageNum = pageNum + 1;
    let moved = false;

    // 방법 1: "다음" 버튼 찾기
    const nextButtonSelectors = [
      'a:has-text("다음")',
      'button:has-text("다음")',
      '[aria-label*="다음"]',
      '[aria-label*="next"]',
      '.pagination a:has-text("다음")',
      '.pagination button:has-text("다음")',
    ];

    for (const selector of nextButtonSelectors) {
      try {
        const nextBtn = page.locator(selector).first();
        if (await nextBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
          await nextBtn.click({ timeout: 2000 });
          await sleep(2000);
          moved = true;
          pageNum = nextPageNum;
          console.log(`  ➡️ "다음" 버튼으로 페이지 ${pageNum}로 이동`);
          break;
        }
      } catch (e) {
        // 다음 선택자 시도
      }
    }

    // 방법 2: 페이지 번호 버튼 클릭
    if (!moved) {
      const pageNumSelectors = [
        `a:has-text("${nextPageNum}")`,
        `button:has-text("${nextPageNum}")`,
        `.pagination a:has-text("${nextPageNum}")`,
        `.pagination button:has-text("${nextPageNum}")`,
        `[data-page="${nextPageNum}"]`,
      ];

      for (const selector of pageNumSelectors) {
        try {
          const pageBtn = page.locator(selector).first();
          if (await pageBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
            await pageBtn.click({ timeout: 2000 });
            await sleep(2000);
            moved = true;
            pageNum = nextPageNum;
            console.log(`  ➡️ 페이지 번호 버튼으로 페이지 ${pageNum}로 이동`);
            break;
          }
        } catch (e) {
          // 다음 선택자 시도
        }
      }
    }

    // 방법 3: URL 직접 변경 (페이지네이션 버튼이 없는 경우)
    if (!moved) {
      try {
        const currentUrl = page.url();
        // URL에 page 파라미터 추가 또는 변경
        let newUrl;
        if (currentUrl.includes("page=")) {
          newUrl = currentUrl.replace(/page=\d+/, `page=${nextPageNum}`);
        } else {
          const separator = currentUrl.includes("?") ? "&" : "?";
          newUrl = `${currentUrl}${separator}page=${nextPageNum}`;
        }

        await page.goto(newUrl, { waitUntil: "networkidle", timeout: 30000 });
        await sleep(2000);

        // 실제로 페이지가 변경되었는지 확인 (공고 수가 0이 아니면 성공)
        const checkLinks = await page
          .$$eval('a[href*="/recruit/"]', (links) => links.length)
          .catch(() => 0);
        if (checkLinks > 0) {
          moved = true;
          pageNum = nextPageNum;
          console.log(`  ➡️ URL 변경으로 페이지 ${pageNum}로 이동`);
        }
      } catch (e) {
        // URL 변경 실패
      }
    }

    // 방법 4: 모든 페이지 번호 버튼 확인
    if (!moved) {
      try {
        const allPageButtons = await page.evaluate(() => {
          const buttons = Array.from(document.querySelectorAll("a, button"));
          return buttons
            .map((btn, idx) => {
              const text = btn.textContent?.trim();
              const num = parseInt(text);
              if (num === nextPageNum) {
                return idx;
              }
              return null;
            })
            .filter((idx) => idx !== null);
        });

        if (allPageButtons.length > 0) {
          // 첫 번째 매칭되는 버튼 클릭
          await page.evaluate((idx) => {
            const buttons = Array.from(document.querySelectorAll("a, button"));
            if (buttons[idx]) buttons[idx].click();
          }, allPageButtons[0]);
          await sleep(2000);
          moved = true;
          pageNum = nextPageNum;
          console.log(`  ➡️ 페이지 번호로 페이지 ${pageNum}로 이동`);
        }
      } catch (e) {
        // 실패
      }
    }

    // 모든 방법 실패 시 종료
    if (!moved) {
      console.log(`✅ 모든 페이지 크롤링 완료 (총 ${pageNum}페이지)`);
      break;
    }
  }

  const uniqueRecruitIds = [...new Set(recruitIds)];
  console.log(`✅ 총 ${uniqueRecruitIds.length}개의 고유한 공고 ID 수집 완료`);
  return uniqueRecruitIds;
}

/**
 * 공고 상세 페이지에서 기업명, 직무, 자소서 문항을 추출
 */
async function collectQuestionsFromRecruit(page, recruitId) {
  const responses = [];
  let employmentQuestions = null;
  let employmentData = null; // /employment/get.json 응답 데이터

  // 네트워크 응답 리스너 설정 - employment_question이 포함된 응답 캡처
  const listener = async (r) => {
    try {
      const url = r.url();
      const ct = r.headers()["content-type"] || "";

      // JSON 응답만 확인 (resume, question 관련 URL 포함)
      if (
        ct.includes("application/json") ||
        url.includes(".json") ||
        url.includes("resume") ||
        url.includes("question") ||
        url.includes("employment")
      ) {
        try {
          // 응답 본문을 즉시 읽기 (한 번만 읽을 수 있음)
          const json = await r.json().catch(() => null);
          if (json) {
            // /employment/get.json 응답 캡처
            if (url.includes("/employment/get.json") && json.ret && json.id) {
              employmentData = json;
              console.log(
                `  ✅ employment 데이터 발견: ${json.name || "알 수 없음"}`
              );
            }

            // employment_question 배열 직접 확인
            if (Array.isArray(json.employment_question)) {
              employmentQuestions = json.employment_question;
              console.log(
                `  ✅ employment_question 발견 (${url}): ${json.employment_question.length}개`
              );
            }
            // 중첩된 객체에서도 찾기
            else if (
              json.data &&
              Array.isArray(json.data.employment_question)
            ) {
              employmentQuestions = json.data.employment_question;
              console.log(
                `  ✅ employment_question 발견 (data.employment_question): ${json.data.employment_question.length}개`
              );
            }
            // 다른 가능한 구조
            else if (json.questions && Array.isArray(json.questions)) {
              employmentQuestions = json.questions;
              console.log(`  ✅ questions 발견: ${json.questions.length}개`);
            }
            // 전체 객체를 순회하며 찾기
            else {
              const findQuestions = (obj) => {
                if (Array.isArray(obj)) {
                  if (
                    obj.length > 0 &&
                    obj[0] &&
                    typeof obj[0] === "object" &&
                    ("question" in obj[0] || "question_id" in obj[0])
                  ) {
                    return obj;
                  }
                }
                if (typeof obj === "object" && obj !== null) {
                  for (const key in obj) {
                    if (key.includes("question") || key.includes("Question")) {
                      const result = findQuestions(obj[key]);
                      if (result) return result;
                    }
                    const result = findQuestions(obj[key]);
                    if (result) return result;
                  }
                }
                return null;
              };
              const found = findQuestions(json);
              if (found) {
                employmentQuestions = found;
                console.log(
                  `  ✅ employment_question 발견 (재귀 검색): ${found.length}개`
                );
              }
            }
          }
        } catch (e) {
          // JSON 파싱 실패는 무시
        }
      }
    } catch (e) {
      // 에러 무시
    }
  };

  page.on("response", listener);

  // 디버깅: 모든 JSON 응답 로깅 (선택적)
  const debugListener = async (r) => {
    const url = r.url();
    const ct = r.headers()["content-type"] || "";
    if (
      ct.includes("application/json") &&
      (url.includes("resume") ||
        url.includes("question") ||
        url.includes("employment"))
    ) {
      console.log(`  🔍 JSON 응답 발견: ${url}`);
    }
  };
  page.on("response", debugListener);

  try {
    console.log(`  📄 공고 ${recruitId} 페이지 접속 중...`);
    await page.goto(`${BASE}/recruit/${recruitId}`, {
      waitUntil: "networkidle",
      timeout: 30000,
    });
    await sleep(2000); // 페이지 로딩 대기

    // employment 데이터에서 정보 추출 (API 응답 우선)
    let companyName = null;
    let recruitTitle = null;
    let startTime = null;
    let endTime = null;
    let jobFields = []; // 여러 직무가 있을 수 있음

    if (employmentData) {
      companyName = employmentData.name || null;
      recruitTitle = employmentData.title || null;
      startTime = employmentData.start_time || null;
      endTime = employmentData.end_time || null;

      // employments 배열에서 field 추출
      if (Array.isArray(employmentData.employments)) {
        jobFields = employmentData.employments
          .map((emp) => emp.field)
          .filter((field) => field !== null && field !== undefined);
      }
    }

    // API 응답이 없으면 DOM에서 추출
    if (!companyName) {
      try {
        companyName = await page
          .locator("h1, h2, .company-name, [class*='company'], [class*='기업']")
          .first()
          .textContent()
          .catch(() => null);

        if (!companyName) {
          companyName = await page
            .locator("text=/.*(주|회사|그룹|코퍼레이션).*/")
            .first()
            .textContent()
            .catch(() => null);
        }
      } catch (e) {
        console.log(`  ⚠️ 기업명 추출 실패`);
      }
    }

    if (!recruitTitle) {
      try {
        recruitTitle = await page
          .locator(
            "h1, h2, .job-title, [class*='job'], [class*='직무'], [class*='position']"
          )
          .first()
          .textContent()
          .catch(() => null);

        const pageTitle = await page.title().catch(() => "");
        if (!recruitTitle && pageTitle) {
          recruitTitle =
            pageTitle.split("|")[0]?.trim() || pageTitle.split("-")[0]?.trim();
        }
      } catch (e) {
        console.log(`  ⚠️ 채용 타이틀 추출 실패`);
      }
    }

    // "자기소개서 쓰기" 버튼 찾기 및 hover
    const hoverTargets = [
      'text="자기소개서 쓰기"',
      'text="자기소개서쓰기"',
      'text="자기소개서"',
      'a:has-text("자기소개서")',
      'button:has-text("자기소개서")',
      '[href*="resume"], [href*="자기소개서"]',
      'a[href*="/resume"], button[onclick*="resume"]',
    ];

    let hovered = false;
    for (const selector of hoverTargets) {
      try {
        const element = page.locator(selector).first();
        const isVisible = await element
          .isVisible({ timeout: 2000 })
          .catch(() => false);
        if (isVisible) {
          // 마우스 이벤트 트리거를 위해 여러 방법 시도
          await element.hover({ timeout: 2000 });
          await element.dispatchEvent("mouseenter").catch(() => {});
          await element.dispatchEvent("mouseover").catch(() => {});
          hovered = true;
          console.log(`  ✅ "자기소개서 쓰기" 버튼 hover 성공 (${selector})`);
          await sleep(2000); // hover 후 데이터 로딩 대기
          break;
        }
      } catch (e) {
        // 다음 선택자 시도
      }
    }

    if (!hovered) {
      console.log(
        `  ⚠️ "자기소개서 쓰기" 버튼을 찾을 수 없음 - 페이지 구조 확인 필요`
      );
      // 버튼을 찾지 못해도 계속 진행 (페이지 로드 시 자동으로 데이터가 올 수 있음)
    }

    // 추가 대기 (API 응답이 늦게 올 수 있음)
    await sleep(3000);

    // DOM에서 직접 자소서 문항 추출 시도 (hover 후 나타나는 팝업/드롭다운에서)
    if (!employmentQuestions) {
      try {
        employmentQuestions = await page.evaluate(() => {
          // 1. hover 후 나타나는 드롭다운/팝업에서 문항 찾기
          const popups = document.querySelectorAll(
            '[class*="dropdown"], [class*="popup"], [class*="menu"], [class*="tooltip"], [class*="hover"]'
          );
          for (const popup of popups) {
            const items = popup.querySelectorAll(
              'li, div[class*="item"], div[class*="question"]'
            );
            if (items.length > 0) {
              const questions = Array.from(items)
                .map((item) => {
                  const text = item.textContent?.trim();
                  if (text && text.length > 5) {
                    return {
                      question: text,
                      number: null,
                    };
                  }
                  return null;
                })
                .filter((q) => q !== null);

              if (questions.length > 0) {
                return questions;
              }
            }
          }

          // 2. 모든 텍스트 노드에서 "지원동기", "성격의 장단점" 등 패턴 찾기
          const questionPatterns = [
            /지원동기/i,
            /성격의\s*장단점/i,
            /입사후\s*포부/i,
            /사회봉사/i,
            /경력사항/i,
            /자기소개/i,
          ];

          const allText =
            document.body.innerText || document.body.textContent || "";
          const foundQuestions = [];
          questionPatterns.forEach((pattern, index) => {
            if (pattern.test(allText)) {
              // 해당 패턴 주변 텍스트 추출
              const match = allText.match(
                new RegExp(`.{0,50}${pattern.source}.{0,50}`, "i")
              );
              if (match) {
                foundQuestions.push({
                  question: match[0].trim(),
                  number: index + 1,
                });
              }
            }
          });

          if (foundQuestions.length > 0) {
            return foundQuestions;
          }

          // 3. window 객체에서 찾기
          if (window.employment_question) return window.employment_question;
          if (window.employmentQuestion) return window.employmentQuestion;
          if (window.__INITIAL_STATE__?.employment_question)
            return window.__INITIAL_STATE__.employment_question;
          if (window.__NEXT_DATA__?.props?.pageProps?.employment_question)
            return window.__NEXT_DATA__.props.pageProps.employment_question;

          // 4. script 태그에서 JSON 찾기
          const scripts = Array.from(document.querySelectorAll("script"));
          for (const script of scripts) {
            const text = script.textContent || script.innerHTML || "";

            // 여러 패턴 시도
            const patterns = [
              /employment_question\s*[:=]\s*(\[[\s\S]{10,}?\])/,
              /"employment_question"\s*:\s*(\[[\s\S]{10,}?\])/,
              /employment_question\s*[:=]\s*(\{[\s\S]{10,}?\})/,
            ];

            for (const pattern of patterns) {
              const match = text.match(pattern);
              if (match) {
                try {
                  const parsed = JSON.parse(match[1]);
                  if (Array.isArray(parsed)) return parsed;
                  if (parsed && Array.isArray(parsed.employment_question))
                    return parsed.employment_question;
                } catch (e) {}
              }
            }
          }
          return null;
        });

        if (employmentQuestions) {
          console.log(
            `  ✅ 페이지에서 직접 employment_question 추출: ${employmentQuestions.length}개`
          );
        }
      } catch (e) {
        console.log(`  ⚠️ DOM 추출 중 오류: ${e.message}`);
      }
    }

    // 최종 시도: hover 후 나타나는 요소에서 직접 텍스트 추출
    if (!employmentQuestions) {
      try {
        await sleep(1000);
        const questionsFromDOM = await page.evaluate(() => {
          // 보이는 모든 드롭다운/메뉴 요소 찾기
          const visibleElements = Array.from(
            document.querySelectorAll("*")
          ).filter((el) => {
            const style = window.getComputedStyle(el);
            return (
              style.display !== "none" &&
              style.visibility !== "hidden" &&
              el.offsetHeight > 0 &&
              (el.className?.includes("dropdown") ||
                el.className?.includes("menu") ||
                el.className?.includes("popup") ||
                el.className?.includes("tooltip") ||
                el.getAttribute("role") === "menu")
            );
          });

          for (const el of visibleElements) {
            const items = el.querySelectorAll("li, div, span, p");
            const texts = Array.from(items)
              .map((item) => item.textContent?.trim())
              .filter((text) => text && text.length > 5 && text.length < 200)
              .filter((text) =>
                /지원동기|성격|장단점|포부|봉사|경력|자기소개/.test(text)
              );

            if (texts.length >= 2) {
              return texts.map((text, idx) => ({
                question: text,
                number: idx + 1,
              }));
            }
          }
          return null;
        });

        if (questionsFromDOM && questionsFromDOM.length > 0) {
          employmentQuestions = questionsFromDOM;
          console.log(
            `  ✅ DOM에서 자소서 문항 추출: ${questionsFromDOM.length}개`
          );
        }
      } catch (e) {
        // 무시
      }
    }

    page.off("response", listener);
    page.off("response", debugListener);

    // 결과 반환
    const result = {
      companyName: companyName?.trim() || "알 수 없음",
      recruitTitle: recruitTitle?.trim() || "알 수 없음",
      startTime: startTime || null,
      endTime: endTime || null,
      jobFields: jobFields.length > 0 ? jobFields : ["알 수 없음"],
      questions: [],
    };

    if (
      employmentQuestions &&
      Array.isArray(employmentQuestions) &&
      employmentQuestions.length > 0
    ) {
      result.questions = employmentQuestions.map((q) => ({
        question_id: q.id || null,
        employment_resume_id: q.employment_resume_id || null,
        number: q.number || null,
        subject: q.subject ?? null,
        question: q.question || q.text || "알 수 없음",
        total_count: q.total_count || null,
        created_at: q.created_at || null,
        updated_at: q.updated_at || null,
      }));
      return result;
    } else {
      console.log(`  ⚠️ 공고 ${recruitId}: 자소서 문항을 찾을 수 없음`);
      return result;
    }
  } catch (error) {
    page.off("response", listener);
    page.off("response", debugListener);
    console.log(`  ❌ 공고 ${recruitId} 처리 중 오류:`, error.message);
    return {
      companyName: "알 수 없음",
      recruitTitle: "알 수 없음",
      startTime: null,
      endTime: null,
      jobFields: ["알 수 없음"],
      questions: [],
    };
  }
}

(async () => {
  // 세션 파일 확인
  try {
    await fs.access("storageState.json");
    console.log("✅ storageState.json 파일 확인 완료");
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

  // 검색 페이지에서 공고 ID 수집
  const recruitIds = await collectRecruitIdsFromSearch(page);
  console.log(`\n✅ 총 ${recruitIds.length}개의 공고 ID 수집 완료\n`);

  if (recruitIds.length === 0) {
    console.log("❌ 수집된 공고가 없습니다. 검색 페이지 구조를 확인하세요.");
    await browser.close();
    return;
  }

  const out = [];
  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < recruitIds.length; i++) {
    const id = recruitIds[i];
    console.log(`\n[${i + 1}/${recruitIds.length}] 공고 ${id} 처리 중...`);

    await sleep(1500); // 서버 부하 방지

    const result = await collectQuestionsFromRecruit(page, id);

    if (result.questions.length > 0) {
      successCount++;
      console.log(`  ✅ 성공: ${result.questions.length}개 문항 추출`);
    } else {
      failCount++;
      console.log(`  ⚠️ 실패: 문항을 찾을 수 없음`);
    }

    out.push({
      recruitId: id,
      companyName: result.companyName,
      recruitTitle: result.recruitTitle,
      startTime: result.startTime,
      endTime: result.endTime,
      jobFields: result.jobFields,
      questions: result.questions,
    });
  }

  await fs.writeFile(
    "authorized_questions.json",
    JSON.stringify(out, null, 2),
    "utf-8"
  );

  await browser.close();

  console.log("\n" + "=".repeat(50));
  console.log(`✅ 크롤링 완료!`);
  console.log(`   총 공고: ${recruitIds.length}개`);
  console.log(`   성공: ${successCount}개`);
  console.log(`   실패: ${failCount}개`);
  console.log(`   authorized_questions.json 파일에 저장되었습니다.`);
  console.log("=".repeat(50));
})();
