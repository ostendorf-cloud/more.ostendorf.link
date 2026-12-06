import { defineComponent, Fragment, h, type PropType } from 'vue'

import { lineEnd, lineStart, type Operator, type OperatorSource } from './operator'

/**
 * A part of a legal text that exists only while an optional field is set. With values it renders
 * the slot when the field is set. With tokens it always renders the slot, between the begin and
 * the end token of the field, and the server removes all of it when the field is empty. A render
 * function, not a template: the tokens must touch the slot on both sides, and a template would
 * put whitespace between them that `Fill` leaves behind.
 */
export default defineComponent({
  name: 'OptionalLine',
  props: {
    source: { type: [Object, String] as PropType<OperatorSource>, required: true },
    field: { type: String as PropType<keyof Operator>, required: true },
  },
  setup(props, { slots }) {
    return () => {
      const tokens = props.source === 'tokens'
      const set = !tokens && Boolean(props.source[props.field])
      return h(Fragment, [
        tokens ? lineStart(props.field) : '',
        ...(tokens || set ? (slots.default?.() ?? []) : []),
        tokens ? lineEnd(props.field) : '',
      ])
    }
  },
})
