// Çalışma anı çevirisi. Ekran metinlerinin anahtarı Türkçe kaynak metindir.
// Metin düğümleri ve placeholder / title / aria-label / alt öznitelikleri izlenir, uygulama kodu değişmez.
export const languages = [["tr", "Türkçe"], ["en", "English"], ["de", "Deutsch"], ["fr", "Français"], ["es", "Español"]];
const tags = { tr: "tr-TR", en: "en-GB", de: "de-DE", fr: "fr-FR", es: "es-ES" };
const names = { en: "English", de: "German (Deutsch)", fr: "French (Français)", es: "Spanish (Español)" };
const attributes = ["placeholder", "title", "aria-label", "alt"];

let language = "tr";
let exact = new Map();
let patterns = [];
let observer;
const texts = new WeakMap();
const attrs = new WeakMap();

export const getLanguage = () => language;
// Yerleşik ajan ve skill metinleri için: yalnız tam eşleşme çevrilir, kullanıcının kendi metni değişmez.
export const builtIn = text => (typeof text === "string" && exact.get(text)) || text;
export const localeTag = () => tags[language];

// Ajanlara giden istemlerin sonuna eklenir: yanıtlar seçilen dilde gelsin.
export function languageNote() {
  const name = names[language];
  return name ? `Respond in ${name}. Write every natural-language field you produce (reply, task, name, role, instructions, evidence, recommendation, summaries) in ${name}.` : "";
}

const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function build(dictionary) {
  exact = new Map();
  patterns = [];
  for (const [source, target] of Object.entries(dictionary)) {
    if (!/\{\d\}/.test(source)) {
      exact.set(source, target);
      continue;
    }
    const regex = new RegExp("^" + escape(source).replace(/\\\{(\d)\\\}/g, "([\\s\\S]+?)") + "$");
    patterns.push([regex, target, source.length]);
  }
  patterns.sort((a, b) => b[2] - a[2]);
}

function lookup(text) {
  if (exact.has(text)) return exact.get(text);
  for (const [regex, target] of patterns) {
    const match = regex.exec(text);
    if (match) return target.replace(/\{(\d)\}/g, (_, index) => core(match[Number(index) + 1]));
  }
  return undefined;
}

function core(text) {
  const hit = lookup(text);
  if (hit !== undefined) return hit;
  // Önce cümlelere, sonra " · " parçalarına bölünür: bileşik metinler parça parça çevrilir.
  const sentences = text.split(/(?<=[.!?…])\s+/);
  if (sentences.length > 1) {
    const done = sentences.map(core);
    return done.some((part, index) => part !== sentences[index]) ? done.join(" ") : text;
  }
  if (text.includes(" · ")) {
    const parts = text.split(" · ");
    const done = parts.map(core);
    if (done.some((part, index) => part !== parts[index])) return done.join(" · ");
  }
  return text;
}

export function t(text, values = []) {
  const source = String(text);
  const done = language === "tr" ? source : (() => {
    const [, lead, body, tail] = source.match(/^(\s*)([\s\S]*?)(\s*)$/);
    return body ? lead + core(body) + tail : source;
  })();
  return done.replace(/\{(\d)\}/g, (match, index) => values[Number(index)] ?? match);
}

const skipped = node => node.parentElement?.closest("script, style, textarea, [data-no-i18n], #result-content, .chat-entry.user p");

function translateText(node) {
  if (skipped(node)) return;
  const record = texts.get(node);
  const source = record && record.out === node.data ? record.src : node.data;
  const out = t(source);
  if (out !== node.data) node.data = out;
  texts.set(node, { src: source, out });
}

function translateAttribute(element, name) {
  if (!element.hasAttribute?.(name) || element.closest("[data-no-i18n]")) return;
  const map = attrs.get(element) || attrs.set(element, new Map()).get(element);
  const current = element.getAttribute(name);
  const record = map.get(name);
  const source = record && record.out === current ? record.src : current;
  const out = t(source);
  if (out !== current) element.setAttribute(name, out);
  map.set(name, { src: source, out });
}

export function translateTree(root) {
  if (root.nodeType === Node.TEXT_NODE) return translateText(root);
  if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  if (root.nodeType === Node.ELEMENT_NODE) for (const name of attributes) translateAttribute(root, name);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === Node.TEXT_NODE) translateText(node);
    else for (const name of attributes) translateAttribute(node, name);
  }
}

function observe() {
  observer ||= new MutationObserver(records => {
    for (const record of records) {
      if (record.type === "characterData") translateText(record.target);
      else if (record.type === "attributes") translateAttribute(record.target, record.attributeName);
      else for (const node of record.addedNodes) translateTree(node);
    }
  });
  observer.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: attributes });
}

export async function setLanguage(code) {
  if (!tags[code]) code = "tr";
  if (code === "tr") {
    exact = new Map();
    patterns = [];
  } else {
    build((await import(`./locale-${code}.js`)).default);
  }
  language = code;
  document.documentElement.lang = code;
  translateTree(document.documentElement);
  document.title = "simaybi | " + t("Ofisim");
  observe();
}
