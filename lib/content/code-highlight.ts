export type CodeTokenType =
  | "plain"
  | "comment"
  | "string"
  | "keyword"
  | "type"
  | "number"
  | "function"
  | "property"
  | "decorator"
  | "operator"
  | "punctuation";

export interface CodeToken {
  type: CodeTokenType;
  value: string;
}

export type CanonicalLanguage =
  | "python"
  | "dart"
  | "rust"
  | "csharp"
  | "typescript"
  | "javascript"
  | "php"
  | "sql"
  | "bash"
  | "yaml"
  | "json"
  | "dockerfile"
  | "css"
  | "html"
  | "toml"
  | "text";

export interface LanguageMetadata {
  id: CanonicalLanguage;
  label: string;
  /** Icon name understood by TechIcon for crisp header badge rendering. */
  iconName: string;
  /** Canonical formatter specification label shown in the code header rail. */
  formatterName: string;
  indentWidth: number;
  formatterMode: "indent-only" | "brace" | "json" | "sql" | "yaml" | "raw";
}

const LANGUAGE_META: Record<CanonicalLanguage, LanguageMetadata> = {
  python: {
    id: "python",
    label: "Python",
    iconName: "Python",
    formatterName: "PEP 8 · 4SP",
    indentWidth: 4,
    formatterMode: "indent-only",
  },
  dart: {
    id: "dart",
    label: "Dart",
    iconName: "Dart",
    formatterName: "DARTFMT · 2SP",
    indentWidth: 2,
    formatterMode: "brace",
  },
  rust: {
    id: "rust",
    label: "Rust",
    iconName: "Rust",
    formatterName: "RUSTFMT · 4SP",
    indentWidth: 4,
    formatterMode: "brace",
  },
  csharp: {
    id: "csharp",
    label: "C#",
    iconName: "C#",
    formatterName: "DOTNET · 4SP",
    indentWidth: 4,
    formatterMode: "brace",
  },
  typescript: {
    id: "typescript",
    label: "TypeScript",
    iconName: "TypeScript",
    formatterName: "PRETTIER · 2SP",
    indentWidth: 2,
    formatterMode: "brace",
  },
  javascript: {
    id: "javascript",
    label: "JavaScript",
    iconName: "JavaScript",
    formatterName: "PRETTIER · 2SP",
    indentWidth: 2,
    formatterMode: "brace",
  },
  php: {
    id: "php",
    label: "PHP",
    iconName: "PHP",
    formatterName: "PSR-12 · 4SP",
    indentWidth: 4,
    formatterMode: "brace",
  },
  sql: {
    id: "sql",
    label: "SQL",
    iconName: "PostgreSQL",
    formatterName: "PGSQL · 2SP",
    indentWidth: 2,
    formatterMode: "sql",
  },
  bash: {
    id: "bash",
    label: "Shell",
    iconName: "REST API",
    formatterName: "SHFMT · 2SP",
    indentWidth: 2,
    formatterMode: "indent-only",
  },
  yaml: {
    id: "yaml",
    label: "YAML",
    iconName: "Docker",
    formatterName: "YAML · 2SP",
    indentWidth: 2,
    formatterMode: "yaml",
  },
  json: {
    id: "json",
    label: "JSON",
    iconName: "REST API",
    formatterName: "JSON · 2SP",
    indentWidth: 2,
    formatterMode: "json",
  },
  dockerfile: {
    id: "dockerfile",
    label: "Dockerfile",
    iconName: "Docker",
    formatterName: "DOCKER · 2SP",
    indentWidth: 2,
    formatterMode: "indent-only",
  },
  css: {
    id: "css",
    label: "CSS",
    iconName: "CSS",
    formatterName: "PRETTIER · 2SP",
    indentWidth: 2,
    formatterMode: "brace",
  },
  html: {
    id: "html",
    label: "HTML",
    iconName: "HTML",
    formatterName: "HTML · 2SP",
    indentWidth: 2,
    formatterMode: "indent-only",
  },
  toml: {
    id: "toml",
    label: "TOML",
    iconName: "Rust",
    formatterName: "TAPLO · 2SP",
    indentWidth: 2,
    formatterMode: "indent-only",
  },
  text: {
    id: "text",
    label: "Plain Text",
    iconName: "Docs",
    formatterName: "RAW",
    indentWidth: 2,
    formatterMode: "raw",
  },
};

