import type React from 'react'
import { Blocks, BookOpen, CalendarClock, Files, Globe, List, Smartphone } from 'lucide-react'
import type { AppRailDestinationId } from './app-rail-layout'

/** The list rows' icons, so the rail reads the same. */
export function appRailDestinationIcon(
  id: AppRailDestinationId,
  size: number,
  strokeWidth?: number,
  className?: string
): React.ReactNode {
  const props = { size, strokeWidth, className, 'aria-hidden': true }
  switch (id) {
    case 'tasks':
      return <List {...props} />
    case 'automations':
      return <CalendarClock {...props} />
    case 'artifacts':
      return <Files {...props} />
    case 'skills':
      return <BookOpen {...props} />
    case 'plugins':
      return <Blocks {...props} />
    case 'mobile':
      return <Smartphone {...props} />
    case 'browser':
      return <Globe {...props} />
  }
}
