import assert from "node:assert/strict";
import test from "node:test";
import {
  formatCodeBlock,
  highlightCodeLines,
  resolveLanguageMetadata,
} from "../lib/content/code-highlight.ts";

test("resolveLanguageMetadata maps aliases and canonical formatter specs", () => {
  assert.equal(resolveLanguageMetadata("py").id, "python");
  assert.equal(resolveLanguageMetadata("py").formatterName, "PEP 8 · 4SP");
  assert.equal(resolveLanguageMetadata("dart").formatterName, "DARTFMT · 2SP");
  assert.equal(resolveLanguageMetadata("rs").id, "rust");
  assert.equal(resolveLanguageMetadata("csharp").iconName, "C#");
  assert.equal(resolveLanguageMetadata("tsx").id, "typescript");
  assert.equal(resolveLanguageMetadata("unknown-lang").id, "text");
});

test("formatCodeBlock formats JSON, SQL, Python, Dart, Rust, and C# cleanly", () => {
  const prettyJson = formatCodeBlock('{"ok":true,"items":[1,2]}', "json");
  assert.equal(prettyJson, '{\n  "ok": true,\n  "items": [\n    1,\n    2\n  ]\n}');

  const formattedSql = formatCodeBlock("select id, slug from notes where published = true;", "sql");
  assert.match(formattedSql, /^SELECT id, slug FROM notes WHERE published = true;$/);

  const formattedCsharp = formatCodeBlock(
    "public void Foo()\n{\nTime.timeScale = 0.12f;\n}",
    "csharp"
  );
  assert.equal(formattedCsharp, "public void Foo()\n{\n    Time.timeScale = 0.12f;\n}");

  const formattedRust = formatCodeBlock(
    'pub fn run() {\nlet x = Command::new("a")\n.arg("--flag")\n.spawn();\n}',
    "rust"
  );
  assert.match(formattedRust, /    let x = Command::new\("a"\)\n        \.arg\("--flag"\)/);

  const formattedPython = formatCodeBlock(
    "\n    # comment\n    domain = [\n        ('a', '=', False),\n    ]\n\n",
    "python"
  );
  assert.equal(formattedPython, "# comment\ndomain = [\n    ('a', '=', False),\n]");
});

test("highlightCodeLines classifies keywords, types, functions, strings, comments & numbers", () => {
  const pyLines = highlightCodeLines(
    '# ORM isolation\ndomain = [("branch_id", "=", False)]',
    "python"
  );
  assert.equal(pyLines.length, 2);
  assert.equal(pyLines[0][0].type, "comment");
  assert.ok(pyLines[1].some((t) => t.type === "string" && t.value === '"branch_id"'));
  assert.ok(pyLines[1].some((t) => t.type === "number" && t.value === "False"));

  const dartLines = highlightCodeLines(
    "sealed class AttendanceState extends Equatable {\n  @override\n  List<Object?> get props => [];\n}",
    "dart"
  );
  assert.ok(dartLines[0].some((t) => t.type === "keyword" && t.value === "sealed"));
  assert.ok(dartLines[0].some((t) => t.type === "type" && t.value === "AttendanceState"));
  assert.ok(dartLines[1].some((t) => t.type === "decorator" && t.value === "@override"));

  const rustLines = highlightCodeLines(
    'pub fn spawn_isolated_profile(exe: &str) -> std::io::Result<u32> {\n    format!("--dir={}", exe)\n}',
    "rust"
  );
  assert.ok(rustLines[0].some((t) => t.type === "keyword" && t.value === "pub"));
  assert.ok(
    rustLines[0].some((t) => t.type === "function" && t.value === "spawn_isolated_profile")
  );
  assert.ok(rustLines[0].some((t) => t.type === "type" && t.value === "u32"));
  assert.ok(rustLines[1].some((t) => t.type === "function" && t.value === "format!"));

  const csLines = highlightCodeLines(
    "// slow-mo\npublic void SetQuickDrawSlowMo(bool active)\n{\n    Time.timeScale = active ? 0.12f : 1.0f;\n}",
    "csharp"
  );
  assert.equal(csLines[0][0].type, "comment");
  assert.ok(csLines[1].some((t) => t.type === "keyword" && t.value === "public"));
  assert.ok(csLines[1].some((t) => t.type === "type" && t.value === "bool"));
  assert.ok(csLines[3].some((t) => t.type === "number" && t.value === "0.12f"));
  assert.ok(csLines[3].some((t) => t.type === "property" && t.value === "timeScale"));
});
