import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { ISSUES_URL, RELEASES_URL, SOURCE_URL, idleUpdate, type UpdateSnapshot } from "@shared/update"
import { cn } from "@/lib/utils"
import { TikIcon, TikMark } from "../icons"

const notices = [
  {
    title: "免责声明",
    icon: "info" as const,
    body: "Ember 只在你自己已经登录的会话里，帮你发出你这一侧的消息。它不绕过平台限制，也不替别人发送。账号、发送内容和因此产生的后果由你自己负责。登录态只留在这台电脑的本应用里。"
  },
  {
    title: "无关声明",
    icon: "ban" as const,
    body: "Ember 与抖音、字节跳动没有隶属、认可或赞助关系。界面里的抖音页面属于该平台，本应用不代表该平台。"
  },
  {
    title: "许可与担保",
    icon: "check" as const,
    body: "这个公开界面以 MIT 发布，Copyright (C) 2026 Ninthless。保留版权声明即可使用、修改和再分发。本程序不提供任何担保。聊天与发送协议不在这个公开仓库里。"
  },
  {
    title: "安装包与更新",
    icon: "alert" as const,
    body: "安装包没有代码签名。Windows 安装版和 Linux 安装版可以自动下载并在重启后安装。未签名的 Mac 包不能自动安装，请到发布页下载新版本。定时只在窗口开着时运行。"
  }
]

const links = [
  { label: "发布页", url: RELEASES_URL },
  { label: "源码", url: SOURCE_URL },
  { label: "问题反馈", url: ISSUES_URL }
]

function useUpdateStatus() {
  const [update, setUpdate] = useState<UpdateSnapshot>(() => idleUpdate(""))
  useEffect(() => {
    const updateApi = window.spark?.update
    if (!updateApi) {
      setUpdate({ phase: "unavailable", version: "", current: "", percent: 0, detail: "当前窗口还是旧进程。重新启动开发服务后才能检查更新。" })
      return
    }
    let alive = true
    void updateApi.status().then((snapshot) => {
      if (alive) {
        setUpdate(snapshot)
      }
    }).catch(() => {
      if (alive) {
        setUpdate({ phase: "error", version: "", current: "", percent: 0, detail: "读取更新状态失败" })
      }
    })
    const stop = updateApi.onStatus((snapshot) => setUpdate(snapshot))
    return () => {
      alive = false
      stop()
    }
  }, [])
  return update
}

function UpdateCard({ update, onCheck, onInstall }: { update: UpdateSnapshot; onCheck: () => void; onInstall: () => void }) {
  const busy = update.phase === "checking" || update.phase === "available" || update.phase === "downloading"
  const ready = update.phase === "ready"
  const status = update.detail === "" ? "安装版启动约 8 秒后会自动检查。" : update.detail
  return (
    <section className="surface-card flex flex-wrap items-center gap-4 rounded-xl p-4 sm:p-5">
      <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-xl", ready ? "bg-primary/15 text-primary" : busy ? "bg-secondary text-foreground/80" : "bg-secondary text-muted-foreground")}>
        <TikIcon name={busy ? "loader" : ready ? "check" : "refresh"} filled={ready} className={cn("size-5", busy && "animate-spin")} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="font-extrabold">{update.version === "" ? "检查更新" : `新版本 ${update.version}`}</div>
        <div className="mt-0.5 text-sm text-muted-foreground">{status}</div>
      </div>
      {ready ? (
        <Button onClick={onInstall} className="tiktok-cta h-10 rounded-lg px-4 font-bold">
          <TikIcon name="refresh" className="size-4" />
          重启并安装
        </Button>
      ) : (
        <Button variant="outline" disabled={busy} onClick={onCheck} className="h-10 rounded-lg px-4 font-bold">
          {update.phase === "downloading" ? `${update.percent}%` : "检查更新"}
        </Button>
      )}
    </section>
  )
}

export function AboutPage() {
  const update = useUpdateStatus()
  const version = update.current === "" ? "—" : update.current
  function open(url: string) {
    void window.spark?.openExternal(url)
  }
  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <div className="rise-in mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
        <section className="surface-card relative overflow-hidden rounded-xl p-5 sm:p-6">
                    <div className="relative flex flex-wrap items-center gap-4">
            <span className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-secondary ring-1 ring-border">
              <TikMark className="h-5 w-auto" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-black tracking-tight">Ember</h2>
                <span className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">v{version}</span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">Ninthless · MIT 许可 · 本地运行的续火桌面应用</p>
            </div>
            <Button variant="outline" onClick={() => open(SOURCE_URL)} className="h-10 rounded-lg px-4 font-bold">
              项目主页
              <TikIcon name="chevron" className="size-3.5" />
            </Button>
          </div>
        </section>
        <UpdateCard update={update} onCheck={() => void window.spark?.update.check()} onInstall={() => void window.spark?.update.install()} />
        <div className="grid gap-4 sm:grid-cols-2">
          {notices.map((item) => (
            <section key={item.title} className="surface-card rounded-xl p-5">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
                  <TikIcon name={item.icon} className="size-4" />
                </span>
                <h3 className="font-extrabold">{item.title}</h3>
              </div>
              <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">{item.body}</p>
            </section>
          ))}
        </div>
        <section className="surface-card flex flex-wrap items-center gap-2 rounded-xl p-4">
          {links.map((item) => (
            <Button key={item.label} variant="secondary" onClick={() => open(item.url)} className="h-9 rounded-xl px-4 font-bold">
              {item.label}
              <TikIcon name="chevron" className="size-3" />
            </Button>
          ))}
          <span className="ml-auto px-2 text-xs text-muted-foreground">Copyright (C) 2026 Ninthless</span>
        </section>
      </div>
    </div>
  )
}
