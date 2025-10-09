import FullPost from './FullPost.js'
import Comment from './Comment.js'
import styles from '../css/ReviewPost.module.css';
import Placeholder from '@tiptap/extension-placeholder'
import { EditorProvider, useCurrentEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import axios from 'axios';
import {useNavigate, useLocation, useParams, useSearchParams} from 'react-router-dom';
import {useState, useEffect, useRef,useCallback} from 'react';
import usePostStore from '../stores/PostStore';
import io from "socket.io-client";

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

  const {isAuthenticated,token,user:loggedInUser} = usePostStore();
  const [lastCommentId,setLastCommentId] = useState(0);//this is the id of the earliest Comment downloaded so far
  const loaderRef = useRef(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadMore, setLoadMore] = useState(false);
  const [maxLength, setMaxLength] = useState(100);// maxLength of the comments array
  const [comments, setComments] = useState(() => []);

  const socketRef = useRef(null); 
  const retryCountRef = useRef(0); // Counter for calculating when a retry should occur
  const retryTimeoutRef = useRef(null); // Scheduled retry when error occurs

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [ready, setReady] = useState(false); // Have posts been successfully loaded

  const location = useLocation();

  const [searchParams] = useSearchParams();
  const post_id = searchParams.get("jw");
  console.log("This is the post_id state",post_id);
  const [post, setPost] = useState(() => (location.state?.post || null));
  console.log("THis is the post state...",location.state?.post);
  const [loadingPost, setLoadingPost] = useState(!post);

  //intersection observer
  const handleObserver = useCallback((entries) => {
      const target = entries[0];
      if (target.isIntersecting && hasMore ) {
        //Load more comments
        console.log('Calling the intersection observer....');
        setLoadMore(true)
      }
    }, []);
    // }, [hasMore]);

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

  useEffect(()=> {
    async function loadPost(){
      const config = {
          params:{
          'jw':post_id
        }, 
        headers:{
          'Authorization': `Bearer ${token}`
        }
      }
      const url = `http://localhost:3000/post/rwl`;
      if(!post){
      try{
        setLoadingPost(true);
        const resp = await axios.get(url, config);
        let p = resp.data.post;
        setPost({...p});
        setLoadingPost(false);
      }catch(error){
        console.log("Failed to load the post", error.message);
        }
      }
  }
    loadPost();

  },[post_id,post])
  
 //load more comments
  //Load comments with retry/backoff
  // call the function to get the comments
  useEffect(()=>{
    console.log("Calling this use effect to load comments....");
    let cancelled = false;
    async function loadComments() {
      try {
        const url = `http://localhost:3000/api/${post_id}/comments`;
        const config = {
          params:{
          lastId:lastCommentId
        }, 
        headers:{
          'Authorization': `Bearer ${token}`
        }
      }
        const response = await axios.get(url, config);
        let newComments = response.data.comments;
       
        // if (!cancelled) {
          console.log('Is useffect hook cancelled');
          if(newComments.length > 0){
          // Merge and dedupe by id using Map
        let newArray = [...new Map([...comments, ...newComments].map(obj => [obj.id, obj])).values()];
        //sort newArray
        newArray.sort((a,b) => parseInt(b.id) - parseInt(a.id) );
        
        // if length of new array > maxLength all then truncate
        // the excess from the start of the array
        if(newArray.length > maxLength){
          let excess = newArray.length - maxLength;
          newArray.splice(0,excess);
        }
        setComments(newArray);
      //update the lastPostId
        let id = newArray.at(-1).id;
        setLastCommentId(id);
        setHasMore(true);
        // lastSeenRef.current = newArray[0].created_at;
      }else{
        setHasMore(false);
      }
        setReady(true);
        setError(null);
        setLoading(false);
        retryCountRef.current = 0;
    // }
  } catch (err) {
        // if (!cancelled) {
          console.error("Failed to load comments:", err.message);
          setError("Failed to load comments, retrying...");
          setLoading(false);
  
          const retryDelay = Math.min(30000, 1000 * 2 ** retryCountRef.current);
          retryCountRef.current += 1;
  
          retryTimeoutRef.current = setTimeout(() => {
            setLoading(true);
            loadComments();
          }, retryDelay);
        // }
      }
  }
   console.log('Use effect gets called again...',hasMore, loadMore);
    if(hasMore && loadMore){
      console.log('Loading comments....',loadMore,hasMore);
      loadComments();
      setLoadMore(false);
    }else{
      console.log("Use effect function not called",loadMore,hasMore);
    }

  return () => {
    // cancelled = true;
    if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);
  };
    
  },[loadMore]);



