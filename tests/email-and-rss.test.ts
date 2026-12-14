import assert from "node:assert/strict";
import test from "node:test";
import {
  buildDirectInquiryReplyMessage,
  buildInquiryAutoReplyMessage,
  buildNewNoteBroadcastMessage,
  buildNoteSubscriptionConfirmMessage,
  buildTestOpsEmailMessage,
  escapeHtml,
  getEmailAutoReplyStatus,
} from "../lib/notifications/email.ts";

test("getEmailAutoReplyStatus reports standby, resend, or webhook cleanly", () => {
  assert.deepEqual(getEmailAutoReplyStatus({}), {
    configured: false,
    status: "standby",
    provider: "Standby (Optional)",
  });
  assert.deepEqual(getEmailAutoReplyStatus({ RESEND_API_KEY: "re_test_123" }), {
    configured: true,
    status: "operational",
    provider: "Resend API",
  });
  assert.deepEqual(
    getEmailAutoReplyStatus({ EMAIL_WEBHOOK_URL: "https://mailer.bobogeng.com/send" }),
    {
      configured: true,
      status: "operational",
      provider: "Email Webhook",
    }
  );
});

test("buildInquiryAutoReplyMessage builds safe bilingual EN & ID messages with HTML escaping", () => {
  const en = buildInquiryAutoReplyMessage({
    ticketId: "INQ-0042",
    name: 'Alice <script>alert("xss")</script>',
    email: "alice@example.com",
    projectType: "Odoo 19 ERP",
    locale: "en",
  });

  assert.match(en.subject, /\[INQ-0042\] Project Brief Received/);
  assert.match(en.text, /INQ-0042/);
  assert.match(en.text, /Odoo 19 ERP/);
  assert.ok(!en.html.includes("<script>"), "HTML email must escape script tags");
  assert.ok(en.html.includes("&lt;script&gt;"), "HTML email must contain escaped entities");

  const id = buildInquiryAutoReplyMessage({
    ticketId: "INQ-0043",
    name: "Budi Santoso",
    email: "budi@example.id",
    projectType: "Flutter Mobile App",
    locale: "id",
  });
  assert.match(id.subject, /\[INQ-0043\] Brief Proyek Diterima/);
  assert.match(id.text, /Terima kasih telah mengirimkan brief proyek Anda/);
  assert.match(id.html, /lang="id"/);
  assert.match(id.html, /href="https:\/\/bobogeng\.com"[^>]*color:#ff6600/);
  assert.ok(
    !id.html.includes("<strong>bobogeng.com</strong>"),
    "Avoid bare auto-linked domains in Gmail"
  );
  assert.match(en.html, /href="https:\/\/bobogeng\.com"[^>]*color:#ff6600/);
  assert.equal(escapeHtml(`A & "B" <C>`), "A &amp; &quot;B&quot; &lt;C&gt;");
});

test("direct inquiry reply, subscription confirm, broadcast, and ops test emails escape HTML & preserve amber links", () => {
  const direct = buildDirectInquiryReplyMessage({
    ticketId: "INQ-0099",
    recipientName: "Alex",
    recipientEmail: "alex@example.com",
    subject: "Re: [INQ-0099] Odoo ERP",
    bodyText: "Hello <Alex>,\n\nLet's meet tomorrow.",
    locale: "en",
  });
  assert.equal(direct.subject, "Re: [INQ-0099] Odoo ERP");
  assert.ok(direct.html.includes("&lt;Alex&gt;"));
  assert.match(direct.html, /href="https:\/\/bobogeng\.com"[^>]*color:#ff6600/);

  const confirm = buildNoteSubscriptionConfirmMessage({
    email: "sub@example.com",
    confirmUrl: "https://bobogeng.com/api/notes/subscribe/confirm?token=abc",
    locale: "id",
  });
  assert.match(confirm.subject, /Konfirmasi Langganan/);
  assert.match(confirm.html, /lang="id"/);
  assert.match(confirm.html, /subscribe\/confirm\?token=abc/);

  const broadcast = buildNewNoteBroadcastMessage({
    email: "sub@example.com",
    noteTitle: "Odoo 19 Zero-Downtime <Rollout>",
    noteExcerpt: "Real production checklist.",
    noteUrl: "https://bobogeng.com/notes/odoo-19-rollout",
    unsubscribeUrl: "https://bobogeng.com/api/notes/unsubscribe?token=xyz",
    readingMinutes: 8,
    category: "ERP",
    locale: "en",
  });
  assert.ok(broadcast.html.includes("&lt;Rollout&gt;"));
  assert.match(broadcast.html, /api\/notes\/unsubscribe\?token=xyz/);

  const ops = buildTestOpsEmailMessage();
  assert.match(ops.subject, /Resend Email Delivery Check OK/);
  assert.match(ops.html, /OPERATIONAL/);
});
