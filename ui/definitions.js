export const providers = {
  openai: { name: "OpenAI / GPT · API", env: "OPENAI_API_KEY" },
  codex: { name: "Codex CLI · Yerel oturum", cli: "codex", login: "codex login", effort: true },
  gemini: { name: "Google Gemini · API", env: "GEMINI_API_KEY" },
  "gemini-cli": { name: "Gemini CLI · Yerel oturum", cli: "gemini", login: "gemini" },
  claude: { name: "Anthropic Claude · API", env: "ANTHROPIC_API_KEY" },
  "claude-code": { name: "Claude Code · CLI", cli: "claude", env: "ANTHROPIC_API_KEY", effort: true },
  custom: { name: "Özel bağlantı", env: "SIMAYBI_AGENT_URL" },
};
export const effortLabels = { low: "Düşük", medium: "Orta", high: "Yüksek", xhigh: "Çok yüksek" };
export const defaultSkills = [
  { id: "office:sources", name: "Kaynak doğrulama", text: "İddiaları doğrulanmış, tahmini ve doğrulanamamış olarak ayır. Kullanılabilir her kaynağın adını, konumunu ve tarihini belirt. Erişemediğin kaynağı okuduğunu söyleme. Çelişen kaynakları ve eksik kanıtları görünür kıl." },
  { id: "office:video-edit", name: "YouTube kurgu kontrolü", text: "Kurgu önerilerini sahne veya zaman kodu, işlem ve gerekçe olarak yaz. Açılış temposunu, tekrarlanan bölümleri, geçişleri ve B-roll ihtiyaçlarını kontrol et. Zaman kodu verisi yoksa kod üretme." },
  { id: "office:dubbing", name: "Dublaj kalite kontrolü", text: "Hedef dile doğal akan ve repliğin süresine uyan bir metin hazırla. Kaynakta konuşmacı ve zaman kodu varsa koru. Telaffuz, vurgu ve süre sorunlarını repliğin yanında işaretle. Ses kaydı teslim edilmeden kayıt oluşturulduğunu söyleme." },
];

export const supported = /\.(json|md|mdc|markdown|yaml|yml|toml|txt)$/i;
const colors = ["#dcb16a", "#bc7765", "#769ab0", "#91a495", "#c7a47e", "#9388a9"];
const styles = ["square", "round", "visor", "ears"];
const faces = ["smile", "happy", "wink", "sleepy"];
const roles = ["article", "social", "ideas", "editor", "youtube", "dub", "data", "research", "roadmap"];
export const meetingAnalystId = "local:icerik-ekibi.json:kalite";
export const meetingAnalyst = Object.freeze({
  id: meetingAnalystId,
  name: "Kalite ve Performans Analisti",
  role: "Toplantı kalite sorumlusu",
  color: "#779c82",
  style: "round",
  face: "smile",
  provider: "claude-code",
  model: "",
  room: "meeting",
  instructions: "Verilen çıktıları görev uyumu, doğruluk ve kullanılabilirlik açısından incele. Yalnızca verilen token ve süre kayıtlarını kullan.",
});
export const rooms = {
  studio: "Çalışma Odası",
  article: "Yazı Atölyesi",
  social: "Sosyal Medya Stüdyosu",
  youtube: "YouTube Kurgu ve Analiz Odası",
  dub: "Dublaj Stüdyosu",
  data: "Veri ve Kaynak Arşivi",
  ideas: "Fikir Atölyesi",
  editor: "Editör Odası",
  research: "Araştırma Odası",
  roadmap: "Planlama Odası",
  director: "Proje Yönetimi",
  meeting: "Toplantı Odası",
};

export function roomFor(agent) {
  if (agent.director) return "director";
  if (agent.id === meetingAnalystId) return "meeting";
  if (Object.hasOwn(rooms, agent.room) && !["director", "meeting"].includes(agent.room)) return agent.room;
  const role = (agent.name + " " + agent.role).toLocaleLowerCase("tr");
  if (/dublaj|seslendir|dubbing|voice.?over/.test(role)) return "dub";
  if (/youtube|video analiz|izlenme/.test(role)) return "youtube";
  if (/yol harita|roadmap|planlama/.test(role)) return "roadmap";
  if (/araştır|research/.test(role)) return "research";
  if (/veri|arşiv|data|kaynak|research/.test(role)) return "data";
  if (roles.includes(agent.kind)) return agent.kind;
  if (/yazar|blog|bülten|copy/.test(role)) return "article";
  if (/sosyal|social|instagram/.test(role)) return "social";
  if (/editör|editor/.test(role)) return "editor";
  if (/strateji|fikir|kreatif/.test(role)) return "ideas";
  return "studio";
}
const privatePaths = /(^|[\\/])(?:\.env(?:\.[^/\\]*)?|\.git|node_modules|__pycache__|\.venv)(?:[\\/]|$)/i;
const documentation = /(^|\/)(?:readme|license|changelog|contributing|agents|claude|gemini|skill)\.md$/i;
const scalar = value => typeof value === "string" ? value.trim() : "";
const get = (record, ...keys) => keys.map(key => scalar(record[key])).find(Boolean) || "";

export function normalizeProvider(value) {
  if (/^(codex|codex.cli)$/i.test(value)) return "codex";
  if (/^gemini.cli$/i.test(value)) return "gemini-cli";
  if (/^(openai|gpt)$/i.test(value)) return "openai";
  if (/^(google|gemini)$/i.test(value)) return "gemini";
  if (/^claude[ _-]code$/i.test(value)) return "claude-code";
  if (/^(anthropic|claude)$/i.test(value)) return "claude";
  if (/^(custom|webhook)$/i.test(value)) return "custom";
  return "";
}

