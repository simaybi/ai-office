export const sourceLimit = 24000;
const noteLimit = 1800;
const contextLimit = 5800;
const stop = new Set("ne zaman ve hangi bir icin sonra olan nicin nasil gore kadar eski yeni ile basliyor bilgilerini bana hakkinda lütfen lutfen".split(" "));
const normalize = text => text.toLocaleLowerCase("tr").replaceAll("ı", "i").normalize("NFD").replace(/\p{M}/gu, "");
const words = text => normalize(text).match(/[a-z0-9]+/g) || [];

export function fingerprint(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(36) + "-" + text.length;
}

export function cleanSource(raw) {
  return raw.replace(/^\uFEFF/, "").split(/\r?\n/).flatMap((line, index) => {
    line = line.replace(/[\t ]+/g, " ").trim();
    if (!line) return [];
    const caption = line.match(/^(\d+:\d{2})(?:\d+\s*dakika\s*\d*\s*|\d+\s*)saniye\s*(.*)$/i)
      || line.match(/^\[?(\d+:\d{2})\]?\s+(.*)$/);
    const text = caption ? caption[2].trim() : line;
    if (!text) return [];
    const at = caption ? caption[1] : "Satır " + (index + 1);
    const chunks = text.match(/.{1,620}(?:\s+|$)|.{1,620}/gu) || [];
    return chunks.map((chunk, i) => ({ at: chunks.length > 1 ? at + " / " + (i + 1) : at, text: chunk.trim() }));
  });
}

function indexedParts(entries) {
  const parts = [];
  for (const entry of entries) {
    if (entry.kind === "note") {
      parts.push({ entry, start: 0, end: 1, text: entry.text, search: words(entry.title + " " + (entry.task || "") + " " + entry.text) });
      continue;
    }
    for (let start = 0; start < entry.lines.length; start += 3) {
      const end = Math.min(entry.lines.length, start + 5);
      const text = entry.lines.slice(start, end).map(line => line.text).join(" ");
      parts.push({ entry, start, end, text, search: words(text) });
      if (end === entry.lines.length) break;
    }
  }
  return parts;
}

function queryParts(task) {
  return task.split(/\s+ve\s+|[?;\n]+/iu).filter(part => words(part).length > 2).slice(0, 4).map(part => {
    const query = normalize(part).replace(/devreye giriyor/gu, "basliyor").replace(/gunluk/gu, "gun");
    return [...new Set(words(query).filter(word => !stop.has(word) && (word.length >= 4 || /^\d+$/.test(word))))]
      .map(word => word.slice(0, 6));
  });
}

function rank(parts, terms) {
  const average = parts.reduce((sum, part) => sum + part.search.length, 0) / (parts.length || 1);
  const termCounts = terms.map(term => parts.map(part => part.search.filter(word => word.startsWith(term)).length));
  const weights = termCounts.map(counts => {
    const matches = counts.filter(Boolean).length;
    return Math.max(.000001, Math.log((parts.length - matches + .5) / (matches + .5)));
  });
  return parts.map((part, index) => {
    const length = 1.2 * (.25 + .75 * part.search.length / (average || 1));
    const score = termCounts.reduce((sum, counts, term) => sum + weights[term] * counts[index] * 2.2 / (length + counts[index]), 0);
    return { part, score };
  }).filter(item => item.score > 0).sort((a, b) => b.score - a.score);
}

function cited(line) {
  return "[" + line.at + "] " + line.text;
}

