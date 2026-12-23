import type { CoreLogEvent } from "../../ember-core/src/shared/log"

export type LogEvent = CoreLogEvent
export type AppLogEntry = LogEvent & { id: string; time: string }
export const MAX_LOG_ENTRIES = 200
const LOG_LEVELS = new Set(["info", "success", "warn", "error"])

export function appendLog(entries: AppLogEntry[], event: LogEvent, now = new Date()): AppLogEntry[] {
  const entry: AppLogEntry = {
    ...event,
    detail: event.detail ?? "",
    id: `${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    time: now.toISOString()
  }
  return [entry, ...entries].slice(0, MAX_LOG_ENTRIES)
}

export function normalizeLogs(raw: unknown): AppLogEntry[] {
  if (!Array.isArray(raw)) {
    return []
  }
  const entries: AppLogEntry[] = []
  for (const item of raw) {
    if (!item || typeof item !== "object") {
      continue
    }
    const value = item as Record<string, unknown>
    if (typeof value.id !== "string" || typeof value.time !== "string" || typeof value.scope !== "string" || typeof value.title !== "string") {
      continue
    }
    if (!LOG_LEVELS.has(String(value.level))) {
      continue
    }
    entries.push({
      id: value.id,
      time: value.time,
      level: value.level as AppLogEntry["level"],
      scope: value.scope,
      title: value.title,
      detail: typeof value.detail === "string" ? value.detail : "",
      data: value.data
    })
    if (entries.length >= MAX_LOG_ENTRIES) {
      break
    }
  }
  return entries
}

export function formatLogs(entries: AppLogEntry[]): string {
  return entries.map((entry) => {
    const head = `[${new Date(entry.time).toLocaleString("zh-CN", { hour12: false })}] [${entry.level.toUpperCase()}] [${entry.scope}] ${entry.title}`
    const detail = entry.detail ? `\n  ${entry.detail}` : ""
    const data = entry.data === undefined ? "" : `\n  ${safeJson(entry.data)}`
    return `${head}${detail}${data}`
  }).join("\n\n")
}

function safeJson(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}
