import styles from '../css/CreatePost.module.css';
import { Color } from '@tiptap/extension-color';
// import BulletList from '@tiptap/extension-bullet-list'
// import OrderedList from '@tiptap/extension-ordered-list'
import ListItem from '@tiptap/extension-list-item'
import TextStyle from '@tiptap/extension-text-style'
import Placeholder from '@tiptap/extension-placeholder'
import Image from '@tiptap/extension-image'
import { EditorProvider, useCurrentEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import axios from 'axios';
import {useNavigate} from 'react-router-dom';
import {useState,useRef,useEffect} from 'react';
import React from 'react';
import usePostStore from '../stores/PostStore';
import { Video } from '../tiptap/extensions/Video';
import { Audio } from '../tiptap/extensions/Audio';
import CustomLink from '../tiptap/extensions/CustomLink';


const MenuBar = () => {
  const { editor } = useCurrentEditor()

  if (!editor) {
    return null
  }

  return (
    <div className="control-group">
      <div className="button-group">
        <button
          onClick={() => editor.chain().focus().toggleBold().run()}
          disabled={
            !editor.can()
              .chain()
              .focus()
              .toggleBold()
              .run()
          }
          className={editor.isActive('bold') ? 'is-active' : ''}
        >
          <i className="ri-bold icon"></i> 
        </button>
        <button
          onClick={() => editor.chain().focus().toggleItalic().run()}
          disabled={
            !editor.can()
              .chain()
              .focus()
              .toggleItalic()
              .run()
          }
          className={editor.isActive('italic') ? 'is-active' : ''}
        >
          <i className="ri-italic icon"></i>
        </button>
        <button
          onClick={() => editor.chain().focus().toggleStrike().run()}
          disabled={
            !editor.can()
              .chain()
              .focus()
              .toggleStrike()
              .run()
          }
          className={editor.isActive('strike') ? 'is-active' : ''}
        >
          <i className="ri-strikethrough icon"></i>
        </button>
        <button
          onClick={() => editor.chain().focus().toggleCode().run()}
          disabled={
            !editor.can()
              .chain()
              .focus()
              .toggleCode()
              .run()
          }
          className={editor.isActive('code') ? 'is-active' : ''}
        >
          <i className="ri-code-view icon"></i>
        </button>
        {/* <button onClick={() => editor.chain().focus().unsetAllMarks().run()}>
          Clear marks
        </button> */}
        {/* <button onClick={() => editor.chain().focus().clearNodes().run()}>
          Clear nodes
        </button> */}
        {/* <button
          onClick={() => editor.chain().focus().setParagraph().run()}
          className={editor.isActive('paragraph') ? 'is-active' : ''}
        >
          Paragraph
        </button> */}
        <button
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          className={editor.isActive('heading', { level: 1 }) ? 'is-active' : ''}
        >
          <i className="ri-h-1 icon"></i>
        </button>
        <button
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={editor.isActive('heading', { level: 2 }) ? 'is-active' : ''}
        >
          <i className="ri-h-2 icon"></i>
        </button>
        <button
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={editor.isActive('heading', { level: 3 }) ? 'is-active' : ''}
        >
          <i class="ri-h-3 icon"></i>
        </button>
        <button
          onClick={() => editor.chain().focus().toggleHeading({ level: 4 }).run()}
          className={editor.isActive('heading', { level: 4 }) ? 'is-active' : ''}
        >
          <i class="ri-h-4 icon"></i>
        </button>
        <button
          onClick={() => editor.chain().focus().toggleHeading({ level: 5 }).run()}
          className={editor.isActive('heading', { level: 5 }) ? 'is-active' : ''}
        >
          <i className="ri-h-5 icon"></i>
        </button>
        <button
          onClick={() => editor.chain().focus().toggleHeading({ level: 6 }).run()}
          className={editor.isActive('heading', { level: 6 }) ? 'is-active' : ''}
        >
          <i className="ri-h-6 icon"></i>
        </button>
        <button
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={editor.isActive('bulletList') ? 'is-active' : ''}
        >
          <i className="ri-list-unordered icon"></i>
        </button>
        <button
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={editor.isActive('orderedList') ? 'is-active' : ''}
        >
          <i className="ri-list-ordered icon"></i>
        </button>
        <button
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          className={editor.isActive('codeBlock') ? 'is-active' : ''}
        >
          <i className="ri-code-block icon"></i>
        </button>
        {/* <button
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={editor.isActive('blockquote') ? 'is-active' : ''}
        >
          Blockquote
        </button> */}
        {/* <button onClick={() => editor.chain().focus().setHorizontalRule().run()}>
          Horizontal rule
        </button> */}
        {/* <button onClick={() => editor.chain().focus().setHardBreak().run()}>
          Hard break
        </button> */}
        <button
          onClick={() => editor.chain().focus().undo().run()}
          disabled={
            !editor.can()
              .chain()
              .focus()
              .undo()
              .run()
          }
        >
          <i className="ri-arrow-go-back-line icon"></i>
        </button>
        <button
          onClick={() => editor.chain().focus().redo().run()}
          disabled={
            !editor.can()
              .chain()
              .focus()
              .redo()
              .run()
          }
        >
          <i className="ri-arrow-go-forward-line icon"></i>
        </button>
      </div>
    </div>
  )
}

const EditorHandler = ({title,setTitle}) => {
  // const [isPostEnabled, setIsPostEnable] = useState(false);// enable or disable the post btn
  const [createPost, setCreatePost] = useState(false); // set to true when the post btn is clicked
  // const [file, setFile] = useState(null);
  // const [imageURL, setImageURL] = useState('');
  const user = usePostStore((state)=>state.user);
  const [maxLength, setMaxLength] = useState(100);
  const fileInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const audioInputRef = useRef(null);
  const navigate = useNavigate();
  const {posts, setPosts} = usePostStore();
  const { editor } = useCurrentEditor();

  useEffect(() => {
  // Define the global handler once
  window.__handleTiptapLinkClick = (e) => {
    e.stopPropagation();
    //e.preventDefault();

    // const href = e.currentTarget.getAttribute('href');
    // console.log('Link clicked:', href);

    // Custom logic here
    // window.open(href, '_blank');
  };

  return () => {
    delete window.__handleTiptapLinkClick;
  };
}, []);
    //Called to create a new Post on the server
    useEffect(()=>{
      const createNewPost = async () =>{
        // let user = JSON.parse(localStorage.getItem("user"));
        let token = user.token;
        const headers = {
          headers:{
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          }
        }
      let doc = editor.getJSON();
      let post_title = title || "";
      //clear the title and editor
      clearContent();
      let post_data = {
        content:{
        title: post_title,
        doc: doc,
      }
    }//end post_data;
    console.log(post_data)

      // make an api call to the server
      const create_url = "http://localhost:3000/post/create";
      try{
        let response = await axios.post(create_url,post_data,headers);
        console.log("new post created....");
        console.log(response.data);
        // let newArray = posts.concat([response.data]);
        // sort the new array
        // newArray.sort((a,b)=>b-a);
        // if(newArray.length > maxLength){
        //   newArray.shift();
        // }
        //setPosts(newArray);
        setPosts([]);
        console.log(response.data);
        navigate('/');// go back to home page;
      }catch(error){
        console.log("An error occurred: ", error);
      }
      
      }//
    if(createPost){
      createNewPost();
      setCreatePost(false);
    }
    },[createPost]);

    //show file chooser
    const handleClick = () => {
    fileInputRef.current.click(); // Programmatically open file dialog
  };

    //show video file chooser
    const handleVideoClick = () => {
    videoInputRef.current.click(); // Programmatically open file dialog
  };

   //show Audio file chooser
    const handleAudioClick = () => {
    audioInputRef.current.click(); // Programmatically open file dialog
  };
    // handle upload of the image
    const handleUpload = async (event) => {
    const folder = 'paroppo/uploads';
    const public_id = `img_${Date.now()}`;
    const file = event.target.files[0];
  if (file) {
    // 1. Get signature
    const { data: sigData } = await axios.post('http://localhost:3000/api/sign-upload', {
      folder,
      public_id,
    });

    // 2. Upload to Cloudinary
    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', sigData.apiKey);
    formData.append('timestamp', sigData.timestamp);
    formData.append('signature', sigData.signature);
    formData.append('folder', folder);
    formData.append('public_id', public_id);

    const cloudinaryUrl = `https://api.cloudinary.com/v1_1/${sigData.cloudName}/image/upload`;
    const res = await axios.post(cloudinaryUrl, formData);
    editor.chain().focus().setImage({ src: res.data.secure_url }).run();

    console.log('Uploaded an image to cloudinary....');
    console.log(res.data.secure_url);
  }
};

// handle upload of the Audio
    const handleVideoUpload = async (event) => {
    const folder = 'paroppo/videos';
    const public_id = `vid_${Date.now()}`;
    const file = event.target.files[0];
  if (file) {
    // 1. Get signature
    const { data: sigData } = await axios.post('http://localhost:3000/api/sign-upload', {
      folder,
      public_id,
    });

    // 2. Upload to Cloudinary
    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', sigData.apiKey);
    formData.append('timestamp', sigData.timestamp);
    formData.append('signature', sigData.signature);
    formData.append('folder', folder);
    formData.append('public_id', public_id);

    const cloudinaryUrl = `https://api.cloudinary.com/v1_1/${sigData.cloudName}/video/upload`;
    const res = await axios.post(cloudinaryUrl, formData);
    //insert the video to the editor
    editor.commands.insertContent({
      type: 'video',
      attrs: {
        src: res.data.secure_url,
      },
    })

    console.log('Uploaded a video to cloudinary....');
    console.log(res.data.secure_url);
  }
};

// handle upload of the Audio
    const handleAudioUpload = async (event) => {
    const folder = 'paroppo/audios';
    const public_id = `aud_${Date.now()}`;
    const file = event.target.files[0];
  if (file) {
    // 1. Get signature
    const { data: sigData } = await axios.post('http://localhost:3000/api/sign-upload', {
      folder,
      public_id,
    });

    // 2. Upload to Cloudinary
    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', sigData.apiKey);
    formData.append('timestamp', sigData.timestamp);
    formData.append('signature', sigData.signature);
    formData.append('folder', folder);
    formData.append('public_id', public_id);

    const cloudinaryUrl = `https://api.cloudinary.com/v1_1/${sigData.cloudName}/video/upload`;
    const res = await axios.post(cloudinaryUrl, formData);
    //insert the video to the editor
    editor.commands.insertContent({
      type: 'audio',
      attrs: {
        src: res.data.secure_url,
      },
    })

    console.log('Uploaded Audio to cloudinary....');
    console.log(res.data.secure_url);
  }
};


  
  const doPost = () => {
   
    setCreatePost(true);
    // console.log(JSON.stringify(editor.getJSON(),null,2));
  }

  //true if editor is empty and false otherwise
  const isEditorEmpty = ()=>{
    return !editor.state.doc.textContent.trim().length;
  }

  //clear editor and title text
  const clearContent = ()=>{
    editor.commands.clearContent();
    setTitle("");
  }

  return (
    <div className={styles.cc_handler_grp}> 
      {/* <div> */}
        <button onClick={clearContent} disabled={isEditorEmpty() ? true: false}>
          Cancel
        </button>
        <button onClick={doPost} disabled={isEditorEmpty() ? true: false}>
          Post
        </button>
        <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        onChange={handleUpload}
        style={{ display: 'none' }}
      />
      <button onClick={handleClick}>
        Upload Image
      </button>

      <input
        type="file"
        accept="video/*"
        ref={videoInputRef}
        onChange={handleVideoUpload}
        style={{ display: 'none' }}
      />
      <button onClick={handleVideoClick}>
        Upload Video
      </button>

      <input
        type="file"
        accept="audio/*"
        ref={audioInputRef}
        onChange={handleAudioUpload}
        style={{ display: 'none' }}
      />
      <button onClick={handleAudioClick}>
        Upload Audio
      </button>

    </div>
  )
}

const extensions = [
  
  StarterKit.configure({
    link: false, // disable the default Link from StarterKit
    bulletList: {
      keepMarks: true,
      keepAttributes: false, // TODO : Making this as `false` becase marks are not preserved when I try to preserve attrs, awaiting a bit of help
    },
    orderedList: {
      keepMarks: true,
      keepAttributes: false, // TODO : Making this as `false` becase marks are not preserved when I try to preserve attrs, awaiting a bit of help
    },
  }),
  Image,
  Video,
  Audio,
  CustomLink,
  Color.configure({ types: [TextStyle.name, ListItem.name] }),
  TextStyle.configure({ types: [ListItem.name] }),
  Placeholder.configure({
    placeholder: 'Start typing...',
  }),
]

const content = ''

const CreatePost = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [title, setTitle] = useState("");
  const [doCreate, setDoCreate] = useState(false);// flag to determine whether to create new post on the server
  const inputRef = useRef(null);
  // Focus the text area if visible
  useEffect(() => {
    if(isVisible)
      inputRef?.current?.focus();
  }, [isVisible]);

// show UI to add a Title
  const handleAddTitle = ()=>{
    if(!isVisible)
      setIsVisible(!isVisible);
    inputRef?.current?.focus();
  }
  
 
  return (
    <div className={styles.editor_wrapper}>
      <div className={styles.create_post_container}>
        <div className={styles.cc_create_post}>Create a Post</div>
        <div className={styles.cc_to_share}>Share what’s on your mind or something that just happened.</div>
        <div className={styles.cc_add_title}><button onClick={handleAddTitle}>Add Title (optional)</button></div>
        <textarea id="post_title" name="post_title" value={title} onChange={(e)=>setTitle(e.target.value)} ref={inputRef} rows="2" className={isVisible ? '' : styles.hidden} placeholder="Title for the Post"></textarea>
        <EditorProvider slotBefore={<MenuBar/>} slotAfter={<EditorHandler title={title} setTitle={setTitle}/>} extensions={extensions} content={content} editorContainerProps = {{className:styles.tip_tap_style}}>
        </EditorProvider>
      </div>
    </div>
  )
}

export default CreatePost