export function selectContext(entries, task, mode, sourceId, agentId, linkedNote) {
  if (mode === "full") {
    const source = entries.find(entry => entry.kind === "source" && entry.id === sourceId);
    if (!source) return { error: "Tam kaynak için arşivden bir belge seç." };
    const text = "[" + source.title + "]\n" + source.lines.map(cited).join("\n");
    if (text.length > sourceLimit) return { error: "Tam kaynak bu istek için uzun. İlgili not ve pasajları seçebilirsin." };
    return { text, stable: text, titles: [source.title], refs: [source.id] };
  }
  const query = queryParts(task);
  const relevant = entries.filter(entry => entry.id !== undefined &&
    !(entry.agentId === agentId && sameTask(entry.task) === sameTask(task)));
  const notes = indexedParts(relevant.filter(entry => entry.kind === "note" && (
    !entry.refs?.length || entry.refs.every(id => entries.some(doc => doc.id === id))
  )));
  const sources = mode === "notes" ? [] : indexedParts(relevant.filter(entry => entry.kind === "source"));
  const userNotes = notes.filter(part => !part.entry.agentId);
  const agentNotes = notes.filter(part => part.entry.agentId);
  const picked = new Set();
  const linked = notes.find(part => part.entry.id === linkedNote);
  if (linked) picked.add(linked);
  for (const terms of query) {
    for (const { part } of rank(userNotes, terms).slice(0, 1)) picked.add(part);
    for (const { part } of rank(sources, terms).slice(0, 2)) picked.add(part);
  }
  for (const terms of query) {
    for (const { part } of rank(agentNotes, terms).slice(0, 1)) picked.add(part);
  }
  const lines = new Map();
  const blocks = [];
  const stableBlocks = [];
  let length = 0;
  for (const part of picked) {
    const { entry, start, end } = part;
    if (entry.kind === "note") {
      const title = entry.refs?.length ? entry.title + " · kaynakları: " + entry.refs.map(id => entries.find(doc => doc.id === id)?.title).filter(Boolean).join(", ") : entry.title;
      const text = "[" + title + " · " + (entry.agentId ? "ajan çalışma notu" : "kullanıcı notu") + "] " + part.text;
      if (length + text.length + 2 > contextLimit) continue;
      blocks.push({ text, entry });
      if (!entry.agentId || entry.id === linkedNote) stableBlocks.push(text);
      length += text.length + 2;
    } else {
      const seen = lines.get(entry.id) || new Set();
      lines.set(entry.id, seen);
      const first = Math.max(0, start - 1);
      const last = Math.min(entry.lines.length, end + 2);
      let headed = false;
      for (let index = first; index < last; index++) {
        if (seen.has(index)) continue;
        const heading = headed ? "" : "[" + entry.title + "]\n";
        const text = heading + cited(entry.lines[index]);
        if (length + text.length + 2 > contextLimit) break;
        blocks.push({ text, entry });
        stableBlocks.push(text);
        seen.add(index);
        headed = true;
        length += text.length + 2;
      }
    }
  }
  return {
    text: blocks.map(block => block.text).join("\n"),
    stable: stableBlocks.join("\n"),
    titles: [...new Set(blocks.map(({ entry }) => entry.title))],
    refs: [...new Set(blocks.flatMap(({ entry }) => entry.agentId ? entry.refs || [] : [entry.id]))],
  };
}

export const sameTask = text => (text || "").normalize("NFC").trim().replace(/\r\n/g, "\n");
export const needsFreshResult = task => /\b(bugun|guncel|guncelle|guncelligini|yeniden|son durum|en son|su an|bu hafta|son [0-9]+ gun)\b/.test(normalize(task));

export const ruleLimit = 4000;

export function uniqueRules(lines) {
  const rules = new Map();
  for (const line of lines) {
    const rule = line.trim().replace(/[\t ]+/g, " ");
    const key = rule.normalize("NFC").toLocaleLowerCase("tr").replace(/[.!]+$/, "");
    if (key && !rules.has(key)) rules.set(key, rule);
  }
  return [...rules.values()].join("\n");
}

export function readRuleDirectives(input, allowTeamRules) {
  const personal = [];
  const team = [];
  const task = [];
  let fence;
  for (const line of input.split(/\r?\n/)) {
    const trimmed = line.trim();
    const marker = trimmed.match(/^(`{3,}|~{3,})(.*)$/);
    if (marker) {
      if (!fence) fence = marker[1];
      else if (marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = undefined;
      task.push(line);
      continue;
    }
    const directive = !fence && trimmed.match(/^(kal[ıiİ]c[ıiİ] kural\s*:\s*|ek[iİ]p kural[ıiİ]\s*:\s*|bundan (?:sonra|böyle)(?:\s*[:,]\s*|\s+))(\S.*)$/iu);
    const shared = directive && /^ek/i.test(directive[1]);
    const question = directive && /^bundan/i.test(directive[1]) && trimmed.endsWith("?");
    if (directive && !question && (!shared || allowTeamRules)) {
      (shared ? team : personal).push(directive[2]);
    } else {
      task.push(line);
    }
  }
  return { personal, team, task: task.join("\n").trim() };
}

export function resultWithNote(text) {
  const marker = text.lastIndexOf("\n--- VARDIYA NOTU ---");
  if (marker < 0) return { result: text, note: "" };
  const result = text.slice(0, marker).trim();
  if (!result) return { result: text, note: "" };
  return { result, note: text.slice(marker + "\n--- VARDIYA NOTU ---".length).trim().slice(0, noteLimit) };
}
