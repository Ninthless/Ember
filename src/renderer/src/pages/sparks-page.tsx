import { useMemo, useState } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { flameLabel, formatChatTime, selectId, sendDecision, type SparkRow } from "@shared/spark"
import { cn } from "@/lib/utils"
import { TikIcon } from "../icons"
import { SparkList } from "./spark-list"

type Lane = "all" | "due" | "lit" | "held"

type Props = {
  rows: SparkRow[]
  excluded: string[]
  picked: string[]
  busy: boolean
  onExclude: (uid: string, checked: boolean) => void
  onTest: (uid: string, checked: boolean) => void
  onRefresh: () => void
  onTestSend: () => void
  onRenew: () => void
}

const LANE_STYLES: Record<Lane, string> = {
  all: "text-foreground bg-secondary",
  due: "text-primary bg-primary/15",
  lit: "text-foreground bg-secondary",
  held: "text-muted-foreground bg-secondary"
}

function statusTone(kind: string): string {
  if (kind === "due") {
    return "border-primary/35 bg-primary/12 text-primary"
  }
  if (kind === "sent") {
    return "border-border bg-secondary text-foreground"
  }
  return "border-border bg-secondary/60 text-muted-foreground"
}

function actionLabel(kind: string): string {
  if (kind === "due") {
    return "待发"
  }
  if (kind === "sent") {
    return "已发"
  }
  if (kind === "short") {
    return "无短号"
  }
  if (kind === "ticket") {
    return "无票据"
  }
  return "不能发"
}

