import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { TikIcon } from "../icons"

type Props = {
  autoSend: boolean
  runAt: [string, string]
  onAutoSend: (value: boolean) => void
  onTime: (index: 0 | 1, value: string) => void
}

const slots = [
  { index: 0 as const, label: "早上", hint: "第一次到点续火", badge: "第一班" },
  { index: 1 as const, label: "晚上", hint: "第二次到点续火", badge: "第二班" }
]

export function SchedulePage({ autoSend, runAt, onAutoSend, onTime }: Props) {
  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <div className="rise-in mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
        <section className={cn("surface-card flex flex-wrap items-center gap-4 rounded-xl p-4 transition-colors sm:p-5", autoSend && "border-primary/35")}>
          <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-xl transition-colors", autoSend ? "bg-primary/15 text-primary ring-1 ring-primary/25" : "bg-secondary text-muted-foreground")}>
            <TikIcon name="clock" filled={autoSend} className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-extrabold">到点自动续火</h2>
              <span className={cn("rounded-full border px-2 py-0.5 text-[11px] font-bold", autoSend ? "border-primary/35 bg-primary/12 text-primary" : "border-border bg-secondary/60 text-muted-foreground")}>{autoSend ? "已开启" : "已关闭"}</span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">窗口开着时，每天按下面两个时间自动发送。</p>
          </div>
          <Switch checked={autoSend} onCheckedChange={onAutoSend} aria-label="到点自动续火" className="h-7 w-12 data-[size=default]:h-7 data-[size=default]:w-12" />
        </section>
        <div className="grid gap-4 sm:grid-cols-2">
          {slots.map((slot) => {
            const id = `schedule-${slot.index}`
            return (
              <section key={slot.label} className="surface-card rounded-xl p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-muted-foreground">
                    <TikIcon name="clock" className="size-[18px]" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <label htmlFor={id} className="font-extrabold">{slot.label}</label>
                      <span className="rounded-md bg-secondary/80 px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">{slot.badge}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">{slot.hint}</p>
                  </div>
                </div>
                <Input
                  id={id}
                  type="time"
                  value={runAt[slot.index]}
                  onChange={(event) => onTime(slot.index, event.target.value)}
                  className="mt-4 h-12 w-full rounded-xl border-transparent bg-secondary/65 px-4 text-center text-xl font-black tracking-widest tabular-nums focus-visible:bg-secondary"
                />
              </section>
            )
          })}
        </div>
        <div className="flex items-center gap-2.5 rounded-xl border border-border/60 bg-card/35 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
          <TikIcon name="info" className="size-4 shrink-0 text-muted-foreground" />
          错过时间不会补发；关闭窗口期间也不会发送。两个时间可以设为相同或不同。
        </div>
      </div>
    </div>
  )
}
