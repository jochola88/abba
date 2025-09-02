import { Node } from '@tiptap/core';

export const Icon = Node.create({
  name: 'icon',
  group: 'inline',
  inline: true,
  atom: true, // Prevents content inside the tag from being editable

  addAttributes() {
    return {
      class: {
        default: 'fas fa-star', // Default FontAwesome icon
        parseHTML: element => element.getAttribute('class') || 'fas fa-star',
        renderHTML: attributes => ({ class: attributes.class }),
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'i[class]', // Look for <i> tags with a class
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['i', HTMLAttributes]; // Ensures <i class="fa-icon"></i> is output correctly
  },

  addCommands() {
    return {
      insertIcon:
        (iconClass = 'fas fa-star') =>
        ({ commands }) => {
          return commands.insertContent({ type: this.name, attrs: { class: iconClass } });
        },
    };
  },
});