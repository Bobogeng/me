import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatRollingMetric, parseRollingMetric } from "../lib/format/rolling-metric.ts";

describe("parseRollingMetric & formatRollingMetric", () => {
  it("parses plain integers and decimals accurately", () => {
    const five = parseRollingMetric("5");
    assert.deepEqual(five, {
      numeric: 5,
      decimals: 0,
      minIntDigits: 1,
      prefix: "",
      suffix: "",
      useGrouping: false,
    });
    assert.equal(formatRollingMetric(five!), "5");

    const gpa = parseRollingMetric("3.95");
    assert.deepEqual(gpa, {
      numeric: 3.95,
      decimals: 2,
      minIntDigits: 1,
      prefix: "",
      suffix: "",
      useGrouping: false,
    });
    assert.equal(formatRollingMetric(gpa!), "3.95");
  });

  it("preserves leading-zero padding for hardware counters", () => {
    const padded = parseRollingMetric("04");
    assert.deepEqual(padded, {
      numeric: 4,
      decimals: 0,
      minIntDigits: 2,
      prefix: "",
      suffix: "",
      useGrouping: false,
    });
    assert.equal(formatRollingMetric(padded!), "04");
    assert.equal(formatRollingMetric(padded!, 0), "00");
  });

  it("extracts prefixes, suffixes, and thousands grouping", () => {
    const plus = parseRollingMetric("26+");
    assert.equal(plus?.numeric, 26);
    assert.equal(plus?.suffix, "+");
    assert.equal(formatRollingMetric(plus!), "26+");

    const pct = parseRollingMetric("12.5%");
    assert.equal(pct?.numeric, 12.5);
    assert.equal(pct?.decimals, 1);
    assert.equal(pct?.suffix, "%");
    assert.equal(formatRollingMetric(pct!), "12.5%");

    const latency = parseRollingMetric("14 ms");
    assert.equal(latency?.numeric, 14);
    assert.equal(latency?.suffix, " ms");
    assert.equal(formatRollingMetric(latency!), "14 ms");

    const grouped = parseRollingMetric("$1,250.50");
    assert.equal(grouped?.numeric, 1250.5);
    assert.equal(grouped?.prefix, "$");
    assert.equal(grouped?.decimals, 2);
    assert.equal(grouped?.useGrouping, true);
    assert.equal(formatRollingMetric(grouped!), "$1,250.50");
  });

  it("returns null for non-numeric labels and compound ranges", () => {
    assert.equal(parseRollingMetric("ON"), null);
    assert.equal(parseRollingMetric("OFF"), null);
    assert.equal(parseRollingMetric("—"), null);
    assert.equal(parseRollingMetric(""), null);
    assert.equal(parseRollingMetric("2021 — 2026"), null);
    assert.equal(parseRollingMetric("3d 4h 12m"), null);
  });
});