const LANGUAGE_ALIASES: Record<string, CanonicalLanguage> = {
  py: "python",
  python: "python",
  python3: "python",
  dart: "dart",
  flutter: "dart",
  rs: "rust",
  rust: "rust",
  cs: "csharp",
  "c#": "csharp",
  csharp: "csharp",
  unity: "csharp",
  hlsl: "csharp",
  glsl: "csharp",
  ts: "typescript",
  tsx: "typescript",
  typescript: "typescript",
  js: "javascript",
  jsx: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  javascript: "javascript",
  php: "php",
  laravel: "php",
  sql: "sql",
  postgres: "sql",
  postgresql: "sql",
  pgsql: "sql",
  sh: "bash",
  bash: "bash",
  zsh: "bash",
  shell: "bash",
  console: "bash",
  yml: "yaml",
  yaml: "yaml",
  json: "json",
  jsonc: "json",
  docker: "dockerfile",
  dockerfile: "dockerfile",
  css: "css",
  scss: "css",
  html: "html",
  xml: "html",
  svg: "html",
  toml: "toml",
  ini: "toml",
  env: "bash",
  txt: "text",
  text: "text",
  plain: "text",
};

export function resolveLanguageMetadata(rawLang?: string): LanguageMetadata {
  const normalized = (rawLang ?? "").trim().toLowerCase();
  const canonical = LANGUAGE_ALIASES[normalized] ?? "text";
  return LANGUAGE_META[canonical];
}

function dedentAndTrim(source: string, tabWidth: number): string[] {
  const expanded = source
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/\t/g, " ".repeat(tabWidth)).replace(/[ \t]+$/g, ""));

  while (expanded.length > 0 && expanded[0].trim() === "") expanded.shift();
  while (expanded.length > 0 && expanded[expanded.length - 1].trim() === "") expanded.pop();

  let minIndent = Number.POSITIVE_INFINITY;
  for (const line of expanded) {
    if (line.trim() === "") continue;
    const match = /^ */.exec(line);
    const spaces = match ? match[0].length : 0;
    if (spaces < minIndent) minIndent = spaces;
  }

  if (!Number.isFinite(minIndent) || minIndent === 0) {
    return expanded;
  }
  return expanded.map((line) => (line.trim() === "" ? "" : line.slice(minIndent)));
}

function stripQuotedAndCommentsForBraceBalance(line: string): string {
  let out = "";
  let quote: string | null = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    const next = line[i + 1];
    if (quote) {
      if (ch === "\\" && i + 1 < line.length) {
        i++;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "/" && next === "/") break;
    if (ch === "/" && next === "*") {
      const end = line.indexOf("*/", i + 2);
      if (end === -1) break;
      i = end + 1;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
      continue;
    }
    out += ch;
  }
  return out;
}

function formatBraceLanguage(lines: string[], indentWidth: number): string {
  // Preserve already cleanly indented code when lines contain explicit indentation;
  // normalize inconsistent or flat indentation using brace/paren/bracket depth.
  const unit = " ".repeat(indentWidth);
  let depth = 0;
  const result: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (trimmed === "") {
      // Collapse consecutive blank lines to at most one
      if (result.length > 0 && result[result.length - 1] !== "") {
        result.push("");
      }
      continue;
    }

    const clean = stripQuotedAndCommentsForBraceBalance(trimmed);
    const leadingClosers = /^[\}\]\)]+/.exec(clean)?.[0].length ?? 0;
    const effectiveDepth = Math.max(0, depth - leadingClosers);

    // Chained method calls (e.g. Rust `.arg(...)`, Dart `..cascade`, JS `.then(...)`)
    // get a single continuation indent level when not already deeper.
    const isMethodChain = /^\.[A-Za-z_]/.test(trimmed) && effectiveDepth === depth;
    const lineDepth = isMethodChain ? effectiveDepth + 1 : effectiveDepth;

    result.push(`${unit.repeat(lineDepth)}${trimmed}`);

    let opens = 0;
    let closes = 0;
    for (const ch of clean) {
      if (ch === "{" || ch === "(" || ch === "[") opens++;
      else if (ch === "}" || ch === ")" || ch === "]") closes++;
    }
    depth = Math.max(0, depth + opens - closes);
  }

  return result.join("\n");
}

