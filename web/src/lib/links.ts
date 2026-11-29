import { groups, type GroupId, type LinkEntry, type LinkGroup } from '@/data/links'

/** The label of a link: its brand name, or the translated word of its kind. */
export function labelOf(link: LinkEntry, t: (key: string) => string): string {
  return link.label ?? t(`site.kind.${link.kind ?? 'website'}`)
}

/** The group a profile lists. A missing group is a bug in the data, so it throws. */
export function groupOf(id: GroupId): LinkGroup {
  const group = groups.find((g) => g.id === id)
  if (group === undefined) throw new Error(`no link group ${id}`)
  return group
}
