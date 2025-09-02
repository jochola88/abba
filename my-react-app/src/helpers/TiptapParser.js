function tiptapToHTML(node) {
  if (!node) return '';

  // Handle text nodes
  if (node.type === 'text') {
    let text = node.text;

    if (node.marks) {
      node.marks.forEach(mark => {
        if (mark.type === 'bold') {
          text = `<strong>${text}</strong>`;
        } else if (mark.type === 'italic') {
          text = `<em>${text}</em>`;
        } else if (mark.type === 'strike') {
          text = `<s>${text}</s>`;
        }
        else if (mark.type === 'link'){
          const {href = "#", target = "_blank",rel=""} = mark.attrs || {};
          text = `<a href="${href}" target="${target}" rel="${rel}" onclick="event.stopPropagation()">${text}</a>`;
        }
      });
    }

    return text;
  }

  // Handle paragraph nodes
  if (node.type === 'paragraph') {
    const innerHTML = (node.content || []).map(tiptapToHTML).join('');
    return `<p>${innerHTML}</p>`;
  }

  // Handle Images
  if (node.type === 'image') {
    const { src, alt = "", title = "" } = node.attrs || {};
    return `<img src="${src}" alt="${alt}" title="${title}" className="style-images-class"/>`;
  }

  // Handle Videos
  if (node.type === 'video') {
    const { src, controls = true, poster = "" } = node.attrs || {};
    const controlsAttr = controls ? "controls" : "";
    return `<video src="${src}" poster="${poster}" ${controlsAttr} style={{maxWidth: '100%', preload='metadata'}}>Your browser does not support the video tag.</video>`;
  }

  // Handle Audios
  if (node.type === 'audio') {
    const { src, controls = true} = node.attrs || {};
    const controlsAttr = controls ? "controls" : "";
    return `<audio src="${src}"  ${controlsAttr} style={{maxWidth: '100%'}}></audio>`;
  }
  //Handle blockquotes
  if (node.type === 'blockquote') {
    const innerHTML = (node.content || []).map(tiptapToHTML).join('\n');
    return `<blockquote>${innerHTML}</blockquote>`;
  }
  // Handle root document
  if (node.type === 'doc') {
    return (node.content || []).map(tiptapToHTML).join('\n');
  }

  // Handle Bullet List
  if (node.type === 'bulletList') {
    return `<ul>${(node.content || []).map(tiptapToHTML).join('\n')}</ul>`;
  }

  // Handle Ordered List
    if (node.type === 'orderedList') {
      return `<ol>${(node.content || []).map(tiptapToHTML).join('\n')} </ol>`;
    }

  // Handle List Item
  if (node.type === 'listItem') {
    return `<li>${(node.content || []).map(tiptapToHTML).join('\n')} </li>`;
  }

  

  // Add more node type handlers as needed (e.g., heading, bullet_list, etc.)
  return '';
}

export default tiptapToHTML;