const SQL_CLAUSE_KEYWORDS =
  /\b(select|from|where|inner join|left join|right join|full join|join|on|group by|order by|having|limit|offset|insert into|values|update|set|delete from|create table|alter table|returning|union all|union|with|as|and|or|not|in|is|null|distinct|case|when|then|else|end|asc|desc|on conflict|do update|do nothing)\b/gi;

function formatSql(lines: string[]): string {
  return lines
    .map((line) => {
      if (line.trim().startsWith("--")) return line;
      // Uppercase SQL clauses outside single-quoted string literals
      return line
        .split(/('(?:''|[^'])*')/g)
        .map((segment, idx) =>
          idx % 2 === 1 ? segment : segment.replace(SQL_CLAUSE_KEYWORDS, (kw) => kw.toUpperCase())
        )
        .join("");
    })
    .join("\n");
}

function formatJson(raw: string, indentWidth: number): string {
  try {
    const parsed: unknown = JSON.parse(raw);
    return JSON.stringify(parsed, null, indentWidth);
  } catch {
    return dedentAndTrim(raw, indentWidth).join("\n");
  }
}

/**
 * Formats a code block according to its language-specific canonical style rules
 * (PEP 8 4sp, dartfmt 2sp, rustfmt 4sp, dotnet C# 4sp, Prettier 2sp, JSON pretty-print,
 * PostgreSQL clause casing, YAML 2sp) while preserving semantic indentation & comments.
 */
export function formatCodeBlock(code: string, rawLang?: string): string {
  const meta = resolveLanguageMetadata(rawLang);
  if (meta.formatterMode === "json") {
    return formatJson(code, meta.indentWidth);
  }

  const lines = dedentAndTrim(code, meta.indentWidth);
  if (lines.length === 0) return "";

  switch (meta.formatterMode) {
    case "brace":
      return formatBraceLanguage(lines, meta.indentWidth);
    case "sql":
      return formatSql(lines);
    case "yaml":
    case "indent-only":
    case "raw":
    default:
      return lines.join("\n");
  }
}

