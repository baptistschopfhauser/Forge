// The app is written in German. For the English build this swaps every text for its entry in en.json.
// Key: the German text, placeholders as {0}, {1}. {0a} puts the value in lower case, for nouns inside an English sentence.
// "file.tsx|Text" wins over "Text" where one word needs two translations.
import { readFileSync } from "node:fs";
import ts from "typescript";

export const EN = JSON.parse(readFileSync(new URL("./en.json", import.meta.url), "utf8"));

const parse = (code, file) => ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);

/** The text of a node, or undefined if it is none. Placeholders of a template become {0}, {1}. */
function textOf(node) {
  if (ts.isJsxText(node)) return node.text.replace(/\s+/g, " ").trim();
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  // Labels written as object keys: { Front: …, Seite: … }.
  if (ts.isIdentifier(node) && ts.isPropertyAssignment(node.parent) && node.parent.name === node && /^[A-ZÄÖÜ]/.test(node.text)) return node.text;
  if (ts.isTemplateExpression(node)) return node.head.text + node.templateSpans.map((span, index) => `{${index}}${span.literal.text}`).join("");
}
const skipped = (node) => ts.isImportDeclaration(node) || ts.isExportDeclaration(node) || ts.isTypeNode(node) || (ts.isJsxAttribute(node) && node.name.getText() === "className");

/** Every text in a source file. */
export function texts(code, file) {
  const found = [];
  const visit = (node) => {
    if (skipped(node)) return;
    const text = textOf(node);
    if (text) found.push(text);
    ts.forEachChild(node, visit);
  };
  visit(parse(code, file));
  return found;
}

export function translate(code, file, used = new Set()) {
  const name = file.split("/").at(-1);
  const splice = (from, to, edits) => edits.reduceRight((text, [start, end, value]) => text.slice(0, start - from) + value + text.slice(end - from), code.slice(from, to));
  const collect = (node, edits = []) => {
    if (skipped(node)) return edits;
    const text = textOf(node);
    const key = [`${name}|${text}`, text].find((item) => item && Object.hasOwn(EN, item));
    if (key === undefined) {
      ts.forEachChild(node, (child) => void collect(child, edits));
      return edits;
    }
    used.add(key);
    const english = EN[key];
    const start = node.getStart();
    if (ts.isJsxText(node)) {
      const lead = node.text.length - node.text.trimStart().length;
      edits.push([node.pos + lead, node.pos + node.text.trimEnd().length, /[{}<>]/.test(english) ? `{${JSON.stringify(english)}}` : english]);
    } else if (ts.isTemplateExpression(node)) {
      const inner = node.templateSpans.map(({ expression }) => splice(expression.getStart(), expression.end, collect(expression)));
      edits.push([start, node.end, `\`${english.replace(/[`\\]/g, "\\$&").replace(/\{(\d+)(a?)\}/g, (_, index, small) => `\${${small ? `(${inner[index]}).toLowerCase()` : inner[index]}}`)}\``]);
    } else {
      const value = JSON.stringify(english);
      edits.push([start, node.end, ts.isJsxAttribute(node.parent) ? `{${value}}` : value]);
    }
    return edits;
  };
  return splice(0, code.length, collect(parse(code, file)));
}

// Words that only occur on the German side. A text that contains one of them and has no entry was forgotten.
const words = (list) => new Set(list.flatMap((text) => text.toLowerCase().match(/[a-zäöüß]{3,}/g) ?? []));
const said = words(Object.values(EN));
const german = new Set([...words(Object.keys(EN).map((key) => key.split("|").at(-1)))].filter((word) => !said.has(word)));

/** German texts in a source file that en.json does not cover. Single lower-case words are ids, texts over several lines are part lists. */
export const forgotten = (code, file) => {
  const name = file.split("/").at(-1);
  return texts(code, file).filter((text) => !text.includes("\n") && /[A-ZÄÖÜäöüß ]/.test(text) && !Object.hasOwn(EN, text) && !Object.hasOwn(EN, `${name}|${text}`) &&
    !/(^| )(px|min-h|text)-|^https?:|\.html$/.test(text) && (/[äöüßÄÖÜ]|\bHE\b|z\. B\./.test(text) || [...words([text])].some((word) => german.has(word))));
};

/** Vite plugin: the whole app in English. */
export const english = {
  name: "forge-english",
  enforce: "pre",
  transform: (code, id) => (/\/src\/.+\.tsx?$/.test(id) ? translate(code, id) : null),
};
