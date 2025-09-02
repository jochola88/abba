import { Node, mergeAttributes } from '@tiptap/core'

export const Audio = Node.create({
  name: 'audio',

  group: 'block',

  atom: true,

  addAttributes() {
    return {
      src: {
        default: null,
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'audio[src]',
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return ['audio', mergeAttributes(HTMLAttributes, { controls: true })]
  },

  addNodeView() {
    return ({ HTMLAttributes }) => {
      const audio = document.createElement('audio')
      audio.controls = true
      audio.src = HTMLAttributes.src
      audio.style.width = '100%'
      return {
        dom: audio,
      }
    }
  },
})