const KEYWORDS_BY_LANG: Record<CanonicalLanguage, Set<string>> = {
  python: new Set([
    "and",
    "as",
    "assert",
    "async",
    "await",
    "break",
    "class",
    "continue",
    "def",
    "del",
    "elif",
    "else",
    "except",
    "finally",
    "for",
    "from",
    "global",
    "if",
    "import",
    "in",
    "is",
    "lambda",
    "match",
    "nonlocal",
    "not",
    "or",
    "pass",
    "raise",
    "return",
    "try",
    "while",
    "with",
    "yield",
    "self",
    "cls",
  ]),
  dart: new Set([
    "abstract",
    "as",
    "assert",
    "async",
    "await",
    "base",
    "break",
    "case",
    "catch",
    "class",
    "const",
    "continue",
    "default",
    "deferred",
    "do",
    "else",
    "enum",
    "export",
    "extends",
    "extension",
    "external",
    "factory",
    "final",
    "finally",
    "for",
    "get",
    "if",
    "implements",
    "import",
    "in",
    "interface",
    "is",
    "late",
    "mixin",
    "new",
    "on",
    "operator",
    "part",
    "required",
    "rethrow",
    "return",
    "sealed",
    "set",
    "show",
    "static",
    "super",
    "switch",
    "sync",
    "this",
    "throw",
    "try",
    "typedef",
    "var",
    "void",
    "when",
    "while",
    "with",
    "yield",
  ]),
  rust: new Set([
    "as",
    "async",
    "await",
    "break",
    "const",
    "continue",
    "crate",
    "dyn",
    "else",
    "enum",
    "extern",
    "fn",
    "for",
    "if",
    "impl",
    "in",
    "let",
    "loop",
    "match",
    "mod",
    "move",
    "mut",
    "pub",
    "ref",
    "return",
    "self",
    "Self",
    "static",
    "struct",
    "super",
    "trait",
    "type",
    "unsafe",
    "use",
    "where",
    "while",
  ]),
  csharp: new Set([
    "abstract",
    "as",
    "async",
    "await",
    "base",
    "break",
    "case",
    "catch",
    "checked",
    "class",
    "const",
    "continue",
    "default",
    "delegate",
    "do",
    "else",
    "enum",
    "event",
    "explicit",
    "extern",
    "finally",
    "fixed",
    "for",
    "foreach",
    "get",
    "if",
    "implicit",
    "in",
    "init",
    "interface",
    "internal",
    "is",
    "lock",
    "namespace",
    "new",
    "operator",
    "out",
    "override",
    "params",
    "partial",
    "private",
    "protected",
    "public",
    "readonly",
    "record",
    "ref",
    "required",
    "return",
    "sealed",
    "set",
    "sizeof",
    "stackalloc",
    "static",
    "struct",
    "switch",
    "this",
    "throw",
    "try",
    "typeof",
    "unchecked",
    "unsafe",
    "using",
    "var",
    "virtual",
    "void",
    "volatile",
    "where",
    "while",
    "yield",
  ]),
  typescript: new Set([
    "as",
    "async",
    "await",
    "break",
    "case",
    "catch",
    "class",
    "const",
    "continue",
    "declare",
    "default",
    "delete",
    "do",
    "else",
    "enum",
    "export",
    "extends",
    "finally",
    "for",
    "from",
    "function",
    "get",
    "if",
    "implements",
    "import",
    "in",
    "infer",
    "instanceof",
    "interface",
    "is",
    "keyof",
    "let",
    "new",
    "of",
    "private",
    "protected",
    "public",
    "readonly",
    "return",
    "satisfies",
    "set",
    "static",
    "super",
    "switch",
    "this",
    "throw",
    "try",
    "type",
    "typeof",
    "var",
    "void",
    "while",
    "yield",
  ]),
  javascript: new Set([
    "as",
    "async",
    "await",
    "break",
    "case",
    "catch",
    "class",
    "const",
    "continue",
    "default",
    "delete",
    "do",
    "else",
    "export",
    "extends",
    "finally",
    "for",
    "from",
    "function",
    "get",
    "if",
    "import",
    "in",
    "instanceof",
    "let",
    "new",
    "of",
    "return",
    "set",
    "static",
    "super",
    "switch",
    "this",
    "throw",
    "try",
    "typeof",
    "var",
    "void",
    "while",
    "yield",
  ]),
  php: new Set([
    "abstract",
    "array",
    "as",
    "break",
    "case",
    "catch",
    "class",
    "const",
    "continue",
    "default",
    "echo",
    "else",
    "elseif",
    "enum",
    "extends",
    "final",
    "finally",
    "fn",
    "for",
    "foreach",
    "function",
    "if",
    "implements",
    "interface",
    "match",
    "namespace",
    "new",
    "private",
    "protected",
    "public",
    "readonly",
    "return",
    "static",
    "switch",
    "throw",
    "trait",
    "try",
    "use",
    "while",
    "yield",
  ]),
  sql: new Set([
    "SELECT",
    "FROM",
    "WHERE",
    "JOIN",
    "INNER",
    "LEFT",
    "RIGHT",
    "FULL",
    "OUTER",
    "ON",
    "GROUP",
    "BY",
    "ORDER",
    "HAVING",
    "LIMIT",
    "OFFSET",
    "INSERT",
    "INTO",
    "VALUES",
    "UPDATE",
    "SET",
    "DELETE",
    "CREATE",
    "ALTER",
    "DROP",
    "TABLE",
    "INDEX",
    "PRIMARY",
    "KEY",
    "FOREIGN",
    "REFERENCES",
    "NOT",
    "NULL",
    "AND",
    "OR",
    "IN",
    "IS",
    "AS",
    "DISTINCT",
    "RETURNING",
    "WITH",
    "CASE",
    "WHEN",
    "THEN",
    "ELSE",
    "END",
    "CONFLICT",
    "DO",
    "NOTHING",
    "ASC",
    "DESC",
    "DEFAULT",
    "UNIQUE",
    "CHECK",
    "CONSTRAINT",
    "BEGIN",
    "COMMIT",
    "ROLLBACK",
  ]),
  bash: new Set([
    "if",
    "then",
    "else",
    "elif",
    "fi",
    "for",
    "in",
    "do",
    "done",
    "while",
    "until",
    "case",
    "esac",
    "function",
    "local",
    "export",
    "readonly",
    "set",
    "trap",
    "exit",
    "return",
    "break",
    "continue",
    "source",
    "exec",
    "sudo",
    "docker",
    "git",
    "pnpm",
    "npm",
    "node",
    "curl",
    "ssh",
  ]),
  dockerfile: new Set([
    "FROM",
    "AS",
    "WORKDIR",
    "COPY",
    "ADD",
    "RUN",
    "ENV",
    "ARG",
    "EXPOSE",
    "USER",
    "CMD",
    "ENTRYPOINT",
    "HEALTHCHECK",
    "VOLUME",
    "LABEL",
    "STOPSIGNAL",
    "SHELL",
  ]),
  yaml: new Set(["true", "false", "null", "yes", "no"]),
  json: new Set(["true", "false", "null"]),
  css: new Set([
    "@media",
    "@layer",
    "@keyframes",
    "@supports",
    "@import",
    "from",
    "to",
    "important",
  ]),
  html: new Set([]),
  toml: new Set(["true", "false"]),
  text: new Set([]),
};

