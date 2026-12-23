import { useEffect, useId, useState, type FormEvent } from "react"
import type { MessageSelection } from "@core/message"
import type { InteractiveEmoji } from "@protocol/messages"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { TikIcon } from "../icons"
import { EmojiPicker } from "./emoji-picker"
import { useMessageOptions } from "./use-message-options"

export function MessageSummary({ selection, onEdit }: { selection: MessageSelection; onEdit: () => void }) {
  const isText = selection.kind === "text"
  const preview = isText ? selection.text : selection.emojiName
  return (
    <div className="shrink-0 border-b border-border/60 bg-card/25 px-4 py-2.5 backdrop-blur-sm sm:px-6">
      <div className="mx-auto flex max-w-5xl items-center gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/25">
          <TikIcon name="send" filled className="size-3.5" />
        </span>
        <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground sm:text-sm" title={preview}>
          <span className="font-bold text-foreground/80">{isText ? "文字发送" : "表情发送"}</span>
          <span className="mx-2 text-border">/</span>
          <span className="font-semibold text-foreground/90">{preview}</span>
        </span>
        <Button variant="outline" size="sm" onClick={onEdit} className="h-8 shrink-0 rounded-lg px-3 font-bold">
          修改内容
        </Button>
      </div>
    </div>
  )
}

type Props = {
  selection: MessageSelection
  ready: boolean
  busy: boolean
  readEmojis: () => Promise<InteractiveEmoji[]>
  onSave: (selection: MessageSelection) => Promise<void>
}

type SaveStatus = { saving: boolean; error: string; saved: boolean }

function useMessageDraft(selection: MessageSelection, onSave: Props["onSave"], items: InteractiveEmoji[]) {
  const [draft, setDraft] = useState(selection)
  const [status, setStatus] = useState<SaveStatus>({ saving: false, error: "", saved: false })
  useEffect(() => {
    setDraft(selection)
    setStatus({ saving: false, error: "", saved: false })
  }, [selection])
  function change(next: MessageSelection) {
    setDraft(next)
    setStatus({ saving: false, error: "", saved: false })
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (draft.kind === "text" && !draft.text.trim()) {
      setStatus({ saving: false, error: "请填写要发送的文字", saved: false })
      event.currentTarget.querySelector<HTMLTextAreaElement>("textarea")?.focus()
      return
    }
    if (draft.kind === "emoji" && !items.some((item) => item.name === draft.emojiName)) {
      setStatus({ saving: false, error: "请选择当前列表里的表情", saved: false })
      event.currentTarget.querySelector<HTMLInputElement>('input[name="emojiName"]')?.focus()
      return
    }
    setStatus({ saving: true, error: "", saved: false })
    try {
      await onSave(draft)
      setStatus({ saving: false, error: "", saved: true })
    } catch (reason) {
      setStatus({ saving: false, error: reason instanceof Error ? reason.message : "保存失败，请重试", saved: false })
    }
  }
  return { draft, change, submit, ...status }
}

function MessageKind({ draft, onChange }: { draft: MessageSelection; onChange: (value: MessageSelection) => void }) {
  const kinds = [
    { kind: "emoji", label: "互动表情", desc: "从当前聊天页列表挑选", icon: "send" },
    { kind: "text", label: "自定义文字", desc: "写一段专属的话", icon: "info" }
  ] as const
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 text-sm font-extrabold">消息类型</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {kinds.map((item) => {
          const active = draft.kind === item.kind
          return (
            <label
              key={item.kind}
              className={cn(
                "flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition-all hover:bg-secondary/40 focus-within:ring-2 focus-within:ring-ring/70",
                active ? "border-primary/50 bg-primary/10" : "border-border/70 bg-card/45"
              )}
            >
              <input type="radio" name="messageKind" value={item.kind} checked={active} onChange={() => onChange({ ...draft, kind: item.kind })} className="peer sr-only" />
              <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors", active ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground")}>
                <TikIcon name={item.icon} filled={active} className="size-[18px]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-extrabold">{item.label}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{item.desc}</span>
              </span>
              <span aria-hidden className={cn("flex size-5 items-center justify-center rounded-full border", active ? "border-primary bg-primary text-primary-foreground" : "border-border")}>
                {active ? <TikIcon name="check" className="size-3" /> : null}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

