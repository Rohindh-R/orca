import { useRef, useState } from 'react'
import { Input } from '@/components/ui/input'

/** Edits a pinned row's name in place: Enter or leaving the field saves, Escape cancels. */
export function PinnedRename({
  initial,
  onDone
}: {
  initial: string
  onDone: (title: string | null) => void
}): React.JSX.Element {
  const [value, setValue] = useState(initial)
  // Why: Enter saves and unmounts the field, and the blur that may follow must not save again.
  const finished = useRef(false)
  const finish = (title: string | null): void => {
    if (!finished.current) {
      finished.current = true
      onDone(title)
    }
  }
  return (
    <Input
      autoFocus
      surface="inline"
      className="min-w-0 flex-1"
      value={value}
      onFocus={(event) => event.currentTarget.select()}
      onChange={(event) => setValue(event.currentTarget.value)}
      onBlur={() => finish(value)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault()
          finish(value)
        } else if (event.key === 'Escape') {
          event.preventDefault()
          finish(null)
        }
      }}
    />
  )
}
