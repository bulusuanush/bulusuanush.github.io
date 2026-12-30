// Counts how an essay is read. Each event is sent once per visit to the page,
// carries the essay's name and nothing about the reader.
(() => {
  const article = document.querySelector("[data-article]");
  const copy = document.querySelector("[data-copy]");
  const sent = new Set();
  const send = (name, detail) => {
    if (sent.has(name)) return;
    sent.add(name);
    window.umami?.track(name, { article: article.dataset.article, ...detail });
  };

  // After "load", so that Umami has counted the page visit first.
  if (document.readyState === "complete") send("article_open");
  else addEventListener("load", () => send("article_open"));

  // Reading is measured in words, not in distance scrolled. Each second, the
  // words on screen that have not been read yet are used up in order, at a
  // quick reader's pace. Each paragraph is followed in short slices, and only
  // slices wholly on screen count, so a part that was scrolled past or never
  // reached stays unread. The clock runs only while the page is visible and
  // the reader has scrolled, pointed or typed in the last minute. Using a
  // visual stops it, because that is counted separately.
  const WORDS_PER_SECOND = 500 / 60;
  const WORDS_PER_SLICE = 10;
  const IDLE_AFTER = 60_000;
  const PAUSE_AFTER_VISUAL = 10_000;
  const blocks = [...copy.children]
    .filter((e) => !e.matches("[data-article-use], .aside"))
    .map((element) => {
      const words = element.textContent.trim().split(/\s+/).length;
      const slices = Math.ceil(words / WORDS_PER_SLICE);
      return { element, unread: Array(slices).fill(words / slices) };
    });
  const unreadWords = () => blocks.reduce((sum, { unread }) => sum + unread.reduce((a, b) => a + b, 0), 0);
  const total = unreadWords();
  const marks = [50, 90];
  let active = -Infinity, usedVisual = -Infinity;
  const act = (event) => {
    if (event.target.closest?.("[data-article-use]")) usedVisual = Date.now();
    else active = Date.now();
  };
  for (const type of ["scroll", "pointermove", "pointerdown", "keydown", "touchmove"]) addEventListener(type, act, { passive: true, capture: true });
  document.addEventListener("input", act);
  const timer = setInterval(() => {
    const now = Date.now();
    if (document.visibilityState !== "visible" || now - active > IDLE_AFTER || now - usedVisual < PAUSE_AFTER_VISUAL) return;
    let left = WORDS_PER_SECOND;
    for (const { element, unread } of blocks) {
      const { top, bottom, height } = element.getBoundingClientRect();
      if (bottom <= 0 || top >= innerHeight) continue;
      const depth = height / unread.length;
      unread.forEach((words, i) => {
        const start = top + i * depth;
        if (start < -1 || start + depth > innerHeight + 1) return;
        const taken = Math.min(left, words);
        unread[i] -= taken;
        left -= taken;
      });
    }
    const share = (1 - unreadWords() / total) * 100;
    while (marks.length && share >= marks[0]) send(`article_read_${marks.shift()}`);
    if (!marks.length) clearInterval(timer);
  }, 1000);

  // The first use of anything marked data-article-use, such as a slider.
  document.addEventListener("input", (event) => {
    const used = event.target.closest("[data-article-use]");
    if (used) send(used.dataset.articleUse);
  });

  // "auxclick" covers links opened in a new tab with the middle button.
  const click = (event) => {
    if (event.type === "auxclick" && event.button !== 1) return;
    const link = event.target.closest("[data-article-click], a[href^='mailto:']");
    if (!link) return;
    if (link.dataset.articleClick) send(link.dataset.articleClick, link.dataset.related && { related: link.dataset.related });
    else send("article_contact");
  };
  document.addEventListener("click", click, true);
  document.addEventListener("auxclick", click, true);
})();