function TextEditor({ value, onChange, invalid }: { value: string; onChange: (value: string) => void; invalid: boolean }) {
  const id = useId()
  const hasText = value.trim().length > 0
  return (
    <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
      <div className="space-y-2.5">
        <label htmlFor={id} className="block text-sm font-extrabold">消息文字（必填）</label>
        <textarea
          id={id}
          name="messageText"
          required
          rows={6}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={invalid || undefined}
          className="w-full min-w-0 resize-y rounded-xl border border-border/70 bg-secondary/45 p-4 text-[15px] leading-relaxed outline-none transition-colors focus-visible:border-primary/50 focus-visible:bg-secondary/60 focus-visible:ring-2 focus-visible:ring-ring/40"
          placeholder="写下你想发给对方的话，支持换行和 Emoji"
        />
        <p className="text-xs text-muted-foreground">保存后，测试发送、一键续火和定时都会发送这段文字。</p>
      </div>
      <div className="flex min-h-36 flex-col rounded-xl border border-dashed border-border/80 bg-card/35 p-4">
        <span className="text-[11px] font-bold text-muted-foreground">发送效果</span>
        <div className="mt-3 flex flex-1 items-start">
          {hasText ? (
            <p className="max-w-full rounded-xl rounded-tl-md bg-primary px-3.5 py-2.5 text-sm leading-relaxed break-words whitespace-pre-wrap text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.28)]">{value}</p>
          ) : (
            <span className="rounded-xl rounded-tl-md border border-border/70 bg-secondary/40 px-3.5 py-2.5 text-xs text-muted-foreground">在这里预览你写下的消息</span>
          )}
        </div>
      </div>
    </div>
  )
}

function CatalogSkeleton() {
  return (
    <div aria-hidden="true" className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2.5 sm:gap-3">
      {Array.from({ length: 10 }, (_, index) => (
        <div key={index} className="h-[126px] animate-pulse rounded-xl border border-border/60 bg-secondary/35" />
      ))}
    </div>
  )
}

function EmojiCatalog({ catalog, ready, selected, onSelect }: { catalog: ReturnType<typeof useMessageOptions>; ready: boolean; selected: string; onSelect: (name: string) => void }) {
  const { items, error, loading, refresh } = catalog
  return (
    <div className="space-y-3" aria-busy={loading}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm">
          <span className="font-extrabold">可用表情</span>
          {items.length ? <span className="ml-2 text-xs text-muted-foreground">{items.length} 个</span> : null}
        </div>
        <Button type="button" variant="outline" size="sm" disabled={!ready || loading} onClick={refresh} className="h-8 rounded-lg px-3 font-bold">
          <TikIcon name="refresh" className={cn("size-3.5", loading && "animate-spin")} />
          {loading ? "正在读取…" : "刷新列表"}
        </Button>
      </div>
      {!ready ? <p role="status" className="rounded-xl border border-border/60 bg-card/40 px-4 py-3 text-sm text-muted-foreground">聊天页正在加载，请稍候。</p> : null}
      {error ? (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <TikIcon name="alert" className="mt-0.5 size-4 shrink-0" />
          {error}
        </div>
      ) : null}
      {loading && !items.length ? <CatalogSkeleton /> : null}
      {ready && !loading && !error && !items.length ? (
        <p role="status" className="rounded-xl border border-dashed border-border/80 bg-card/30 px-4 py-8 text-center text-sm text-muted-foreground">当前没有可用的互动表情，请稍后刷新。</p>
      ) : null}
      {items.length > 0 ? <EmojiPicker items={items} selected={selected} onSelect={onSelect} /> : null}
    </div>
  )
}

export function MessagePage({ selection, ready, busy, readEmojis, onSave }: Props) {
  const catalog = useMessageOptions(readEmojis, ready)
  const editor = useMessageDraft(selection, onSave, catalog.items)
  const { draft, change } = editor
  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <form onSubmit={(event) => void editor.submit(event)} className="rise-in mx-auto w-full max-w-5xl space-y-5 p-4 sm:p-6">
        <div className="surface-card space-y-6 rounded-xl p-4 sm:p-5">
          <fieldset disabled={busy || editor.saving} className="min-w-0 space-y-6">
            <legend className="sr-only">续火发送内容</legend>
            <MessageKind draft={draft} onChange={change} />
            {draft.kind === "emoji" ? (
              <EmojiCatalog catalog={catalog} ready={ready} selected={draft.emojiName} onSelect={(emojiName) => change({ ...draft, emojiName })} />
            ) : <TextEditor value={draft.text} onChange={(text) => change({ ...draft, text })} invalid={!!editor.error && !draft.text.trim()} />}
            <div className="flex flex-wrap items-center gap-3 border-t border-border/70 pt-4">
              <Button type="submit" disabled={busy} className="tiktok-cta h-10 rounded-lg px-5 font-bold">
                <TikIcon name={editor.saving ? "loader" : "check"} className={cn("size-4", editor.saving && "animate-spin")} />
                {editor.saving ? "正在保存…" : "保存内容"}
              </Button>
              <span role="status" className={cn("flex items-center gap-1.5 text-sm font-semibold", editor.saved ? "text-primary" : "text-muted-foreground")}>
                {editor.saved ? <TikIcon name="check" className="size-4" /> : null}
                {editor.saved ? "已保存，下一次发送生效" : !editor.error ? "保存后用于所有续火发送" : ""}
              </span>
              {editor.error ? (
                <span role="alert" className="flex items-center gap-1.5 text-sm font-semibold text-destructive">
                  <TikIcon name="alert" className="size-4" />
                  {editor.error}
                </span>
              ) : null}
            </div>
          </fieldset>
        </div>
      </form>
    </div>
  )
}