const PRIMITIVE_TYPES = new Set([
  "bool",
  "boolean",
  "byte",
  "char",
  "decimal",
  "double",
  "dynamic",
  "f32",
  "f64",
  "float",
  "i8",
  "i16",
  "i32",
  "i64",
  "i128",
  "int",
  "isize",
  "long",
  "never",
  "number",
  "object",
  "short",
  "str",
  "string",
  "u8",
  "u16",
  "u32",
  "u64",
  "u128",
  "uint",
  "unknown",
  "usize",
  "void",
  "std",
  "io",
  "Result",
  "Option",
  "Vec",
  "String",
  "List",
  "Map",
  "Set",
  "Future",
  "Stream",
  "Promise",
  "Record",
  "Readonly",
  "Partial",
  "Array",
  "Object",
  "Ok",
  "Err",
  "Some",
  "None",
]);

const LITERAL_CONSTANTS = new Set([
  "true",
  "false",
  "null",
  "undefined",
  "True",
  "False",
  "None",
  "NaN",
  "Infinity",
]);

function usesHashComments(lang: CanonicalLanguage): boolean {
  return (
    lang === "python" ||
    lang === "bash" ||
    lang === "yaml" ||
    lang === "dockerfile" ||
    lang === "toml" ||
    lang === "php"
  );
}

function usesSlashComments(lang: CanonicalLanguage): boolean {
  return (
    lang === "dart" ||
    lang === "rust" ||
    lang === "csharp" ||
    lang === "typescript" ||
    lang === "javascript" ||
    lang === "php" ||
    lang === "css" ||
    lang === "json"
  );
}

