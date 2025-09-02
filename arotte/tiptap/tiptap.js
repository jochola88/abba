// parse-images.js
const { JSDOM } = require('jsdom')
const { generateJSON } = require('@tiptap/html');
const { Editor } = require('@tiptap/core')
const { Document } = require('@tiptap/extension-document')
const { Paragraph } = require('@tiptap/extension-paragraph')
const { Text } = require('@tiptap/extension-text')
const { Image } = require('@tiptap/extension-image')
const { Bold } = require('@tiptap/extension-bold')
const { Link } = require('@tiptap/extension-link')

console.log("Document",typeof Paragraph);

// Simulate the DOM using jsdom
const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>')
global.window = dom.window
global.document = dom.window.document
global.Node = dom.window.Node

// Your input HTML with <img> tags
// const htmlContent = ``;

// Create Tiptap editor instance with Image extension
// const editor = new Editor({
//   extensions: [
//     Document,
//     Paragraph,
//     Text,
//     Image,
//   ],
//   content: htmlContent, // Tiptap will parse the HTML here
// })

// factory Function to create a new editor instance
function createEditor(html = '<p>Hello</p>') {
  return new Editor({
    extensions: [Document, Paragraph, Text, Image, Bold ,Link] ,
    content: html,
  });
}

//Convert from HTML To Tiptap JSON  without creating an
//Editor Instance
function createJSON(html = '<p>Hello</p>'){
    const jsonDoc = generateJSON(html, [Document, Paragraph, Text, Image, Link, Bold]);
    return jsonDoc;
}

// Get Tiptap-compatible JSON output
// const json = editor.getJSON()
// console.log(JSON.stringify(json, null, 2))
module.exports = createJSON;