// Connect socket only when posts are ready
useEffect(() => {
  if (!ready) return;

  const s = io("http://localhost:3000", {
    withCredentials: true,
    auth: { token }
  });

  socketRef.current = s;

// called on postLiked event
function onPostLiked(likerId,postId){
  if(post_id != postId) return;
    // if(loggedInUser.id == likerId){
    //   if(!post.is_liked){
    //     post.is_liked = true;
    //     post.likes_count +=1;
    //   }
    // }else{
    //   post.likes_count +=1;
    // }
    // setPost({...post});

setPost(prev => {
if(loggedInUser.id == likerId){
  if(!prev.is_liked){
    // post.is_liked = true;
    // post.likes_count +=1;
    return {...prev, 'is_liked':true, likes_count:prev.likes_count +1}
  }
}else{
  // post.likes_count +=1;
  return {...prev, 'likes_count':prev.likes_count +1}
}
});
}


// called on post Unliked event
function onPostUnliked(likerId,postId){
  if(post_id != postId) return;
      // if(loggedInUser.id == likerId){
      //   if(post.is_liked){
      //     post.is_liked = false;
      //     post.likes_count = Math.max(0,post.likes_count - 1);
      //   }
      // }else{
      //   post.likes_count = Math.max(0,post.likes_count - 1);
      // }
      // setPost({...post});

setPost(prev => {
  if(loggedInUser.id == likerId){
        if(prev.is_liked){
          // post.is_liked = false;
          // post.likes_count = Math.max(0,post.likes_count - 1);
          return {...prev, 'is_liked':false, likes_count:Math.max(0,prev.likes_count - 1)}
        }
      }else{
        // post.likes_count = Math.max(0,post.likes_count - 1);
        return {...prev, likes_count:Math.max(0,prev.likes_count - 1)}
      }
})
}


// called on postUpvoted event
function onPostUpvoted(likerId,postId){
  if(post_id != postId) return;
  let userId = parseInt(likerId);
      // if(loggedInUser.id == likerId){
      //   if(!post.is_upvoted){
      //     post.is_upvoted = true;
      //     post.upvote_count +=1;
      //   }
      //   if(post.is_downvoted){
      //     post.is_downvoted = false;
      //     post.downvote_count = Math.max(0,post.downvote_count - 1);
      //   }
      // }else{
      //   post.upvote_count +=1;
      //   if(!post.upvoted_by.includes(userId)){
      //     post.upvoted_by.push(userId);
      //   }
      //   if(post.downvoted_by.includes(userId)){
      //     post.downvote_count -=1;
      //     post.downvoted_by = post.downvoted_by.filter(v=> v != userId)
          
      //   }
      // }
      setPost({...post});

  setPost(prev => {
    if(loggedInUser.id == likerId){
        // if(!prev.is_upvoted){
        //   prev.is_upvoted = true;
        //   prev.upvote_count +=1;
        // }
        // if(prev.is_downvoted){
        //   prev.is_downvoted = false;
        //   prev.downvote_count = Math.max(0,prev.downvote_count - 1);
        // }
        return {...prev,
          'is_upvoted': !prev.is_upvoted ? true : prev.is_upvoted,
          'upvote_count': !prev.is_upvoted ? prev.upvote_count + 1 : prev.upvote_count,
          'is_downvoted': prev.is_downvoted ? false : prev.is_downvoted,
          'downvote_count': prev.is_downvoted ? Math.max(0,prev.downvote_count - 1) : prev.downvote_count
        }
      }else{
        // prev.upvote_count +=1;
        // if(!prev.upvoted_by.includes(userId)){
        //   prev.upvoted_by.push(userId);
        // }
        // if(prev.downvoted_by.includes(userId)){
        //   prev.downvote_count -=1;
        //   prev.downvoted_by = post.downvoted_by.filter(v=> v != userId)
          
        // }
        return {...prev,
          'upvote_count': prev.upvote_count + 1,
          'upvoted_by': !prev.upvoted_by.includes(userId) ? [...prev.upvoted_by, userId] : [...prev.upvoted_by],
          'downvoted_by': prev.downvoted_by.includes(userId) ? prev.downvoted_by.filter(v=> v != userId) : [...prev.downvoted_by],
          'downvote_count': prev.upvoted_by.includes(userId) ? prev.downvote_count - 1 : prev.downvote_count
        }
      }
  })
  }

// called on PostUpvoteRemoved event
function onPostUpvoteRemoved(likerId,postId){
  let userId = parseInt(likerId);
  if(post_id != postId) return;
      // if(loggedInUser.id == likerId){
      //   if(post.is_upvoted){
      //     post.is_upvoted = false;
      //     post.upvote_count = Math.max(0,post.upvote_count - 1);
      //   }
      // }else{
      //   post.upvote_count = Math.max(0,post.upvote_count - 1);
      //   if(post.upvoted_by.includes(userId)){
      //     post.upvoted_by = post.upvoted_by.filter(v=> v != userId)
      //   }
      // }
      // setPost({...post});

setPost(prev => {
  if(loggedInUser.id == likerId){
        if(prev.is_upvoted){
          // prev.is_upvoted = false;
          // prev.upvote_count = Math.max(0,prev.upvote_count - 1);
          return { ...prev,
            'is_upvoted': false,
            'upvote_count': Math.max(0,prev.upvote_count - 1)
          }
        }
      }else{
        // prev.upvote_count = Math.max(0,prev.upvote_count - 1);
        // if(prev.upvoted_by.includes(userId)){
        //   prev.upvoted_by = prev.upvoted_by.filter(v=> v != userId)
        // }
        return {...prev,
          'upvote_count':Math.max(0,prev.upvote_count - 1),
          'upvoted_by': prev.upvoted_by.includes(userId) ? prev.upvoted_by.filter(v=> v != userId) : [...prev.upvoted_by]
        }
      }
})
}

// called on postDowvoted event
function onPostDownvoted(likerId,postId){
   let userId = parseInt(likerId);
   if(post_id != postId) return;
    //   if(loggedInUser.id == likerId){
    //     if(!post.is_downvoted){
    //       post.is_downvoted = true;
    //       post.downvote_count +=1;
    //     }
    //     if(post.is_upvoted){
    //       post.is_upvoted = false;
    //       post.upvote_count = Math.max(0,post.upvote_count - 1);
    //     }
    //   }else{
    //     post.downvote_count +=1;
    //      if(!post.downvoted_by.includes(userId)){
    //       post.downvoted_by.push(userId);
    //     }
    //     if(post.upvoted_by.includes(userId)){
    //       post.upvote_count -=1;
    //       post.upvoted_by = post.upvoted_by.filter(v=> v != userId)
    //     }
    //   }
    // setPost({...post});

setPost(prev => {
  if(loggedInUser.id == likerId){
        // if(!post.is_downvoted){
        //   post.is_downvoted = true;
        //   post.downvote_count +=1;
        // }
        // if(post.is_upvoted){
        //   post.is_upvoted = false;
        //   post.upvote_count = Math.max(0,post.upvote_count - 1);
        // }
        return {...prev,
          'is_downvoted': !prev.is_downvoted ? true : prev.is_downvoted,
          'downvote_count': !prev.is_downvoted ? prev.downvote_count + 1 : prev.downvote_count,
          'is_upvoted': prev.is_upvoted ? false : prev.is_upvoted,
          'upvote_count': prev.is_upvoted ? Math.max(0,prev.upvote_count - 1) : prev.upvote_count
        }
      }else{
        // post.downvote_count +=1;
        //  if(!post.downvoted_by.includes(userId)){
        //   post.downvoted_by.push(userId);
        // }
        // if(post.upvoted_by.includes(userId)){
        //   post.upvote_count -=1;
        //   post.upvoted_by = post.upvoted_by.filter(v=> v != userId)
        // }
        return {...prev,
          'downvote_count': prev.downvote_count + 1,
          'downvoted_by': !prev.downvoted_by.includes(userId) ? [...prev.downvoted_by, userId] : [...prev.downvoted_by],
          'upvoted_by': prev.upvoted_by.includes(userId) ? prev.upvoted_by.filter(v=> v != userId) : [...prev.upvoted_by],
          'upvote_count': prev.upvoted_by.includes(userId) ? prev.upvote_count - 1 : prev.upvote_count
        }
      }

})
}

// called on postDowvoteRemoved event
function onPostDownvoteRemoved(likerId,postId){
  let userId = parseInt(likerId);
  if(post_id != postId) return;
      // if(loggedInUser.id == likerId){
      //   if(post.is_downvoted){
      //     post.is_downvoted = false;
      //     post.downvote_count = Math.max(0,post.downvote_count - 1);
      //   }
      // }else{
      //   post.downvote_count = Math.max(0,post.downvote_count - 1);
      //   if(post.downvoted_by.includes(userId)){
      //     post.downvoted_by = post.downvoted_by.filter(v=> v != userId)
      //   }
      // }
      // setPost({...post});

setPost(prev => {
  if(loggedInUser.id == likerId){
        if(prev.is_downvoted){
          // prev.is_downvoted = false;
          // prev.downvote_count = Math.max(0,prev.downvote_count - 1);
          return { ...prev,
            'is_downvoted': false,
            'downvote_count': Math.max(0,prev.downvote_count - 1)
          }
        }
      }else{
        // prev.downvote_count = Math.max(0,prev.downvote_count - 1);
        // if(prev.downvoted_by.includes(userId)){
        //   prev.downvoted_by = prev.downvoted_by.filter(v=> v != userId)
        // }
        return {...prev,
          'downvote_count':Math.max(0,prev.downvote_count - 1),
          'downvoted_by': prev.downvoted_by.includes(userId) ? prev.downvoted_by.filter(v=> v != userId) : [...prev.downvoted_by]
        }
      }
})
}


// called on CommentLiked event
function onCommentLiked(likerId,commentId, postId){
if(post_id != postId) return;
console.log('when comment liked',comments);
// const mcomments = comments.map((p)=> {
//   if(p.id == commentId){
//     if(loggedInUser.id == likerId){
//       if(!p.is_liked){
//         p.is_liked = true;
//         p.likes_count +=1;
//       }
//     }else{
//       p.likes_count +=1;
//     }
//     return p;
//   }else {
//     return p;
//   }
// });

// setComments([...mcomments]);
setComments(prev =>{
  const mcomments = prev.map((p)=> {
  console.log('Previous comments:',prev);
if(p.id == commentId){
  if(loggedInUser.id == likerId){
    if(!p.is_liked){
      p = {...p, 'is_liked':true, 'likes_count': p.likes_count +1 }
    }
  }else{
    // p.likes_count +=1;
    p = {...p, 'likes_count': p.likes_count +1 }
  }
  return p;
}else {
  return p;
}
});
return mcomments;
});

}

// called on CommentUnliked event
function onCommentUnliked(likerId,commentId, postId){
  if(post_id != postId) return;
//   const mcomments = comments.map((p)=> {
//     if(p.id == commentId){
//       if(loggedInUser.id == likerId){
//         if(p.is_liked){
//           p.is_liked = false;
//           p.likes_count = Math.max(0,p.likes_count - 1);
//         }
//       }else{
//         p.likes_count = Math.max(0,p.likes_count - 1);
//       }
//       return p;
//     }else {
//       return p;
//     }
//   });
// setComments([...mcomments]);
setComments(prev => {
  const mcomments = prev.map((p)=> {
  if(p.id == commentId){
    if(loggedInUser.id == likerId){
      if(p.is_liked){
        // p.is_liked = false;
        // p.likes_count = Math.max(0,p.likes_count - 1);
        p = {...p, 'is_liked':false, 'likes_count': Math.max(0,p.likes_count - 1) }
      }
    }else{
      // p.likes_count = Math.max(0,p.likes_count - 1);
      p = {...p, 'likes_count': Math.max(0,p.likes_count - 1) }
    }
    return p;
  }else {
    return p;
  }
});
return mcomments;
})
}

// called on CommentAgreed event
function onCommentAgreed(likerId,commentId, postId){
  if(post_id != postId) return;
  let userId = parseInt(likerId);
  // const mcomments = comments.map((p)=> {
  //   if(p.id == commentId){
  //     if(loggedInUser.id == likerId){
  //       if(!p.is_agreed){
  //         p.is_agreed = true;
  //         p.agrees_count +=1;
  //       }
  //       if(p.is_disagreed){
  //         p.is_disagreed = false;
  //         p.disagree_count = Math.max(0,p.disagree_count - 1);
  //       }
  //     }else{
  //       p.agrees_count +=1;
  //       if(!p.agreed_by.includes(userId)){
  //         p.agreed_by.push(userId);
  //       }
  //       if(p.disagreed_by.includes(userId)){
  //         p.disagrees_count -=1;
  //         p.disagreed_by = p.disagreed_by.filter(v=> v != userId)
          
  //       }
  //     }
  //     return p;
  //   }else {
  //     return p;
  //   }
  // });

// setComments([...mcomments]);
setComments(prev => {
    const mcomments = prev.map((p)=> {
    if(p.id == commentId){
      if(loggedInUser.id == likerId){
        // if(!p.is_agreed){
        //   p.is_agreed = true;
        //   p.agrees_count +=1;
        // }
        // if(p.is_disagreed){
        //   p.is_disagreed = false;
        //   p.disagree_count = Math.max(0,p.disagree_count - 1);
        // }
        return {...p,
          'is_agreed':!p.is_agreed ? true : p.is_agreed,
          'agrees_count': !p.is_agreed ? p.agrees_count + 1 : p.agrees_count,
          'is_disagreed': p.is_disagreed ? false : p.is_disagreed,
          'disagree_count': p.is_disagreed ? Math.max(0,p.disagree_count - 1) : p.disagree_count
        }
      }else{
        // p.agrees_count +=1;
        // if(!p.agreed_by.includes(userId)){
        //   p.agreed_by.push(userId);
        // }
        // if(p.disagreed_by.includes(userId)){
        //   p.disagrees_count -=1;
        //   p.disagreed_by = p.disagreed_by.filter(v=> v != userId)
          
        // }
        return {...p,
          'agrees_count': p.agrees_count + 1,
          'agreed_by': !p.agreed_by.includes(userId) ? [...p.agreed_by, userId] : [...p.agreed_by],
          'disagree_count': p.disagreed_by.includes(userId) ? p.disagree_count - 1 : p.disagree_count,
          'disagreed_by': p.disagreed_by.includes(userId) ? p.disagreed_by.filter(v=> v != userId) : [...p.disagreed_by]
        }
      }
    }else {
      return p;
    }
  });
  return mcomments
})
}

// called on CommentAgreeRemoved event
function onCommentAgreeRemoved(likerId,commentId, postId){
  if(post_id != postId) return;
  let userId = parseInt(likerId);
  // const mcomments = comments.map((p)=> {
  //   if(p.id == commentId){
  //     if(loggedInUser.id == likerId){
  //       if(p.is_agreed){
  //         p.is_agreed = false;
  //         p.agrees_count = Math.max(0,p.agrees_count - 1);
  //       }
  //     }else{
  //       p.agrees_count = Math.max(0,p.agrees_count - 1);
  //       if(p.agreed_by.includes(userId)){
  //         p.agreed_by = p.agreed_by.filter(v=> v != userId)
  //       }

  //     }
  //     return p;
  //   }else {
  //     return p;
  //   }
  // });
// setComments([...mcomments]);

setComments(prev => {
  const mcomments = prev.map((p)=> {
  if(p.id == commentId){
    if(loggedInUser.id == likerId){
      if(p.is_agreed){
        // p.is_agreed = false;
        // p.agrees_count = Math.max(0,p.agrees_count - 1);
        p = {...p, 
          'is_agreed': p.is_agreed ? false : p.is_agreed, 
          'agrees_count': p.is_agreed ? Math.max(0,p.agrees_count - 1) : p.is_agrees_count
        }
      }
    }else{
      // p.agrees_count = Math.max(0,p.agrees_count - 1);
      // if(p.agreed_by.includes(userId)){
      //   p.agreed_by = p.agreed_by.filter(v=> v != userId)
      // }
      p = { ...p,
        'agrees_count': Math.max(0,p.agrees_count - 1),
        'agreed_by':p.agreed_by.includes(userId) ?  p.agreed_by.filter(v=> v != userId) : [...p.agreed_by]
      }

    }
    return p;
  }else {
    return p;
  }
});
return mcomments;
})
}

// called on postDisagreed event
function onCommentDisagreed(likerId,commentId, postId){
  if(post_id != postId) return;
   let userId = parseInt(likerId);
//   const mcomments = comments.map((p)=> {
//     if(p.id == commentId){
//       if(loggedInUser.id == likerId){
//         if(!p.is_disagreed){
//           p.is_disagreed = true;
//           p.disagree_count +=1;
//         }
//         if(p.is_agreed){
//           p.is_agreed = false;
//           p.agrees_count = Math.max(0,p.agrees_count - 1);
//         }
//       }else{
//         p.disagree_count +=1;
//          if(!p.disagreed_by.includes(userId)){
//           p.disagreed_by.push(userId);
//         }
//         if(p.agreed_by.includes(userId)){
//           p.agrees_count -=1;
//           p.agreed_by = p.agreed_by.filter(v=> v != userId)
//         }
//       }
//       return p;
//     }else {
//       return p;
//     }
//   });
// setComments([...mcomments]);
setComments(prev => {
  const mcomments = prev.map((p)=> {
    if(p.id == commentId){
      if(loggedInUser.id == likerId){
        // if(!p.is_disagreed){
        //   p.is_disagreed = true;
        //   p.disagree_count +=1;
        // }
        // if(p.is_agreed){
        //   // p.is_agreed = false;
        //   // p.agrees_count = Math.max(0,p.agrees_count - 1);
        //   p = {...p, 'is_agreed':false, 'agrees_count': Math.max(0,p.agrees_count - 1)}
        // }
        p = {...p,
          'is_disagreed': !p.is_disagreed ? true : p.is_diagreed,
          'disagree_count': !p.is_disagreed ? p.disagree_count + 1 : p.diagree_count,
          'is_agree': p.is_agreed ? false : p.is_agreed,
          'agrees_count': p.is_agreed ? Math.max(0,p.agrees_count - 1) : p.agrees_count

        }
        
      }else{
        // p.disagree_count +=1;
        //  if(!p.disagreed_by.includes(userId)){
        //   p.disagreed_by.push(userId);
        // }
        // if(p.agreed_by.includes(userId)){
        //   p.agrees_count -=1;
        //   p.agreed_by = p.agreed_by.filter(v=> v != userId)
        // }

        p = {...p,
          'disagree_count': p.disagree_count + 1,
          'disagreed_by': !p.disagreed_by.includes(userId) ? [...p.disagreed_by, userId] : p.disagreed_by,
          'agreed_by': p.agreed_by.includes(userId) ? p.agreed_by.filter(v=> v != userId) : p.agreed_by,
          'agrees_count': p.agreed_by.includes(userId) ? p.agrees_count - 1 : p.agrees_count
        }
      }
      return p;
    }else {
      return p;
    }
  });
  return mcomments;
});
}

// called on CommentDisagreeRemoved event
function onCommentDisagreeRemoved(likerId,commentId, postId){
  if(post_id != postId) return;
  let userId = parseInt(likerId);
//   const mcomments = comments.map((p)=> {
//     if(p.id == commentId){
//       if(loggedInUser.id == likerId){
//         if(p.is_disagreed){
//           p.is_disagreed = false;
//           p.disagree_count = Math.max(0,p.disagree_count - 1);
//         }
//       }else{
//         p.disagree_count = Math.max(0,p.disagree_count - 1);
//         if(p.disagreed_by.includes(userId)){
//           p.disagreed_by = p.disagreed_by.filter(v=> v != userId)
//         }
//       }
//       return p;
//     }else {
//       return p;
//     }
//   });
// setComments([...mcomments]);

setComments(prev => {
    const mcomments = prev.map((p)=> {
    if(p.id == commentId){
      if(loggedInUser.id == likerId){
        if(p.is_disagreed){
          // p.is_disagreed = false;
          // p.disagree_count = Math.max(0,p.disagree_count - 1);
          p = {...p, 
             'is_disagreed': false,
             'disagree_count': Math.max(0,p.disagree_count - 1)
          }
        }
      }else{
        // p.disagree_count = Math.max(0,p.disagree_count - 1);
        // if(p.disagreed_by.includes(userId)){
        //   p.disagreed_by = p.disagreed_by.filter(v=> v != userId)
        // }
        p = {...p, 
          'disagree_count': Math.max(0,p.disagree_count - 1),
          'disagreed_by': p.disagreed_by.includes(userId) ? p.disagreed_by.filter(v=> v != userId) : [...p.disagreed_by]
        }
      }
      return p;
    }else {
      return p;
    }
  });
  return mcomments;
});
}

  s.on("connect", () => {
    console.log("Socket connected:", s.id);
  })

  // Handle new real-time comments
  // s.on("NewComment", ({comment,postId}) => {
    //   // Merge and dedupe by id using Map
    //   if(post_id == postId){
    //     console.log("Comments-state",comments);
    //   let newArray = [...new Map([...comments, comment].map(obj => [obj.id, obj])).values()];
    //   //sort newArray
    //   newArray.sort((a,b) => parseInt(b.id) - parseInt(a.id) );
    //   console.log("On new comment-1",newArray);
    //   // if length of new array > maxLength all then truncate
    //   // the excess from the start of the array
    //   if(newArray.length > maxLength){
    //     let excess = newArray.length - maxLength;
    //     newArray.splice(-1 * excess);
    //   }
    //   setComments(newArray);
    //   setLastCommentId(newArray[0].id);
    //   setTimeout(()=>console.log("set-timeout-comments",comments),10000);
    // // setPosts((prev) => [post, ...prev]);
    // // lastSeenRef.current = post.createdAt;
    // console.log("On new comment-2", newArray);
    
    // }

  s.on("NewComment", ({ comment, postId }) => {
  if (post_id != postId) return;
  setComments(prev => {
    let newArray = [...new Map([...prev, comment].map(obj => [obj.id, obj])).values()];
    newArray.sort((a, b) => parseInt(b.id) - parseInt(a.id));
    if (newArray.length > maxLength) newArray.splice(-1 * (newArray.length - maxLength));
    return newArray;
  });
});

  // });

   // On Comment Liked
   s.on("CommentLiked", ({likerId, commentId, postId}) => {
    console.log('Comment Like event...', likerId, commentId, postId);
    onCommentLiked(likerId, commentId, postId);
//     if(post_id != postId) return;
//     setComments(prev =>{
//       const mcomments = prev.map((p)=> {
//     if(p.id == commentId){
//       if(loggedInUser.id == likerId){
//         if(!p.is_liked){
//           // p.is_liked = true;
//           // p.likes_count +=1;
//           p = {...p, is_liked:true, 'likes_count': p.likes_count +1 }
//         }
//       }else{
//         // p.likes_count +=1;
//         p = {...p, 'likes_count': p.likes_count +1 }
//       }
//       return p;
//     }else {
//       return p;
//     }
//   });
//   return mcomments;
// });


});

// On Comment Liked
s.on("CommentUnliked", ({likerId, commentId, postId}) => {
  console.log('Comment Unlike event...', likerId, commentId, postId);
  if(post_id != postId) return;
  onCommentUnliked(likerId, commentId, postId);
  // setComments(prev =>{
  //   const mcomments = comments.map((p)=> {
  //   if(p.id == commentId){
  //     if(loggedInUser.id == likerId){
  //       if(p.is_liked){
  //         // p.is_liked = false;
  //         // p.likes_count = Math.max(0,p.likes_count - 1);
  //         p = {...p, is_liked:false, 'likes_count': Math.max(0,p.likes_count - 1) }
  //       }
  //     }else{
  //       // p.likes_count = Math.max(0,p.likes_count - 1);
  //       p = {...p, 'likes_count': Math.max(0,p.likes_count - 1) }
  //     }
  //     return p;
  //   }else {
  //     return p;
  //   }
  // })
  // return mcomments;
  // })
});

// On Comment Agreed
s.on("CommentAgreed", ({likerId, commentId, postId}) => {
  console.log('Comment Agreed event...', likerId, commentId, postId);
  onCommentAgreed(likerId, commentId, postId);
});

// On Comment Agree Removed
s.on("CommentAgreeRemoved", ({likerId, commentId, postId}) => {
  console.log('Comment Agree Removed event...', likerId, commentId, postId);
  onCommentAgreeRemoved(likerId, commentId, postId);
});

// On Comment Disagreed
s.on("CommentDisagreed", ({likerId, commentId, postId}) => {
  console.log('Comment Disagreed event...', likerId, commentId, postId);
  onCommentDisagreed(likerId, commentId, postId);
});

// On Comment Disagree Removed
s.on("CommentDisagreeRemoved", ({likerId, commentId, postId}) => {
  console.log('Comment Disagree Removed event...', likerId, commentId, postId);
  onCommentDisagreeRemoved(likerId, commentId, postId);
});

   // On Post Liked
   s.on("PostLiked", ({likerId, postId}) => {
    console.log('Post Like event...', likerId, postId);
    onPostLiked(likerId, postId);
});

// On Post Liked
s.on("PostUnliked", ({likerId, postId}) => {
  console.log('Post Unlike event...', likerId, postId);
  onPostUnliked(likerId, postId);
});

// On Post Upvoted
s.on("PostUpvoted", ({likerId, postId}) => {
  console.log('Post Upvoted event...', likerId, postId);
  onPostUpvoted(likerId, postId);
});

// On Post Upvote Removed
s.on("PostUpvoteRemoved", ({likerId, postId}) => {
  console.log('Post Upvote Removed event...', likerId, postId);
  onPostUpvoteRemoved(likerId, postId);
});

// On Post Downvoted
s.on("PostDownvoted", ({likerId, postId}) => {
  console.log('Post Downvoted event...', likerId, postId);
  onPostDownvoted(likerId, postId);
});

// On Post Downvote Removed
s.on("PostDownvoteRemoved", ({likerId, postId}) => {
  console.log('Post Downvote Removed event...', likerId, postId);
  onPostDownvoteRemoved(likerId, postId);
});

  return () => {
    s.disconnect();
  };
}, [ready]);


// if (loadingPost) return <p>Loading...</p>;

  return ( 
    <>
      <div className='review_post_containder'>
       { post && <FullPost data={post} /> }
        { isAuthenticated && 
        <EditorProvider slotAfter={<EditorHandler post_id={post_id} setComments={setComments} comments={comments}/>} extensions={extensions} content={content} editorContainerProps = {{className:styles.tip_tap_reply}}>
        </EditorProvider>
        }
        <div className={styles.comments_container}>
          {
            comments.length > 0 && comments.map((comment) => <Comment key={comment.id} data={comment} setComments={setComments} comments={comments}/>)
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