function SparkRowItem({ row, excluded, picked, busy, onExclude, onTest, now }: {
  row: SparkRow
  excluded: string[]
  picked: string[]
  busy: boolean
  onExclude: Props["onExclude"]
  onTest: Props["onTest"]
  now: Date
}) {
  const id = selectId(row)
  const [kind, label] = sendDecision(row)
  const held = excluded.includes(id)
  const tested = picked.includes(id)
  const titled = row.name && !/^\d+$/.test(row.name)
  const title = titled ? row.name : "未命名"
  const handle = row.uniqueId || (!titled ? row.peerUid : "")
  return (
    <li className={cn("rise-in group mx-auto flex max-w-5xl flex-wrap items-center gap-3.5 rounded-xl border border-border/75 bg-card/75 px-3.5 py-3.5 transition-all hover:border-foreground/20 hover:bg-card sm:flex-nowrap sm:gap-4 sm:px-4", held && "opacity-55")}>
      <Avatar className="size-12 shrink-0 ring-2 ring-border after:border-0">
        {row.avatarUrl ? <AvatarImage src={row.avatarUrl} alt="" /> : null}
        <AvatarFallback className="bg-secondary text-base font-extrabold text-foreground">{title.slice(0, 1)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="max-w-full truncate text-[15px] font-extrabold">{title}</span>
          <span className="rounded-md bg-secondary/80 px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">{row.isGroup ? "群聊" : "单聊"}</span>
          <span className={cn("text-[11px] font-bold", row.flame.kind === "lit" ? "text-foreground" : "text-muted-foreground")}>{flameLabel(row.flame)}</span>
          <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums", row.flame.kind === "lit" ? "bg-primary/12 text-primary" : "bg-secondary text-muted-foreground")}>{row.flame.days ?? "—"} 天</span>
        </div>
        <div className="mt-1 truncate text-sm text-muted-foreground">
          {handle ? <span className="text-muted-foreground/75">@{handle} · </span> : null}
          {row.lastText || "还没有消息"}
          {row.lastAt ? <span className="text-muted-foreground/60"> · {formatChatTime(row.lastAt, now)}</span> : null}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
          <span className={cn("rounded-md border px-2 py-0.5", statusTone(kind))}>{held ? "已排除" : label}</span>
          <span className={cn("rounded-md border px-2 py-0.5", row.iSentToday ? "border-border bg-secondary text-foreground" : "border-border/70 bg-secondary/40 text-muted-foreground")}>{row.iSentToday ? "你已发" : "你未发"}</span>
          <span className={cn("rounded-md border px-2 py-0.5", row.otherSentToday ? "border-border/70 bg-secondary/50 text-foreground/85" : "border-border/70 bg-secondary/40 text-muted-foreground")}>{row.otherSentToday ? (row.isGroup ? "其他人已发" : "对方已发") : "对方未发"}</span>
        </div>
      </div>
      <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
        <Button
          variant="outline"
          disabled={busy || !id || (!row.sendTarget && !tested)}
          onClick={() => onTest(id, !tested)}
          aria-pressed={tested}
          title="勾上后，测试发送会发这个会话。今天发过也会再发"
          className={cn("h-9 flex-1 rounded-lg px-3 font-bold sm:flex-none", tested && "border-primary/50 bg-primary/12 text-primary hover:bg-primary/18")}
        >
          <TikIcon name={tested ? "check" : "send"} className="size-4" />
          {tested ? "已测试" : "测试"}
        </Button>
        <Button
          variant="outline"
          disabled={busy || !id || (!row.sendTarget && !held)}
          onClick={() => onExclude(id, !held)}
          aria-pressed={held}
          title={held ? "已排除。点一下可恢复，一键续火和定时可以再发" : `${label}。点一下会排除，一键续火、定时和测试都不发`}
          className={cn("h-9 flex-1 rounded-lg px-3 font-bold sm:flex-none", held && "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80")}
        >
          <TikIcon name={held ? "refresh" : "ban"} className="size-4" />
          {held ? "恢复" : "排除"}
        </Button>
      </div>
    </li>
  )
}

export function SparksPage({ rows, excluded, picked, busy, onExclude, onTest, onRefresh, onTestSend, onRenew }: Props) {
  const [lane, setLane] = useState<Lane>("all")
  const [query, setQuery] = useState("")
  const now = new Date()
  const due = rows.filter((row) => sendDecision(row)[0] === "due" && !excluded.includes(selectId(row))).length
  const lit = rows.filter((row) => row.flame.kind === "lit").length
  const lanes: Array<{ id: Lane; label: string; count: number }> = [
    { id: "all", label: "全部会话", count: rows.length },
    { id: "due", label: "今天待发", count: due },
    { id: "lit", label: "已点亮", count: lit },
    { id: "held", label: "已排除", count: excluded.length }
  ]
  const visible = useMemo(() => {
    const text = query.trim().toLowerCase()
    return rows.filter((row) => {
      const id = selectId(row)
      const held = excluded.includes(id)
      const kind = sendDecision(row)[0]
      const inLane =
        lane === "all" ||
        (lane === "due" && kind === "due" && !held) ||
        (lane === "lit" && row.flame.kind === "lit") ||
        (lane === "held" && held)
      if (!inLane) {
        return false
      }
      if (!text) {
        return true
      }
      return [row.name, row.uniqueId, row.peerUid, row.lastText].some((part) => part.toLowerCase().includes(text))
    })
  }, [rows, excluded, lane, query])
  const pickedCount = rows.filter((row) => picked.includes(selectId(row)) && !excluded.includes(selectId(row))).length
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 px-4 pt-5 sm:px-6">
        <div className="mx-auto max-w-5xl space-y-4">
          <div className="surface-card flex flex-col gap-3 rounded-xl p-3 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <TikIcon name="search" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜索名称、账号或消息"
                aria-label="搜索会话"
                className="h-11 rounded-xl border-transparent bg-secondary/70 pr-10 pl-10 text-[15px] placeholder:text-muted-foreground/70 focus-visible:bg-secondary"
              />
              {query ? (
                <button type="button" onClick={() => setQuery("")} aria-label="清空搜索" className="absolute top-1/2 right-3 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-background/60 hover:text-foreground">
                  <TikIcon name="close" className="size-3.5" />
                </button>
              ) : null}
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button variant="outline" disabled={busy} onClick={onRefresh} title="重新读取会话列表，不发消息" className="h-11 flex-1 rounded-lg px-4 font-bold sm:flex-none">
                <TikIcon name="refresh" className={cn("size-4", busy && "animate-spin")} />
                刷新
              </Button>
              <Button variant="outline" disabled={busy} onClick={onTestSend} title="只发测试列勾上的会话。排除了的不发。今天发过也会再发" className="h-11 flex-1 rounded-lg px-4 font-bold sm:flex-none">
                测试{pickedCount ? ` ${pickedCount}` : ""}
              </Button>
              <Button disabled={busy} onClick={onRenew} title="按顺序续今天待发的单聊和群聊。排除了的不发" className="tiktok-cta h-11 flex-1 rounded-lg px-4 font-bold sm:flex-none">
                <TikIcon name="send" filled className="size-4" />
                一键续火{due ? ` ${due}` : ""}
              </Button>
            </div>
          </div>
          <div role="tablist" aria-label="会话筛选" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {lanes.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={lane === item.id}
                onClick={() => setLane(item.id)}
                className={cn("group flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left transition-colors", lane === item.id ? "border-primary/35 bg-primary/10 shadow-[inset_0_0_0_1px_rgba(254,44,85,0.08)]" : "border-border/70 bg-card/45 hover:border-foreground/20 hover:bg-card/80")}
              >
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-bold text-muted-foreground">{item.label}</span>
                  <span className={cn("mt-0.5 block text-2xl leading-none font-black tabular-nums", lane === item.id ? "text-foreground" : "text-foreground/85")}>{item.count}</span>
                </span>
                <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", LANE_STYLES[item.id])}>
                  <TikIcon name={item.id === "due" ? "send" : item.id === "lit" ? "check" : item.id === "held" ? "ban" : "home"} className="size-4" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
      {visible.length === 0 ? (
        <div className="min-h-0 flex-1 overflow-auto px-4 py-6 sm:px-6">
          <div className="mx-auto flex max-w-5xl flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border/80 bg-card/30 px-6 py-14 text-center">
            <span className="flex size-14 items-center justify-center rounded-xl bg-secondary text-muted-foreground">
              <TikIcon name={query ? "search" : "home"} className="size-7" />
            </span>
            <div className="text-base font-extrabold">{busy && rows.length === 0 ? "正在读取会话" : query ? "没有匹配的会话" : "这里还没有会话"}</div>
            <div className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              {busy && rows.length === 0 ? "等聊天页把列表带回来。" : "会话会自动读取。还没登录就先到登录页，登完不用再点。"}
            </div>
            {query ? <Button variant="outline" size="sm" onClick={() => setQuery("")}>清空搜索</Button> : null}
          </div>
        </div>
      ) : (
        <SparkList className="px-4 pb-5 pt-4 sm:px-6">
          {visible.map((row) => (
            <SparkRowItem key={row.conversationId} row={row} excluded={excluded} picked={picked} busy={busy} onExclude={onExclude} onTest={onTest} now={now} />
          ))}
        </SparkList>
      )}
    </div>
  )
}
