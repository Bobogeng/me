import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildCsvDocument, escapeCsvCell } from "../lib/format/csv-export.ts";

describe("CSV export RFC 4180 & formula-injection guard", () => {
  it("escapes quotes, commas, and newlines according to RFC 4180", () => {
    assert.equal(escapeCsvCell("plain"), "plain");
    assert.equal(escapeCsvCell("hello, world"), '"hello, world"');
    assert.equal(escapeCsvCell('He said "hi"'), '"He said ""hi"""');
    assert.equal(escapeCsvCell("line1\nline2"), '"line1\nline2"');
  });

  it("neutralizes spreadsheet formula injection prefixes", () => {
    assert.equal(escapeCsvCell("=CMD|' /C calc'!A0"), "'=CMD|' /C calc'!A0");
    assert.equal(escapeCsvCell("+1+1"), "'+1+1");
    assert.equal(escapeCsvCell("-2+3"), "'-2+3");
    assert.equal(escapeCsvCell("@SUM(A1:A2)"), "'@SUM(A1:A2)");
  });

  it("serializes multi-row documents with CRLF endings", () => {
    const csv = buildCsvDocument(
      [
        { key: "ticket", header: "Ticket" },
        { key: "sender", header: "Sender" },
      ],
      [
        { ticket: "INQ-0001", sender: "Budi, PT. Maju" },
        { ticket: "INQ-0002", sender: '=HYPERLINK("http://evil")' },
      ]
    );
    assert.equal(
      csv,
      'Ticket,Sender\r\nINQ-0001,"Budi, PT. Maju"\r\nINQ-0002,"\'=HYPERLINK(""http://evil"")"\r\n'
    );
  });
});
