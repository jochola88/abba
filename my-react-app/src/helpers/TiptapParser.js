export default function tiptapToHTML(node) {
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


/**
 * Convert Tiptap JSON to HTML with formatting,
 * truncate to first `limit` words, and add "show more".
 */
function getFormattedPreview(doc, limit = 50) {
  if (!doc || !doc.content) return "";

  let wordCount = 0;
  let truncated = false;

  function renderNode(node) {
    // if (truncated) return "";

    // --- TEXT ---
    if (node.type === "text") {
      if (truncated) return "";
      let text = node.text || "";
      const words = text.split(/\s+/).filter(Boolean);

      // Handle truncation
      if (wordCount + words.length > limit) {
        const remaining = limit - wordCount;
        text = words.slice(0, remaining).join(" ");
        wordCount = limit;
        truncated = true;
        return applyMarks(text, node.marks) + " ...show more";
      }

      wordCount += words.length;
      return applyMarks(text, node.marks);
    }

    // --- PARAGRAPH ---
    if (node.type === "paragraph") {
      return `<p>${(node.content || []).map(renderNode).join("")}</p>`;
    }

    // --- HEADINGS ---
    // if (node.type === "heading") {
    //   const level = node.attrs?.level || 1;
    //   return `<h${level}>${(node.content || []).map(renderNode).join("")}</h${level}>`;
    // }

    // --- BLOCKQUOTE ---
    if (node.type === "blockquote") {
      return `<blockquote>${(node.content || []).map(renderNode).join("")}</blockquote>`;
    }

    // --- BULLET LIST ---
    if (node.type === "bulletList") {
      return `<ul>${(node.content || []).map(renderNode).join("\n")}</ul>`;
    }

    if (node.type === "orderedList") {
      return `<ol>${(node.content || []).map(renderNode).join("")}</ol>`;
    }

    if (node.type === "listItem") {
      return `<li>${(node.content || []).map(renderNode).join("\n")}</li>`;
    }

    // --- CODE BLOCK ---
    if (node.type === "codeBlock") {
      return `<pre><code>${(node.content || []).map(renderNode).join("")}</code></pre>`;
    }

    // --- IMAGE ---
    // if (node.type === "image" && node.attrs?.src) {
    //   const alt = node.attrs.alt || "";
    //   return `<img src="${node.attrs.src}" alt="${alt}" />`;
    // }

   // Handle Images
  if (node.type === 'image') {
    const { src, alt = "", title = "" } = node.attrs || {};
    return `<img src="${src}" alt="${alt}" title="${title}" className="style-images-class"/>`;
  }

    // Handle Videos
  if (node.type === 'video') {
    const { src, controls = true, poster = "" } = node.attrs || {};
    const controlsAttr = controls ? "controls" : "";
    return `<video src="${src}" poster="${poster}" ${controlsAttr} style={{height:'100%',maxWidth: '100%', height:'auto',maxHeight:'500px',preload='metadata'}}>Your browser does not support the video tag.</video>`;
  }

   // Handle Audios
  if (node.type === 'audio') {
    const { src, controls = true} = node.attrs || {};
    const controlsAttr = controls ? "controls" : "";
    return `<audio src="${src}"  ${controlsAttr} style={{maxWidth: '100%'}}></audio>`;
  }

    // Fallback for nested content
    // if (node.content) {
    //   return node.content.map(renderNode).join("");
    // }

    return "";
  }

  function applyMarks(text, marks = []) {
    if (!marks) return text;
    return marks.reduce((acc, mark) => {
      if (mark.type === "bold" || mark.type === "strong") {
        return `<strong>${acc}</strong>`;
      }
      if (mark.type === "italic") {
        return `<em>${acc}</em>`;
      }
      if (mark.type === "underline") {
        return `<u>${acc}</u>`;
      }
      if (mark.type === "strike") {
        return `<s>${acc}</s>`;
      }
      if (mark.type === "code") {
        return `<code>${acc}</code>`;
      }
      if (mark.type === "link" && mark.attrs?.href) {
        const href = mark.attrs.href;
        return `<a href="${href}" target="_blank" rel="noopener noreferrer">${acc}</a>`;
      }
      return acc;
    }, text);
  }
  return (doc.content || []).map(renderNode).join("");
}


export { getFormattedPreview };
