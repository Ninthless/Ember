import { useState } from "react"
import type { InteractiveEmoji } from "@protocol/messages"
import { cn } from "@/lib/utils"
import { TikIcon } from "../icons"

export function EmojiThumbnail({ item, compact = false }: { item: InteractiveEmoji; compact?: boolean }) {
  const [failed, setFailed] = useState(false)
  const showImage = item.previewUrl && !failed
  return (
    <span className={cn("flex shrink-0 items-center justify-center rounded-xl bg-secondary/55", compact ? "size-10" : "size-[68px]")}>
      {showImage ? (
        <img
          src={item.previewUrl}
          alt=""
          width={compact ? 32 : 56}
          height={compact ? 32 : 56}
          referrerPolicy="no-referrer"
          loading="lazy"
          className={cn("object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.28)]", compact ? "size-8" : "size-14")}
          onError={() => setFailed(true)}
        />
      ) : <span aria-hidden="true" className="text-lg font-extrabold text-muted-foreground">{item.name.slice(0, 1)}</span>}
    </span>
  )
}

type Props = {
  items: InteractiveEmoji[]
  selected: string
  onSelect: (name: string) => void
}

export function EmojiPicker({ items, selected, onSelect }: Props) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 text-sm font-extrabold">选择表情</legend>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2.5 sm:gap-3">
        {items.map((item) => {
          const active = selected === item.name
          return (
            <label
              key={item.name}
              className={cn(
                "group relative flex cursor-pointer flex-col items-center gap-2 rounded-xl border p-3 pt-5 text-center text-xs font-bold transition-all duration-150 hover:-translate-y-0.5 hover:bg-secondary/60 hover:shadow-lg focus-within:ring-2 focus-within:ring-ring/70",
                active ? "border-primary bg-primary/10" : "border-border/70 bg-card hover:border-foreground/20"
              )}
            >
              <input type="radio" name="emojiName" value={item.name} checked={active} onChange={() => onSelect(item.name)} className="peer sr-only" />
              <span aria-hidden className={cn("absolute top-2 right-2 flex size-[18px] items-center justify-center rounded-full border transition-colors", active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background/60 text-transparent group-hover:border-foreground/30")}>
                <TikIcon name="check" className="size-3" />
              </span>
              <EmojiThumbnail key={item.previewUrl} item={item} />
              <span className="w-full break-words leading-snug">{item.name}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
