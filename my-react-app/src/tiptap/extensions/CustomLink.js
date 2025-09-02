import { Link } from '@tiptap/extension-link';

const CustomLink = Link.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      href: {
        default: null,
      },
      target: {
        default: '_blank',
      },
      rel: {
        default: 'noopener noreferrer',
      },
    };
  },

  renderHTML({ HTMLAttributes }) {
    return ['a', {
      ...HTMLAttributes,
      onclick: "window.__handleTiptapLinkClick && window.__handleTiptapLinkClick(event)",
    }, 0];
  },
});

export default CustomLink;