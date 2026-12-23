import { useMemo, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import type { AppLogEntry } from "@shared/log"
import { formatLogs } from "@shared/log"
import { cn } from "@/lib/utils"
import { TikIcon } from "../icons"

type Props = {
  entries: AppLogEntry[]
  onClear: () => void
}

type Filter = "all" | "error" | "send"

const LEVEL_STYLE: Record<AppLogEntry["level"], string> = {
  info: "border-border bg-secondary/70 text-muted-foreground",
  success: "border-primary/25 bg-primary/10 text-primary",
  warn: "border-amber-500/25 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  error: "border-destructive/25 bg-destructive/10 text-destructive"
}

function timeLabel(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return date.toLocaleString("zh-CN", { hour12: false, month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
}

function pretty(value: unknown): string {
  if (typeof value === "string") {
    return value
  }
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}

function LogEntry({ entry }: { entry: AppLogEntry }) {
  const style = LEVEL_STYLE[entry.level]
  return (
    <article className={cn("rise-in rounded-xl border bg-card/70 p-3.5 sm:p-4", entry.level === "error" ? "border-destructive/25" : "border-border/80")}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn("rounded-md border px-1.5 py-0.5 text-[10px] font-bold", style)}>{entry.level.toUpperCase()}</span>
        <span className="rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-bold text-foreground/85">{entry.scope}</span>
        <span className="font-extrabold">{entry.title}</span>
        <span className="ml-auto text-[11px] tabular-nums text-muted-foreground">{timeLabel(entry.time)}</span>
      </div>
      {entry.detail ? <p className="mt-2 text-sm leading-relaxed break-words text-muted-foreground">{entry.detail}</p> : null}
      {entry.data !== undefined ? (
        <details className="mt-2.5" open={entry.level === "error"}>
          <summary className="cursor-pointer select-none text-xs font-bold text-muted-foreground hover:text-foreground">查看数据</summary>
          <pre className="mt-2 max-h-80 overflow-auto rounded-lg border border-border/70 bg-background/70 p-3 text-[11px] leading-relaxed break-all whitespace-pre-wrap text-foreground/85">{pretty(entry.data)}</pre>
        </details>
      ) : null}
    </article>
  )
}

export function LogsPage({ entries, onClear }: Props) {
  const [filter, setFilter] = useState<Filter>("all")
  const filtered = useMemo(() => {
    if (filter === "error") {
      return entries.filter((entry) => entry.level === "error" || entry.level === "warn")
    }
    if (filter === "send") {
      return entries.filter((entry) => entry.scope === "发送" || entry.scope === "协议" || entry.scope === "结果" || entry.scope === "定时")
    }
    return entries
  }, [entries, filter])
  const filters: Array<{ id: Filter; label: string; count: number }> = [
    { id: "all", label: "全部", count: entries.length },
    { id: "error", label: "异常", count: entries.filter((entry) => entry.level === "error" || entry.level === "warn").length },
    { id: "send", label: "发送", count: entries.filter((entry) => entry.scope === "发送" || entry.scope === "协议" || entry.scope === "结果" || entry.scope === "定时").length }
  ]
  async function copyAll() {
    if (!filtered.length) {
      return
    }
    try {
      await navigator.clipboard.writeText(formatLogs(filtered))
      toast.success(`已复制 ${filtered.length} 条日志`)
    } catch {
      toast.error("复制失败，请手动选中文本复制")
    }
  }
  function clearAll() {
    if (!entries.length || !window.confirm("清空本机保存的全部调试日志？")) {
      return
    }
    onClear()
    toast.success("日志已清空")
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 px-4 pt-5 sm:px-6">
        <div className="surface-card mx-auto flex max-w-5xl flex-wrap items-center gap-3 rounded-xl p-3">
          <div role="tablist" aria-label="日志筛选" className="flex flex-wrap items-center gap-1">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={filter === item.id}
                onClick={() => setFilter(item.id)}
                className={cn("inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-bold transition-colors", filter === item.id ? "bg-primary/12 text-primary" : "text-muted-foreground hover:bg-secondary hover:text-foreground")}
              >
                {item.label}
                <span className="tabular-nums opacity-70">{item.count}</span>
              </button>
            ))}
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <Button variant="outline" size="sm" className="h-8 rounded-lg px-3 font-bold" disabled={!filtered.length} onClick={() => void copyAll()}>
              <TikIcon name="check" className="size-3.5" />
              复制
            </Button>
            <Button variant="outline" size="sm" className="h-8 rounded-lg px-3 font-bold" disabled={!entries.length} onClick={clearAll}>
              <TikIcon name="ban" className="size-3.5" />
              清空
            </Button>
          </div>
        </div>
        <p className="mx-auto mt-2 max-w-5xl px-1 text-xs leading-relaxed text-muted-foreground">仅在本机保存最近 200 条调试日志，不记录登录凭证和票据。失败的发送会自动展开请求与平台回执数据。</p>
      </div>
      <div className="min-h-0 flex-1 overflow-auto px-4 py-4 sm:px-6">
        <div className="mx-auto max-w-5xl space-y-2.5">
          {filtered.length ? filtered.map((entry) => <LogEntry key={entry.id} entry={entry} />) : (
            <div className="flex flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-border/80 bg-card/30 px-6 py-14 text-center">
              <span className="flex size-12 items-center justify-center rounded-xl bg-secondary text-muted-foreground">
                <TikIcon name="info" className="size-5" />
              </span>
              <div className="font-extrabold">{entries.length ? "当前筛选下没有日志" : "还没有调试日志"}</div>
              <div className="max-w-sm text-sm leading-relaxed text-muted-foreground">发送或刷新后，这里会记录请求内容、平台回执和错误详情，方便复制排查。</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
