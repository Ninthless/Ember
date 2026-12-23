import assert from "node:assert/strict"
import test from "node:test"
import { appendLog, formatLogs, MAX_LOG_ENTRIES, normalizeLogs } from "./log"

test("logs prepend, cap, and persist only valid entries", () => {
  let entries = appendLog([], { level: "info", scope: "测试", title: "第一条", detail: "详情" }, new Date("2026-12-20T00:00:00Z"))
  entries = appendLog(entries, { level: "error", scope: "协议", title: "平台拒绝", data: { status_code: 8610 } }, new Date("2026-12-20T00:00:01Z"))
  assert.equal(entries.length, 2)
  assert.equal(entries[0].title, "平台拒绝")
  assert.equal(entries[1].title, "第一条")
  for (let i = 0; i < MAX_LOG_ENTRIES + 5; i += 1) {
    entries = appendLog(entries, { level: "info", scope: "测试", title: String(i) })
  }
  assert.equal(entries.length, MAX_LOG_ENTRIES)
  const normalized = normalizeLogs([{ id: "x", time: "t", level: "error", scope: "协议", title: "ok", data: { a: 1 } }, { id: 1 }, null])
  assert.equal(normalized.length, 1)
  assert.equal(normalized[0].title, "ok")
  const text = formatLogs(normalized)
  assert.match(text, /\[ERROR\] \[协议\] ok/)
  assert.match(text, /"a": 1/)
})
