const assert = require("assert");
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const puppeteer = require("puppeteer");

const build = path.resolve(__dirname, "../build");
const data = path.resolve(__dirname, "../src/data");
const readJson = (...parts) => JSON.parse(fs.readFileSync(path.join(data, ...parts), "utf8"));
const origin = "https://howtospeakbosnian.com";
const routes = [];
for (const book of [2, 3]) {
  const base = `/learn/book/${book}`;
  const outline = readJson(`book${book}`, "outline.json");
  routes.push({ route: base, heading: outline.title, texts: [outline.summary] });
  for (let day = 1; day <= 30; day++) {
    const chapter = readJson(`book${book}`, `day-${String(day).padStart(2, "0")}`, "chapter.json");
    routes.push({
      route: `${base}/lesson/${day}`,
      heading: chapter.title,
      texts: [chapter.theme, chapter.conversation.lines[0].bosnian],
    });
  }
  for (const section of [1, 2, 3, 4, "final"]) {
    const assessment = readJson(`book${book}`, "assessments", section === "final" ? "final.json" : `section-${section}.json`);
    routes.push({
      route: `${base}/test/${section === "final" ? "final" : `section/${section}`}`,
      heading: assessment.titleEn || assessment.title,
      texts: [assessment.intro, assessment.questions[0].question],
    });
  }
}
const chapter = readJson("book1", "day-00", "chapter.json");
routes.push({
  route: "/quiz/lesson/0",
  heading: `Lesson 0 quiz: ${chapter.title}`,
  texts: [chapter.sectionQuiz.questions[0].question],
});

async function main() {
  const sitemap = fs.readFileSync(path.join(build, "sitemap.xml"), "utf8");
  for (const { route } of routes) {
    const entry = `<loc>${origin}${route}</loc>`;
    assert.strictEqual(sitemap.includes(entry), route !== "/quiz/lesson/0", `Incorrect sitemap entry: ${route}`);
    if (route !== "/quiz/lesson/0") {
      const afterEntry = sitemap.slice(sitemap.indexOf(entry) + entry.length);
      assert(/^\s*<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>\s*<\/url>/.test(afterEntry), `Missing lastmod on ${route}`);
      assert.strictEqual(sitemap.indexOf(entry), sitemap.lastIndexOf(entry), `Duplicate sitemap entry: ${route}`);
    }
  }
  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });
  try {
    const page = await browser.newPage();
    await page.setJavaScriptEnabled(false);
    await page.setRequestInterception(true);
    page.on("request", (request) => request.abort());
    const titles = new Set();
    const descriptions = new Set();
    for (const { route, heading, texts } of routes) {
      const file = path.join(build, route.slice(1), "index.html");
      const html = execFileSync("curl", ["--fail", "--silent", "--show-error", pathToFileURL(file).href]);
      assert(html.length > 10240, `${route} is not larger than 10 KiB`);
      await page.setContent(html.toString("utf8"), { waitUntil: "domcontentloaded" });
      const actual = await page.evaluate(() => ({
        headings: [...document.querySelectorAll("#root h1")].map((element) => element.textContent.trim()),
        text: document.querySelector("#root").textContent,
        title: document.title,
        descriptions: [...document.querySelectorAll('meta[name="description"]')].map((element) => element.content),
        canonicals: [...document.querySelectorAll('link[rel="canonical"]')].map((element) => element.href),
        robots: [...document.querySelectorAll('meta[name="robots"]')].map((element) => element.content),
      }));
      assert(actual.headings.includes(heading), `Missing rendered heading on ${route}`);
      for (const text of texts) assert(actual.text.includes(text), `Missing rendered content on ${route}: ${text}`);
      assert(actual.title && !titles.has(actual.title), `Missing or duplicate title on ${route}`);
      assert(actual.descriptions.length === 1 && actual.descriptions[0] && !descriptions.has(actual.descriptions[0]), `Missing or duplicate description on ${route}`);
      assert.deepStrictEqual(actual.canonicals, [`${origin}${route}`], `Incorrect canonical on ${route}`);
      assert.deepStrictEqual(actual.robots, ["index, follow"], `Incorrect robots on ${route}`);
      titles.add(actual.title);
      descriptions.add(actual.descriptions[0]);
    }
    console.log(`Verified ${routes.length} routes with curl and JavaScript disabled.`);
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
