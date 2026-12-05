import { groupsFor, type GroupId, type LinkEntry, type LinkGroup } from '@/data/links'
import type { Operator } from '@/legal/operator'

/** The label of a link: its brand name, or the translated word of its kind. */
export function labelOf(link: LinkEntry, t: (key: string) => string): string {
  return link.label ?? t(`site.kind.${link.kind ?? 'website'}`)
}

/** The group a profile lists, with the operator's links in it. A missing group is a bug in
 * the data, so it throws. */
export function groupOf(id: GroupId, operator: Operator | undefined): LinkGroup {
  const group = groupsFor(operator).find((g) => g.id === id)
  if (group === undefined) throw new Error(`no link group ${id}`)
  return group
}
