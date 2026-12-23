import assert from "node:assert/strict"
import test from "node:test"
import { normalizeSettings } from "./settings"

test("saved settings stay off until auto send is explicitly true", () => {
  const settings = normalizeSettings({ autoSend: "yes", runAt: ["10:05", "21:05"], picked: ["1", "1", "abc"] })
  assert.equal(settings.autoSend, false)
  assert.deepEqual(settings.picked, ["1"])
  assert.deepEqual(settings.excluded, [])
  assert.deepEqual(normalizeSettings({ autoSend: true }).runAt, ["10:05", "21:05"])
  assert.deepEqual(normalizeSettings({ excluded: ["2", "2", "x"], limited: true }).excluded, ["2"])
  assert.equal("limited" in normalizeSettings({ limited: true }), false)
})

test("legacy settings keep the spark sticker and custom content survives persistence", () => {
  assert.deepEqual(normalizeSettings({ autoSend: true }).message, { kind: "emoji", emojiName: "续火花", text: "" })
  const message = { kind: "text", emojiName: "比心", text: "今天也要开心 😊\n明天见" }
  const settings = normalizeSettings(JSON.parse(JSON.stringify({ message, excluded: ["99"], runAt: ["08:00", "20:00"] })))
  assert.deepEqual(settings.message, message)
  assert.deepEqual(settings.excluded, ["99"])
  assert.deepEqual(settings.runAt, ["08:00", "20:00"])
  assert.deepEqual(normalizeSettings({ message: { kind: "emoji", emojiName: "比心", text: message.text } }).message, { ...message, kind: "emoji" })
  assert.deepEqual(normalizeSettings({ message: { kind: "invalid", emojiName: 42, text: null } }).message, { kind: "emoji", emojiName: "续火花", text: "" })
})
