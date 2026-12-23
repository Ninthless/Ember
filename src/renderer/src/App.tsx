import type { WebviewTag } from "electron"
import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import type { SparkRow } from "@shared/spark"
import { DEFAULT_SETTINGS, normalizeSettings, type Settings } from "@shared/settings"
import type { MessageSelection } from "@core/message"
import type { CoreLogEvent } from "@core/log"
import { appendLog, normalizeLogs, type AppLogEntry } from "@shared/log"
import { readInteractiveEmojis } from "@protocol/messages"
import { MessagePage, MessageSummary } from "./pages/message-page"
import { ChatFrame } from "./chat-frame"
import { TitleBar } from "./title-bar"
import { CHAT_URL, frontierCursorScript } from "@shared/shell-bridge"
import { AboutPage } from "./pages/about-page"
import { SchedulePage } from "./pages/schedule-page"
import { SparksPage } from "./pages/sparks-page"
import { LogsPage } from "./pages/logs-page"
import { AppNav, PageHeader, Shell, type PageId } from "./shell"
import { confirmRenewal, enrichInbox, readInbox, readProfile, renewDue, sendChecked, type ProfileView, type RenewResult } from "@protocol/renew"

const LOG_STORAGE_KEY = "debug-logs"

type Guest = WebviewTag