function visibleName(path) {
  const parts = path.split("/");
  let base = parts.at(-1).replace(/\.[^.]+$/, "");
  if (/^(agent|definition|prompt)(\.agent)?$/i.test(base) && parts.length > 1) base = parts.at(-2);
  return base.replace(/\.agent$/i, "").replace(/[_-]+/g, " ");
}

function readFlat(text, separator) {
  const fields = Object.create(null);
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(separator);
    if (!match) continue;
    const [, key, raw] = match;
    if (raw === "|" || raw === ">") {
      const block = [];
      while (i + 1 < lines.length && (/^\s+\S/.test(lines[i + 1]) || !lines[i + 1].trim())) {
        block.push(lines[++i]);
      }
      const commonIndent = Math.min(...block.filter(line => line.trim()).map(line => line.search(/\S/)));
      fields[key] = block.map(line => line.slice(commonIndent)).join(raw === ">" ? " " : "\n").trim();
      continue;
    }
    if (raw.startsWith('"""') || raw.startsWith("'''")) {
      const marker = raw.slice(0, 3);
      let value = raw.slice(3);
      while (!value.includes(marker) && i + 1 < lines.length) value += "\n" + lines[++i];
      fields[key] = value.split(marker)[0].trim();
      continue;
    }
    fields[key] = raw.replace(/^(['"])(.*)\1$/, "$2");
  }
  return fields;
}

function entries(path, source) {
  if (/\.json$/i.test(path)) {
    const data = JSON.parse(source);
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.agents)) return data.agents;
    if (Array.isArray(data?.ajanlar)) return data.ajanlar;
    if (Array.isArray(data?.assistants)) return data.assistants;
    return [data];
  }
  if (/\.ya?ml$/i.test(path)) {
    return [readFlat(source, /^([\w-]+)\s*:\s*(.*?)\s*$/)];
  }
  if (/\.toml$/i.test(path)) {
    return [readFlat(source, /^([\w-]+)\s*=\s*(.*?)\s*$/)];
  }
  const frontmatter = source.match(/^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
  const body = (frontmatter ? source.slice(frontmatter[0].length) : source).trim();
  const props = frontmatter ? readFlat(frontmatter[1], /^([\w-]+)\s*:\s*(.*?)\s*$/) : {};
  const heading = body.match(/^#\s+([^\n]+)/)?.[1];
  return [{ ...props, name: props.name || props.ad || heading, instructions: body || props.instructions }];
}

export function parseDefinition(path, source, origin, assigned, folder = false, instructionLimit = 48000) {
  path = path.replace(/\\/g, "/");
  if (!supported.test(path) || privatePaths.test(path) || (folder && documentation.test(path))) return [];
  source = source.trim().replace(/^\uFEFF/, "");
  if (!source) return [];
  const seen = new Set();
  return entries(path, source).flatMap((record, i) => {
    if (!record || typeof record !== "object" || Array.isArray(record)) return [];
    const definedName = get(record, "name", "displayName", "display_name", "ad", "title");
    const instructions = get(record, "instructions", "system_prompt", "systemPrompt", "prompt", "system", "talimat", "developer_instructions", "developerInstructions");
    const description = get(record, "role", "description", "aciklama");
    const identifier = get(record, "id", "slug", "agent_id");
    if (!definedName && !instructions && !description && !identifier) return [];
    const identity = identifier || String(i + 1);
    let id = origin + ":" + path + ":" + identity;
    if (seen.has(id)) id += ":" + (i + 1);
    seen.add(id);
    const index = assigned + i;
    const color = get(record, "color", "renk");
    const model = get(record, "model", "model_id", "modelId");
    const effort = get(record, "effort", "reasoning_effort").toLowerCase();
    const providerHint = get(record, "provider", "platform", "runner");
    const inferred = /(?:^|\/)\.claude\//i.test(path) ? "claude-code"
      : /(?:^|\/)\.codex\//i.test(path) ? "codex"
      : /(?:^|\/)\.gemini\//i.test(path) ? "gemini-cli"
      : /(?:^claude[-_/]|\.claude\/)/i.test(path) || /^claude-/i.test(model) ? "claude"
      : /^gemini-/i.test(model) ? "gemini"
      : /^(gpt-|o[134](?:-|$))/i.test(model) ? "openai" : "";
    return [{
      id,
      name: (definedName || visibleName(path) || "Ajan").slice(0, 60),
      role: (description || "İçerik ajanı").replace(/\s+/g, " ").slice(0, 100),
      instructions: (instructions || description).slice(0, instructionLimit),
      provider: normalizeProvider(providerHint || inferred),
      model: (model || get(record, "agent_id")).slice(0, 150),
      effort: Object.hasOwn(effortLabels, effort) ? effort : "",
      skillIds: Array.isArray(record.skillIds) ? [...new Set(record.skillIds.filter(id => typeof id === "string" && id.length <= 120))] : [],
      color: /^#[a-f0-9]{6}$/i.test(color) ? color : colors[index % colors.length],
      style: styles.includes(record.style) ? record.style : styles[index % styles.length],
      face: faces.includes(record.face) ? record.face : faces[index % faces.length],
      kind: roles.includes(record.kind) ? record.kind : "",
      room: get(record, "room", "oda"),
      path,
    }];
  });
}
