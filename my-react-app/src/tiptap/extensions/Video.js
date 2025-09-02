import { Node, mergeAttributes } from '@tiptap/core'

export const Video = Node.create({
  name: 'video',

  group: 'block',
  selectable: true,
  atom: true,

  addAttributes() {
    return {
      src: { default: null },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'video[src]',
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return ['video', mergeAttributes(HTMLAttributes, { controls: true }), 0]
  },

  addNodeView() {
    return ({ HTMLAttributes }) => {
      const video = document.createElement('video')
      video.src = HTMLAttributes.src
      video.controls = true
      video.style.maxWidth = '100%'
      video.style.height = 'auto'
      return {
        dom: video,
      }
    }
  },
})