function tokenizeLine(line: string, lang: CanonicalLanguage): CodeToken[] {
  if (lang === "text" || line.length === 0) {
    return line.length > 0 ? [{ type: "plain", value: line }] : [];
  }

  const tokens: CodeToken[] = [];
  const keywords = KEYWORDS_BY_LANG[lang];
  const push = (type: CodeTokenType, value: string): void => {
    if (!value) return;
    const prev = tokens[tokens.length - 1];
    if (prev && prev.type === type) {
      prev.value += value;
    } else {
      tokens.push({ type, value });
    }
  };

  let i = 0;
  const len = line.length;

  while (i < len) {
    const ch = line[i];
    const next = line[i + 1];

    // Whitespace
    if (ch === " " || ch === "\t") {
      let end = i + 1;
      while (end < len && (line[end] === " " || line[end] === "\t")) end++;
      push("plain", line.slice(i, end));
      i = end;
      continue;
    }

    // Comments: //, /* */, #, --
    if (usesSlashComments(lang) && ch === "/" && next === "/") {
      push("comment", line.slice(i));
      break;
    }
    if (usesSlashComments(lang) && ch === "/" && next === "*") {
      const endIdx = line.indexOf("*/", i + 2);
      const end = endIdx === -1 ? len : endIdx + 2;
      push("comment", line.slice(i, end));
      i = end;
      continue;
    }
    if (usesHashComments(lang) && ch === "#") {
      push("comment", line.slice(i));
      break;
    }
    if (lang === "sql" && ch === "-" && next === "-") {
      push("comment", line.slice(i));
      break;
    }

    // Rust attributes #[...]
    if (lang === "rust" && ch === "#" && (next === "[" || next === "!")) {
      const endIdx = line.indexOf("]", i + 2);
      const end = endIdx === -1 ? len : endIdx + 1;
      push("decorator", line.slice(i, end));
      i = end;
      continue;
    }

    // Decorators / Annotations (@override, @dataclass, @media)
    if (ch === "@" && /[A-Za-z_]/.test(next ?? "")) {
      let end = i + 2;
      while (end < len && /[A-Za-z0-9_.]/.test(line[end])) end++;
      const word = line.slice(i, end);
      push(lang === "css" && keywords.has(word) ? "keyword" : "decorator", word);
      i = end;
      continue;
    }

    // Strings: double, single, backtick
    if (ch === '"' || ch === "'" || ch === "`") {
      const quote = ch;
      let end = i + 1;
      while (end < len) {
        if (line[end] === "\\" && end + 1 < len) {
          end += 2;
          continue;
        }
        if (line[end] === quote) {
          end++;
          break;
        }
        end++;
      }
      const rawStr = line.slice(i, end);
      // In JSON, quoted keys before ':' highlight as property
      if (lang === "json") {
        let probe = end;
        while (probe < len && line[probe] === " ") probe++;
        push(line[probe] === ":" ? "property" : "string", rawStr);
      } else {
        push("string", rawStr);
      }
      i = end;
      continue;
    }

    // HTML / XML tags
    if (lang === "html" && ch === "<") {
      const tagMatch = /^<\/?[A-Za-z][A-Za-z0-9:-]*/.exec(line.slice(i));
      if (tagMatch) {
        push("keyword", tagMatch[0]);
        i += tagMatch[0].length;
        continue;
      }
    }

    // Shell CLI flags (--user-data-dir, -fsS)
    if (lang === "bash" && ch === "-" && /[A-Za-z-]/.test(next ?? "")) {
      let end = i + 1;
      while (end < len && /[A-Za-z0-9_-]/.test(line[end])) end++;
      push("property", line.slice(i, end));
      i = end;
      continue;
    }

    // Shell / PHP variables ($VAR, $this)
    if ((lang === "bash" || lang === "php") && ch === "$") {
      let end = i + 1;
      if (line[end] === "{") {
        const closeBrace = line.indexOf("}", end + 1);
        end = closeBrace === -1 ? len : closeBrace + 1;
      } else {
        while (end < len && /[A-Za-z0-9_]/.test(line[end])) end++;
      }
      push("property", line.slice(i, end));
      i = end;
      continue;
    }

    // Numbers (integers, floats, hex, C#/Rust numeric suffixes like 0.12f, 10_000u32)
    if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(next ?? ""))) {
      const numMatch =
        /^(?:0[xXbBoO][0-9a-fA-F_]+|[0-9][0-9_]*(?:\.[0-9_]+)?(?:[eE][+-]?[0-9_]+)?(?:[fFdDmMlL]|[iu](?:8|16|32|64|128|size)|f32|f64|px|rem|em|ms|s|%)?)/.exec(
          line.slice(i)
        );
      if (numMatch) {
        push("number", numMatch[0]);
        i += numMatch[0].length;
        continue;
      }
    }

    // Identifiers, keywords, types, functions, properties, Rust macros (format!)
    if (/[A-Za-z_]/.test(ch)) {
      let end = i + 1;
      while (end < len && /[A-Za-z0-9_-]/.test(line[end])) {
        if (line[end] === "-" && lang !== "yaml" && lang !== "css" && lang !== "toml") break;
        end++;
      }
      // Include Rust macro '!' suffix
      if (lang === "rust" && line[end] === "!") {
        end++;
      }
      const word = line.slice(i, end);

      let probe = end;
      while (probe < len && line[probe] === " ") probe++;
      const nextNonSpace = line[probe];
      const prevChar = i > 0 ? line[i - 1] : "";

      if (lang === "yaml" && nextNonSpace === ":" && !line.slice(0, i).includes(":")) {
        push("property", word);
      } else if (lang === "css" && nextNonSpace === ":") {
        push("property", word);
      } else if (lang === "sql" && keywords.has(word.toUpperCase())) {
        push("keyword", word);
      } else if (keywords.has(word)) {
        push("keyword", word);
      } else if (LITERAL_CONSTANTS.has(word)) {
        push("number", word);
      } else if (word.endsWith("!") && lang === "rust") {
        push("function", word);
      } else if (nextNonSpace === "(") {
        push(/^[A-Z]/.test(word) ? "type" : "function", word);
      } else if (PRIMITIVE_TYPES.has(word) || /^[A-Z][A-Za-z0-9_]*$/.test(word)) {
        push("type", word);
      } else if (
        prevChar === "." ||
        (nextNonSpace === ":" &&
          (lang === "dart" || lang === "typescript" || lang === "javascript"))
      ) {
        push("property", word);
      } else {
        push("plain", word);
      }

      i = end;
      continue;
    }

    // Multi-char operators
    const twoChar = line.slice(i, i + 2);
    if (
      twoChar === "=>" ||
      twoChar === "->" ||
      twoChar === "::" ||
      twoChar === "==" ||
      twoChar === "!=" ||
      twoChar === "<=" ||
      twoChar === ">=" ||
      twoChar === "&&" ||
      twoChar === "||" ||
      twoChar === "??" ||
      twoChar === "?." ||
      twoChar === "+=" ||
      twoChar === "-=" ||
      twoChar === "*=" ||
      twoChar === "/="
    ) {
      push("operator", twoChar);
      i += 2;
      continue;
    }

    // Single-char operators & punctuation
    if ("=+-*/%<>!&|^~?:".includes(ch)) {
      push("operator", ch);
      i++;
      continue;
    }

    if ("{}[](),;.".includes(ch)) {
      push("punctuation", ch);
      i++;
      continue;
    }

    push("plain", ch);
    i++;
  }

  return tokens;
}

/**
 * Tokenizes a formatted code block line-by-line into syntax-typed token arrays
 * suitable for zero-runtime-overhead SSR/client React rendering.
 */
export function highlightCodeLines(code: string, rawLang?: string): CodeToken[][] {
  const meta = resolveLanguageMetadata(rawLang);
  const formatted = formatCodeBlock(code, meta.id);
  if (!formatted) return [];
  return formatted.split("\n").map((line) => tokenizeLine(line, meta.id));
}
