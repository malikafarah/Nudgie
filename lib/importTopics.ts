export type ImportedTopic = {
  section: string;
  title: string;
  url: string | null;
  counts_for_gate: boolean;
  revise: boolean;
};

// Splits CSV text, or cells pasted from a spreadsheet (tab separated), into rows.
// Handles quoted cells such as "Sort 0s, 1s and 2s".
export function parseTable(text: string): string[][] {
  const firstLine = text.split("\n", 1)[0];
  const separator = firstLine.includes("\t") ? "\t" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"' && cell === "") quoted = true;
    else if (char === separator) {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") cell += char;
  }
  row.push(cell);
  rows.push(row);
  return rows
    .map((r) => r.map((c) => c.trim()))
    .filter((r) => r.some((c) => c !== ""));
}

// The first row must name the columns: section, title and, if you like, url and
// gate ("yes" if the topic counts for GATE too) and revise ("no" if it should
// not come back for revision).
export function parseTopics(text: string): {
  topics: ImportedTopic[];
  error: string | null;
} {
  const [header, ...rows] = parseTable(text.replace(/^\uFEFF/, ""));
  const names = (header ?? []).map((name) => name.toLowerCase());
  const section = names.indexOf("section");
  const title = names.indexOf("title");
  const url = names.indexOf("url");
  const gate = names.indexOf("gate");
  const revise = names.indexOf("revise");
  if (section === -1 || title === -1) {
    return {
      topics: [],
      error: "The first row must name the columns: section, title, url.",
    };
  }

  const topics: ImportedTopic[] = [];
  let currentSection = "";
  for (const row of rows) {
    // Merged cells leave the section blank on the rows below. Carry it down.
    currentSection = row[section] || currentSection;
    if (!row[title]) continue;
    if (!currentSection) {
      return { topics: [], error: `"${row[title]}" has no section.` };
    }
    const link = url === -1 ? "" : (row[url] ?? "");
    topics.push({
      section: currentSection,
      title: row[title],
      url: /^https?:\/\//.test(link) ? link : null,
      counts_for_gate: gate !== -1 && /^(yes|y|true|1)$/i.test(row[gate] ?? ""),
      revise: revise === -1 || !/^(no|n|false|0)$/i.test(row[revise] ?? ""),
    });
  }
  return {
    topics,
    error: topics.length === 0 ? "There are no topics below the first row." : null,
  };
}