export default function App() {
  const guestRef = useRef<Guest | null>(null)
  const settingsRef = useRef<Settings>(DEFAULT_SETTINGS)
  const running = useRef(false)
  const sending = useRef(false)
  const listing = useRef(false)
  const loaded = useRef(false)
  const settleTimer = useRef(0)
  const [page, setPage] = useState<PageId>("sparks")
  const [ready, setReady] = useState(false)
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [rows, setRows] = useState<SparkRow[]>([])
  const [profile, setProfile] = useState<ProfileView | null>(null)
  const [busy, setBusy] = useState(false)
  const [kicked, setKicked] = useState(false)
  const [notice, setNotice] = useState<RenewResult | null>(null)
  const [logs, setLogs] = useState<AppLogEntry[]>(() => {
    try {
      return normalizeLogs(JSON.parse(window.localStorage.getItem(LOG_STORAGE_KEY) || "[]"))
    } catch {
      return []
    }
  })
  const recordLog = useCallback((event: CoreLogEvent) => {
    setLogs((current) => {
      const next = appendLog(current, event)
      try {
        window.localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(next))
      } catch {
      }
      return next
    })
  }, [])
  const clearLogs = useCallback(() => {
    setLogs([])
    try {
      window.localStorage.removeItem(LOG_STORAGE_KEY)
    } catch {
    }
  }, [])
  const readEmojis = useCallback(() => {
    const guest = guestRef.current
    if (!guest || !ready) {
      return Promise.reject(new Error("聊天页还没打开，请稍后重试"))
    }
    return readInteractiveEmojis(guest)
  }, [ready])
  useEffect(() => {
    if (!notice || notice.lines.length === 0) {
      return
    }
    const description = notice.lines.map((line) => `${line.name || line.uid || "会话"} ${line.detail}`).join("；")
    if (notice.stopped === "kick") {
      toast.error("登录被弹掉了", { description })
      return
    }
    if (notice.lines.some((line) => line.status === "failed")) {
      toast.error("有操作失败", { description })
    } else if (notice.lines.some((line) => line.status === "unconfirmed")) {
      toast.warning("有消息尚未确认", { description })
    } else {
      toast("结果", { description })
    }
  }, [notice])

  useEffect(() => {
    void window.spark.getSettings().then((loaded) => {
      const next = normalizeSettings(loaded)
      settingsRef.current = next
      setSettings(next)
    })
  }, [])

  useEffect(() => {
    if (!ready) {
      return
    }
    const tick = () => {
      if (!loaded.current) {
        void ensureLoaded()
      }
    }
    tick()
    const timer = window.setInterval(tick, 3000)
    return () => window.clearInterval(timer)
  }, [ready])

  useEffect(() => {
    if (!ready) {
      return
    }
    let cursor = -1
    let refreshedAt = 0
    const timer = window.setInterval(() => {
      void followLive()
    }, 4000)
    return () => window.clearInterval(timer)

    async function followLive() {
      const guest = guestRef.current
      if (!guest || !loaded.current || running.current || sending.current || listing.current) {
        return
      }
      let seq = cursor
      try {
        seq = Number(await guest.executeJavaScript(frontierCursorScript(), true)) || 0
      } catch {
        seq = cursor
      }
      const moved = cursor >= 0 && seq !== cursor
      cursor = seq
      if (!moved && Date.now() - refreshedAt < 8000) {
        return
      }
      if (running.current || sending.current || listing.current || !loaded.current) {
        return
      }
      running.current = true
      try {
        await refreshQuiet(guest)
        refreshedAt = Date.now()
      } finally {
        running.current = false
      }
    }
  }, [ready])

  useEffect(() => {
    if (!settings.autoSend || !ready) {
      return
    }
    const timer = window.setInterval(() => {
      void runSlot()
    }, 20000)
    return () => window.clearInterval(timer)
  }, [settings.autoSend, ready])

  async function save(next: Settings) {
    const stored = normalizeSettings(await window.spark.saveSettings(next))
    settingsRef.current = stored
    setSettings(stored)
  }

  async function ensureLoaded() {
    if (running.current || loaded.current) {
      return
    }
    running.current = true
    try {
      const guest = requireGuest()
      const nextProfile = await readProfile(guest)
      setProfile(nextProfile)
      if (!nextProfile.signedIn) {
        return
      }
      setBusy(true)
      setKicked(false)
      const parsed = await readInbox(guest, nextProfile)
      setRows(parsed)
      try {
        setRows(await enrichInbox(guest, parsed))
      } catch {
        setRows(parsed)
      }
      loaded.current = true
    } catch (error) {
      loaded.current = false
      recordLog({ level: "error", scope: "会话", title: "读取会话失败", detail: error instanceof Error ? error.message : "读取失败" })
    } finally {
      running.current = false
      setBusy(false)
    }
  }

  async function prepare() {
    const guest = requireGuest()
    const nextProfile = await readProfile(guest)
    setProfile(nextProfile)
    const parsed = await readInbox(guest, nextProfile)
    setRows(parsed)
    let source = parsed
    try {
      source = await enrichInbox(guest, parsed)
      setRows(source)
    } catch {
      source = parsed
    }
    return { guest, profile: nextProfile, rows: source }
  }

  async function reloadRows(guest: Guest, profile: ProfileView, result: RenewResult): Promise<RenewResult> {
    if (result.stopped !== "none") {
      return result
    }
    try {
      const parsed = await readInbox(guest, profile)
      let source = parsed
      try {
        source = await enrichInbox(guest, parsed)
      } catch {
        source = parsed
      }
      setRows(source)
      return confirmRenewal(result, source)
    } catch (error) {
      const detail = error instanceof Error ? error.message : "会话刷新失败"
      const kicked = detail.includes("登录弹掉") || detail.includes("decision=KICK")
      return {
        stopped: kicked ? "kick" : result.stopped,
        lines: [...result.lines, { uid: "", name: "", status: "failed", detail: `刷新失败，${detail}` }]
      }
    }
  }

  async function refreshQuiet(guest: Guest) {
    try {
      const nextProfile = await readProfile(guest)
      setProfile(nextProfile)
      if (!nextProfile.signedIn) {
        loaded.current = false
        return
      }
      const parsed = await readInbox(guest, nextProfile)
      let source = parsed
      try {
        source = await enrichInbox(guest, parsed)
      } catch {
        source = parsed
      }
      setRows(source)
    } catch (error) {
      const detail = error instanceof Error ? error.message : ""
      if (detail.includes("decision=KICK") || detail.includes("登录弹掉") || detail.includes("没有可用登录态")) {
        loaded.current = false
        setKicked(detail.includes("KICK") || detail.includes("弹掉"))
      }
    }
  }

  async function runSend(send: (prepared: Awaited<ReturnType<typeof prepare>>, picked: string[], excluded: string[], message: MessageSelection) => Promise<RenewResult>): Promise<RenewResult> {
    if (sending.current) {
      return { stopped: "none", lines: [] }
    }
    sending.current = true
    setBusy(true)
    try {
      while (running.current) {
        await wait(100)
      }
      running.current = true
      try {
        const prepared = await prepare()
        const current = settingsRef.current
        const submitted = await send(prepared, current.picked, current.excluded, current.message)
        const result = await reloadRows(prepared.guest, prepared.profile, submitted)
        const failed = result.stopped === "kick" || result.lines.some((line) => line.status === "failed")
        const unconfirmed = result.lines.some((line) => line.status === "unconfirmed")
        recordLog({
          level: failed ? "error" : unconfirmed ? "warn" : "success",
          scope: "结果",
          title: "发送流程结束",
          detail: result.lines.map((line) => `${line.name || line.uid || "会话"}：${line.status}，${line.detail}`).join("；") || "没有结果",
          data: result
        })
        setNotice(result)
        setKicked(result.stopped === "kick")
        if (result.stopped === "kick") {
          loaded.current = false
        }
        return result
      } finally {
        running.current = false
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : "读取失败"
      recordLog({ level: "error", scope: "发送", title: "发送流程异常", detail })
      const result: RenewResult = {
        stopped: "login",
        lines: [{ uid: "", name: "", status: "failed", detail }]
      }
      setNotice(result)
      return result
    } finally {
      sending.current = false
      setBusy(false)
    }
  }

  function renew(): Promise<RenewResult> {
    return runSend((prepared, _picked, excluded, message) => renewDue(prepared.guest, prepared.profile, prepared.rows, excluded, message, recordLog))
  }

  function reloadChat() {
    const guest = guestRef.current
    if (!guest || sending.current) {
      return
    }
    loaded.current = false
    try {
      guest.reload()
    } catch {
      void guest.loadURL(CHAT_URL)
    }
  }

  function testSend(): Promise<RenewResult> {
    return runSend((prepared, picked, excluded, message) => sendChecked(prepared.guest, prepared.profile, prepared.rows, picked, excluded, message, recordLog))
  }

  async function refreshList() {
    if (sending.current || listing.current) {
      return
    }
    listing.current = true
    setBusy(true)
    try {
      while (running.current) {
        await wait(100)
      }
      running.current = true
      try {
        const guest = requireGuest()
        const nextProfile = await readProfile(guest)
        setProfile(nextProfile)
        if (!nextProfile.signedIn) {
          loaded.current = false
          recordLog({ level: "warn", scope: "会话", title: "刷新列表失败", detail: nextProfile.detail })
          setNotice({
            stopped: "login",
            lines: [{ uid: "", name: "", status: "failed", detail: nextProfile.detail }]
          })
          return
        }
        setKicked(false)
        const parsed = await readInbox(guest, nextProfile)
        let source = parsed
        try {
          source = await enrichInbox(guest, parsed)
        } catch {
          source = parsed
        }
        setRows(source)
        loaded.current = true
        recordLog({ level: "success", scope: "会话", title: "刷新列表完成", detail: `${source.length} 个会话`, data: { rowCount: source.length } })
      } finally {
        running.current = false
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : "读取失败"
      recordLog({ level: "error", scope: "会话", title: "刷新列表失败", detail })
      const kickedNow = detail.includes("decision=KICK") || detail.includes("登录弹掉")
      if (kickedNow || detail.includes("没有可用登录态")) {
        loaded.current = false
        setKicked(kickedNow)
      }
      setNotice({
        stopped: kickedNow ? "kick" : "login",
        lines: [{ uid: "", name: "", status: "failed", detail }]
      })
    } finally {
      listing.current = false
      setBusy(false)
    }
  }

  async function runSlot() {
    const current = settingsRef.current
    const now = new Date()
    const clock = `${pad(now.getHours())}:${pad(now.getMinutes())}`
    if (!current.autoSend || !current.runAt.includes(clock) || running.current || sending.current) {
      return
    }
    const slot = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}|${clock}`
    if (current.lastSlot === slot) {
      return
    }
    recordLog({ level: "info", scope: "定时", title: "触发定时续火", detail: `${clock} 时段` })
    const result = await renew()
    if (result.stopped === "none") {
      await save({ ...settingsRef.current, lastSlot: slot })
    }
  }

  function scheduleLoad() {
    window.clearTimeout(settleTimer.current)
    settleTimer.current = window.setTimeout(() => void ensureLoaded(), 900)
  }

  function requireGuest(): Guest {
    const guest = guestRef.current
    if (!guest || !ready) {
      throw new Error("聊天页还没打开")
    }
    return guest
  }

  const status = accountStatus(profile, kicked, busy)
  return (
    <div className="app-shell flex h-svh flex-col overflow-hidden text-foreground">
      <TitleBar />
        <Shell
          nav={<AppNav page={page} onPage={setPage} status={status} />}
          header={<PageHeader page={page} status={status} busy={busy} onReload={reloadChat} />}
        >
          {page === "sparks" || page === "schedule" ? (
            <MessageSummary selection={settings.message} onEdit={() => setPage("message")} />
          ) : null}
          {page === "message" ? (
            <MessagePage
              selection={settings.message}
              ready={ready}
              busy={busy}
              readEmojis={readEmojis}
              onSave={async (message) => { await save({ ...settingsRef.current, message }) }}
            />
          ) : null}
          {page === "sparks" ? (
            <SparksPage
              rows={rows}
              excluded={settings.excluded}
              picked={settings.picked}
              busy={busy}
              onExclude={(uid, checked) => {
                const excluded = checked ? [...settings.excluded, uid] : settings.excluded.filter((item) => item !== uid)
                void save({ ...settings, excluded })
              }}
              onTest={(uid, checked) => {
                const picked = checked ? [...settings.picked, uid] : settings.picked.filter((item) => item !== uid)
                void save({ ...settings, picked })
              }}
              onRefresh={() => void refreshList()}
              onTestSend={() => void testSend()}
              onRenew={() => void renew()}
            />
          ) : null}
          {page === "schedule" ? (
            <SchedulePage
              autoSend={settings.autoSend}
              runAt={settings.runAt}
              onAutoSend={(autoSend) => void save({ ...settings, autoSend })}
              onTime={(index, value) => {
                const runAt: [string, string] = [...settings.runAt]
                runAt[index] = value
                void save({ ...settings, runAt })
              }}
            />
          ) : null}
          {page === "logs" ? <LogsPage entries={logs} onClear={clearLogs} /> : null}
          {page === "about" ? <AboutPage /> : null}
          <ChatFrame visible={page === "login"} guestRef={guestRef} onReady={() => setReady(true)} onSettled={scheduleLoad} />
        </Shell>
    </div>
  )
}

function accountStatus(profile: ProfileView | null, kicked: boolean, busy: boolean): { title: string; signedIn: boolean } {
  if (kicked) {
    return { title: "登录被弹掉", signedIn: false }
  }
  if (profile?.signedIn) {
    const nickname = profile.nickname.trim()
    const named = nickname !== "" && nickname.toLowerCase() !== "none"
    return { title: named ? nickname : "已登录", signedIn: true }
  }
  if (busy) {
    return { title: "正在读取", signedIn: false }
  }
  return { title: "未登录", signedIn: false }
}

function pad(value: number): string {
  return String(value).padStart(2, "0")
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}
