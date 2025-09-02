import FullPost from './FullPost.js'
import Comment from './Comment.js'
import styles from '../css/ReviewPost.module.css';
import Placeholder from '@tiptap/extension-placeholder'
import { EditorProvider, useCurrentEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import axios from 'axios';
import {useNavigate, useLocation} from 'react-router-dom';
import {useState, useEffect, useRef,useCallback} from 'react';
import usePostStore from '../stores/PostStore';

const extensions = [
  
  StarterKit,
  Placeholder.configure({
    placeholder: 'I think.....',
  }),
];

const content = '';

const EditorHandler = ({post_id,setComments,comments}) => {
  const token = usePostStore((state)=>state.token);
  const [createComment, setCreateComment] = useState(false); // set to true when the send btn is clicked
  const { editor } = useCurrentEditor();
    //Called to create a new Post on the server
    useEffect(()=>{
      const createNewComment = async () =>{
        // let user = JSON.parse(localStorage.getItem("user"));
        // let token = user.token;
        const headers = {
          headers:{
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          }
        }
      let doc = editor.getJSON();
      //clear the editor
      clearContent();
      //create data object
      let comment_data = {
        post_id: post_id,
        content: doc
      }

      // make an api call to the server
      const create_url = "http://localhost:3000/comment/create";
      try{
        let result = await axios.post(create_url,comment_data,headers);
        console.log(result.data);
        addComment(result.data);
      }catch(error){
        console.log("An error occurred: ", error);
      }
      
      }//end createNewCcomment
    if(createComment){
      createNewComment();
      setCreateComment(false);
    }
    },[createComment]);

  
  const doSend = () => {
   
    setCreateComment(true);
  }

  //true if editor is empty and false otherwise
  const isEditorEmpty = ()=>{
    return !editor.state.doc.textContent.trim().length;
  }

  //clear editor and title text
  const clearContent = ()=>{
    editor.commands.clearContent();
  }
  
  //Add a new comment to the comments array
  const addComment = (new_comment)=>{
    let newArray = comments.concat([new_comment]);
    newArray.sort((a,b)=>b.id-a.id);
    setComments(newArray);

  }

  return (
    <div className={styles.cc_handler_grp}> 
      {/* <div> */}
        <button onClick={clearContent} disabled={isEditorEmpty() ? true: false}>
          Cancel
        </button>
        <button onClick={doSend} disabled={isEditorEmpty() ? true: false}>
          Send
        </button>
      {/* </div> */}

    </div>
  )
};

const ReviewPost = () => {
  const token = usePostStore((state)=>state.token);
  const [lastCommentId,setLastCommentId] = useState(0);//this is the id of the earliest Comment downloaded so far
  const loaderRef = useRef(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadMore, setLoadMore] = useState(false);
  const [maxLength, setMaxLength] = useState(100);// maxLength of the comments array
  const [comments, setComments] = useState([])
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const posts = usePostStore((state) => state.posts);
  const post_id = params.get("jw");
  const post = posts.find((p) => p.id == post_id);

  //intersection observer
  const handleObserver = useCallback((entries) => {
      const target = entries[0];
      if (target.isIntersecting && hasMore ) {
        //Load more comments
        console.log('Calling the intersection observer....');
        setLoadMore(true)
      }
    }, [hasMore]);

    //set up the intersection observer
  useEffect(() => {
    const option = {
      root: null,
      rootMargin: "20px",
      threshold: 1.0
    };

    const observer = new IntersectionObserver(handleObserver, option);
    if (loaderRef.current) observer.observe(loaderRef.current);

    return () => {
      if (loaderRef.current) observer.unobserve(loaderRef.current);
    };
  }, [handleObserver]);

//load more comments
// call the function to get the comments
  useEffect(()=>{
     //function to get comments
  async function getComments(){
    console.log('Get older comments with id less than : ',lastCommentId);
    const url = `http://localhost:3000/api/${post_id}/comments`;
    let reqHeaders = null;
    if(isLoggedIn()){
      reqHeaders = {
      'Content-Type': 'application/json',
      "Authorization": `Bearer ${token}`
      }
    }else {
      reqHeaders = {
      'Content-Type': 'application/json'
      }
    }
    
    try{
      const response = await axios.get(url, {
        params:{
        lastId:lastCommentId
      },
      headers:reqHeaders
    });
      let newComments = response.data.comments;
      if(newComments.length > 0){
        let newArray = comments.concat(newComments);
        //sort newArray in Descending order
        newArray.sort((a,b) => b.id-a.id);
        // if length of new array > maxLength all then truncate
        // the excess from the start of the array
        if(newArray.length > maxLength){
          let excess = newArray.length - maxLength;
          newArray.splice(0,excess);
        }
        setComments(newArray);
      //update the lastCommentId
        newComments.sort((a,b) => b.id-a.id);
        let id = newComments.at(-1).id;

        console.log(newComments);
        console.log(id);
        setLastCommentId(id);
      }else{
        setHasMore(false);
      }
    }catch(error){
      console.log("An error occurred");
      console.log(error);
    }
  };
    
    if(hasMore && loadMore){
      console.log('Loading more comments...');
      getComments();
      setLoadMore(false);
    }
    
  },[loadMore]);

const isLoggedIn = ()=>{
  // let user = localStorage.getItem('user');
  // if(user){
  //   user = JSON.parse(user);
  //   console.log(user);
    if(token) return true;
    return false;
  // }
  // return false;
}
  return ( 
    <>
      <div className='review_post_containder'>
       { post && <FullPost data={post}/> }
        { isLoggedIn() && 
        <EditorProvider slotAfter={<EditorHandler post_id={post_id} setComments={setComments} comments={comments}/>} extensions={extensions} content={content} editorContainerProps = {{className:styles.tip_tap_reply}}>
        </EditorProvider>
        }
        <div className={styles.comments_container}>
          {
            comments.length > 0 && comments.map((comment) => <Comment key={comment.id} data={comment}/>)
          }
          <div ref={loaderRef}>Loading more...</div>
        </div>
      </div>
      <div className='right-menu'>
         <div>
          This is the right side bar
          This section will display trending posts 
          and related posts to the one being viewed
         </div>
      </div>
      </>
    // </main>
  )
};

export default ReviewPost;

