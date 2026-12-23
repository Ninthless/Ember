import { useEffect, useState } from "react"
import type { InteractiveEmoji } from "@protocol/messages"

export function useMessageOptions(readEmojis: () => Promise<InteractiveEmoji[]>, ready: boolean) {
  const [items, setItems] = useState<InteractiveEmoji[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    if (!ready) {
      return
    }
    let active = true
    setLoading(true)
    setError("")
    void readEmojis().then((next) => {
      if (active) {
        setItems(next)
      }
    }).catch((reason: unknown) => {
      if (active) {
        setItems([])
        setError(reason instanceof Error ? reason.message : "表情列表读取失败，请重试")
      }
    }).finally(() => {
      if (active) {
        setLoading(false)
      }
    })
    return () => { active = false }
  }, [readEmojis, ready, revision])

  return { items, loading, error, refresh: () => setRevision((value) => value + 1) }
}
