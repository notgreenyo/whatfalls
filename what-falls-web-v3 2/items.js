// 캡슐 항목 — 인쇄물과 같은 순서
// [긴 이름(질문 화면), 짧은 이름(마지막 모래시계 화면)]
// side: "left" = 모래시계 왼쪽, "right" = 오른쪽
// ⚠ 응답을 받기 시작한 뒤에는 순서를 바꾸지 마세요 (id가 순서로 만들어져요)

const CATEGORIES = [
  { id: "briefing", side: "left", title: "Briefing & Planning", items: [
    ["Competitor & target research", "Competitors"],
    ["Art direction & team coordination", "Art direction"],
    ["Brief & requirements & client talks", "Client briefing"],
    ["Schedule, quote & contract", "Contracts"] ] },
  { id: "research", side: "left", title: "Research & Concept", items: [
    ["Trend & reference research", "Trend research"],
    ["Moodboard & style tile", "Moodboards"],
    ["Concept, keywords & naming", "Concept & naming"],
    ["Copy & text drafts", "Copywriting"],
    ["Learning new tools & trends", "Learning new tools"] ] },
  { id: "sketch", side: "left", title: "Sketch & Drafts", items: [
    ["Concept presentation & pitching", "Pitching"],
    ["Thumbnails & rough sketches (hand)", "Hand sketches"],
    ["Design variations & options", "Design variations"],
    ["Storyboarding", "Storyboarding"] ] },
  { id: "image", side: "left", title: "Image Making and Editing", items: [
    ["Background removal", "Cutouts"],
    ["Photo retouching (skin, objects)", "Photo retouching"],
    ["Color correction & grading", "Color grading"],
    ["Upscaling & resizing", "Upscaling"],
    ["Stock image search & licensing", "Stock images"],
    ["Digital illustration", "Digital illustration"],
    ["Vector tracing & icon creation", "Icons & vectors"],
    ["Infographics & charts", "Infographics"],
    ["Lettering & calligraphy", "Lettering"],
    ["3D modeling & rendering", "3D rendering"],
    ["Hand drawing & illustration", "Hand drawing"],
    ["Photography & lighting", "Photography"],
    ["Patterns & textures & collages", "Collages"],
    ["Image compositing & mockups", "Mockups"] ] },
  { id: "type", side: "right", title: "Typography & Layout", items: [
    ["Multilingual typesetting", "Multilingual type"],
    ["Grid design", "Grids"],
    ["Proofreading & typo checks", "Proofreading"],
    ["Templates & design systems", "Design systems"],
    ["Type design (glyph drawing)", "Type design"],
    ["Type scale & typesetting details", "Typesetting"],
    ["Typeface selection & licensing", "Type selection"],
    ["Scripts, data merge & auto-layout", "Automation"],
    ["Layout variations & rollout", "Layout rollout"],
    ["Feedback & revisions", "Revisions"],
    ["Prepress & print production", "Prepress"] ] },
  { id: "deliverables", side: "right", title: "Deliverables", items: [
    ["Logo design", "Logos"],
    ["Brand identity & guidelines", "Brand identity"],
    ["Stationery & business cards", "Stationery"],
    ["Posters, flyers & brochures", "Posters & flyers"],
    ["Books, magazines & reports", "Editorial"],
    ["Packaging & labels", "Packaging"],
    ["Signage & exhibition graphics", "Signage"],
    ["Presentations & pitch decks", "Pitch decks"],
    ["Merchandise & goods", "Merch"] ] },
  { id: "digital", side: "right", title: "Digital & Motion", items: [
    ["Social media & ad creatives", "Social media"],
    ["Wireframes & prototypes", "Prototypes"],
    ["Web & app UI design", "UI design"],
    ["Accessibility & usability testing", "UX testing"],
    ["Asset export & developer handoff", "Dev handoff"],
    ["HTML/CSS & web optimization", "HTML/CSS"],
    ["Analog animation & stop motion", "Stop motion"],
    ["Motion graphics & video editing", "Motion & video"] ] },
];

CATEGORIES.forEach(cat => {
  cat.items = cat.items.map(([label, short], i) => ({ id: `${cat.id}_${String(i + 1).padStart(2, "0")}`, label, short }));
});
const ALL_ITEMS = CATEGORIES.flatMap(c => c.items);

// 라운드 5개 — key는 데이터에 저장되는 이름
// weight: 마지막 모래시계에서의 위치 (0 = 맨 위 "stays", 1 = 바닥 "replaced")
const ROUNDS = [
  { key: "replaced", weight: 1.00, q: "Which tasks did you use to do, but have now been replaced?", result: "used to do, now replaced" },
  { key: "with_ai",  weight: 0.25, q: "Which tasks do you still do, but now with the help of AI?", result: "still do it, with help of AI" },
  { key: "fading",   weight: 0.75, q: "Which tasks do you still do, but expect to disappear?", result: "expect to disappear" },
  { key: "changing", weight: 0.50, q: "Which tasks are changing, but you're unsure where they're heading?", result: "changing, unsure" },
  { key: "stays",    weight: 0.00, q: "Which tasks are still the core of your work?", result: "still core work" },
];

// Step 2 질문
const STEP2 = [
  "Is there a task you do that was missing from the list?",
  "Think of one task you no longer do. Do you miss it — or are you glad it's gone?",
  "What do you bring to a project that a client can't get from a tool?",
  "Will your job still exist in 10 years? What would it look like?",
  "When you think about how your work is changing, what do you feel? (one word is enough)",
];
