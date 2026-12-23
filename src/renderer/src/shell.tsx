import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { TikIcon } from "./icons"

export type PageId = "sparks" | "message" | "schedule" | "login" | "logs" | "about"
type IconName = "home" | "send" | "clock" | "inbox" | "info" | "alert"

type Page = {
  id: PageId
  label: string
  detail: string
  icon: IconName
}

export const pages: Page[] = [
  { id: "sparks", label: "火花", detail: "今天待发的单聊和群聊会按顺序续。排除了的、没短号或没票据的不发。", icon: "home" },
  { id: "message", label: "发送内容", detail: "选择续火要发的互动表情，或填写自定义文字。保存后用于测试、一键续火和定时。", icon: "send" },
  { id: "schedule", label: "定时", detail: "窗口开着才会到点续。默认不自动发。", icon: "clock" },
  { id: "login", label: "登录", detail: "在这里的聊天页登录。登完会自己读取。", icon: "inbox" },
  { id: "logs", label: "日志", detail: "查看发送请求、平台回执和错误，方便排查问题。日志只保存在这台电脑。", icon: "alert" },
  { id: "about", label: "关于", detail: "版本、自动更新、免责声明和开源许可。", icon: "info" }
]

type NavProps = {
  page: PageId
  onPage: (page: PageId) => void
  status: { title: string; signedIn: boolean }
}

export function AppNav({ page, onPage, status }: NavProps) {
  return (
    <nav className="flex w-16 shrink-0 flex-col border-r border-sidebar-border/80 bg-sidebar/95 px-1.5 pt-3 sm:w-[224px] sm:px-3">
      <div className="mb-4 hidden px-3 sm:block">
        <div className="text-[11px] font-bold tracking-[0.16em] text-muted-foreground/80">续火工作台</div>
        <div className="mt-1 text-xs text-muted-foreground">把自己这一侧发出去</div>
      </div>
      <div className="flex flex-1 flex-col gap-1">
        {pages.map((item) => {
          const active = page === item.id
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? "page" : undefined}
              title={item.label}
              onClick={() => onPage(item.id)}
              className={cn(
                "relative flex min-h-11 items-center justify-center gap-3 rounded-lg px-2 py-2.5 text-left text-[15px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70 sm:justify-start sm:px-3",
                active ? "bg-secondary/70 text-primary" : "text-foreground/90 hover:bg-secondary/70 hover:text-foreground"
              )}
            >
              <TikIcon name={item.icon} filled={active} className="size-5" />
              <span className="sr-only flex-1 truncate sm:not-sr-only">{item.label}</span>
            </button>
          )
        })}
      </div>
      <button
        type="button"
        onClick={() => onPage("login")}
        aria-label={`账号状态：${status.title}`}
        className="mb-3 flex items-center justify-center gap-2.5 rounded-xl border border-border/70 bg-card p-2.5 text-left transition-colors hover:bg-secondary sm:justify-start sm:px-3"
      >
        <span className={cn("relative flex size-2.5 shrink-0", status.signedIn ? "text-primary" : "text-muted-foreground")}>
          <span aria-hidden className={cn("size-2.5 rounded-full", status.signedIn ? "bg-primary" : "bg-muted-foreground/50")} />
        </span>
        <span className="hidden min-w-0 flex-1 sm:block">
          <span className="block text-[10px] font-bold tracking-wide text-muted-foreground">账号</span>
          <span className="block truncate text-xs font-bold text-foreground">{status.title}</span>
        </span>
      </button>
    </nav>
  )
}

type HeaderProps = {
  page: PageId
  status: { title: string; signedIn: boolean }
  busy: boolean
  onReload: () => void
}

export function PageHeader({ page, status, busy, onReload }: HeaderProps) {
  const current = pages.find((item) => item.id === page) ?? pages[0]
  return (
    <header className="flex min-h-[76px] shrink-0 items-center gap-4 border-b border-border bg-background/85 px-4 py-3.5 backdrop-blur-sm sm:px-6">
      <div className="hidden size-11 shrink-0 items-center justify-center rounded-lg bg-secondary text-foreground ring-1 ring-border sm:flex">
        <TikIcon name={current.icon} filled className="size-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[22px] leading-tight font-bold tracking-tight sm:text-2xl">{current.label}</div>
        <div className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">{current.detail}</div>
      </div>
      <span className={cn("inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-bold", status.signedIn ? "border-border bg-secondary/70 text-foreground" : "border-border bg-secondary/60 text-muted-foreground")}>
        <span aria-hidden className={cn("size-1.5 rounded-full", status.signedIn ? "bg-primary" : "bg-muted-foreground/60")} />
        <span className="max-w-32 truncate">{status.title}</span>
      </span>
      {page === "login" ? (
        <Button variant="outline" disabled={busy} onClick={onReload} title="重载聊天页并重新读取登录态，不发送" className="h-9 shrink-0 rounded-lg px-3 font-bold">
          <TikIcon name="refresh" className={cn("size-4", busy && "animate-spin")} />
          <span className="hidden sm:inline">刷新页面</span>
        </Button>
      ) : null}
    </header>
  )
}

export function Shell({ nav, header, children }: { nav: ReactNode; header: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      {nav}
      <main className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-transparent">
        {header}
        {children}
      </main>
    </div>
  )
}
