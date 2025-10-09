// import Tiptap from '../Tiptap.tsx'
import Post from './Post.js'
import usePostStore from '../stores/PostStore';
import {AppContext} from './Layout.js'
import { useEffect,useState, useRef,useCallback} from 'react'
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import io from "socket.io-client";
const Main = () => {
  const navigate = useNavigate();
  const {isAuthenticated,setIsAuthenticated,token,user:loggedInUser} = usePostStore();
  const [lastPostId,setLastPostId] = useState(0);//this is the id of the earliest post downloaded so far
  // const {posts, setPosts} = usePostStore();
  const loaderRef = useRef(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadMore, setLoadMore] = useState(false);
  const [maxLength, setMaxLength] = useState(100);// maxLength of the posts array

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [ready, setReady] = useState(false); // Have posts been successfully loaded
  const socketRef = useRef(null); 
  const retryCountRef = useRef(0); // Counter for calculating when a retry should occur
  const retryTimeoutRef = useRef(null); // Scheduled retry when error occurs
  const lastSeenRef = useRef(null); // Date when lastest post seen was created

  const handleObserver = useCallback((entries) => {
    const target = entries[0];
    console.log("Calling intersection observer:",loadMore,hasMore);
    if (target.isIntersecting && hasMore ) {
      //Load more post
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

  // Re-direct to login if not authenticated
  useEffect(() => {
    if(!isAuthenticated){
      navigate('/accounts/login');
    }
  },[isAuthenticated,navigate])

  

  //load more posts
  //Load posts with retry/backoff
  // call the function to get the posts
  useEffect(()=>{
    console.log("Calling this use effect....");
    let cancelled = false;
    async function loadPosts() {
      try {
        const url = 'http://localhost:3000/posts/list';
        const config = {
          params:{
          lastId:lastPostId
        }, 
        headers:{
          'Authorization': `Bearer ${token}`
        }
      }
        const response = await axios.get(url, config);
        let newPosts = response.data.posts;
        console.log("use effect not cancelled yet...");
        // if (!cancelled) {
          console.log('Is useffect hook cancelled');
          if(newPosts.length > 0){
          // Merge and dedupe by id using Map
        let newArray = [...new Map([...posts, ...newPosts].map(obj => [obj.id, obj])).values()];
        //sort newArray
        newArray.sort((a,b) => parseInt(b.id) - parseInt(a.id) );
        
        // if length of new array > maxLength all then truncate
        // the excess from the start of the array
        if(newArray.length > maxLength){
          let excess = newArray.length - maxLength;
          newArray.splice(0,excess);
        }
        setPosts(newArray);
      //update the lastPostId
        let id = newArray.at(-1).id;
        setLastPostId(id);
        setHasMore(true);
        lastSeenRef.current = newArray[0].created_at;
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
          console.error("Failed to load posts:", err.message);
          setError("Failed to load posts, retrying...");
          setLoading(false);
  
          const retryDelay = Math.min(30000, 1000 * 2 ** retryCountRef.current);
          retryCountRef.current += 1;
  
          retryTimeoutRef.current = setTimeout(() => {
            setLoading(true);
            loadPosts();
          }, retryDelay);
        // }
      }
  }
   
    if(hasMore && loadMore){
      console.log('Loading posts....',loadMore,hasMore);
      loadPosts();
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
  const mposts = posts.map((p)=> {
    if(p.id == postId){
      if(loggedInUser.id == likerId){
        if(!p.is_liked){
          p.is_liked = true;
          p.likes_count +=1;
        }
      }else{
        p.likes_count +=1;
      }
      return p;
    }else {
      return p;
    }
  });
setPosts([...mposts]);
}

// called on post Unliked event
function onPostUnliked(likerId,postId){
  const mposts = posts.map((p)=> {
    if(p.id == postId){
      if(loggedInUser.id == likerId){
        if(p.is_liked){
          p.is_liked = false;
          p.likes_count = Math.max(0,p.likes_count - 1);
        }
      }else{
        p.likes_count = Math.max(0,p.likes_count - 1);
      }
      return p;
    }else {
      return p;
    }
  });
setPosts([...mposts]);
}

// called on postUpvoted event
function onPostUpvoted(likerId,postId){
  let userId = parseInt(likerId);
  const mposts = posts.map((p)=> {
    if(p.id == postId){
      if(loggedInUser.id == likerId){
        if(!p.is_upvoted){
          p.is_upvoted = true;
          p.upvote_count +=1;
        }
        if(p.is_downvoted){
          p.is_downvoted = false;
          p.downvote_count = Math.max(0,p.downvote_count - 1);
        }
      }else{
        p.upvote_count +=1;
        if(!p.upvoted_by.includes(userId)){
          p.upvoted_by.push(userId);
        }
        if(p.downvoted_by.includes(userId)){
          p.downvote_count -=1;
          p.downvoted_by = p.downvoted_by.filter(v=> v != userId)
          
        }
      }
      return p;
    }else {
      return p;
    }
  });
setPosts([...mposts]);
}

// called on PostUpvoteRemoved event
function onPostUpvoteRemoved(likerId,postId){
  let userId = parseInt(likerId);
  const mposts = posts.map((p)=> {
    if(p.id == postId){
      if(loggedInUser.id == likerId){
        if(p.is_upvoted){
          p.is_upvoted = false;
          p.upvote_count = Math.max(0,p.upvote_count - 1);
        }
      }else{
        p.upvote_count = Math.max(0,p.upvote_count - 1);
        if(p.upvoted_by.includes(userId)){
          p.upvoted_by = p.upvoted_by.filter(v=> v != userId)
        }

      }
      return p;
    }else {
      return p;
    }
  });
setPosts([...mposts]);
}

// called on postDowvoted event
function onPostDownvoted(likerId,postId){
   let userId = parseInt(likerId);
  const mposts = posts.map((p)=> {
    if(p.id == postId){
      if(loggedInUser.id == likerId){
        if(!p.is_downvoted){
          p.is_downvoted = true;
          p.downvote_count +=1;
        }
        if(p.is_upvoted){
          p.is_upvoted = false;
          p.upvote_count = Math.max(0,p.upvote_count - 1);
        }
      }else{
        p.downvote_count +=1;
         if(!p.downvoted_by.includes(userId)){
          p.downvoted_by.push(userId);
        }
        if(p.upvoted_by.includes(userId)){
          p.upvote_count -=1;
          p.upvoted_by = p.upvoted_by.filter(v=> v != userId)
        }
      }
      return p;
    }else {
      return p;
    }
  });
setPosts([...mposts]);
}

// called on postDowvoteRemoved event
function onPostDownvoteRemoved(likerId,postId){
  let userId = parseInt(likerId);
  const mposts = posts.map((p)=> {
    if(p.id == postId){
      if(loggedInUser.id == likerId){
        if(p.is_downvoted){
          p.is_downvoted = false;
          p.downvote_count = Math.max(0,p.downvote_count - 1);
        }
      }else{
        p.downvote_count = Math.max(0,p.downvote_count - 1);
        if(p.downvoted_by.includes(userId)){
          p.downvoted_by = p.downvoted_by.filter(v=> v != userId)
        }
      }
      return p;
    }else {
      return p;
    }
  });
setPosts([...mposts]);
}


  s.on("connect", () => {
    console.log("Socket connected:", s.id);

    //  Ask server for missed posts
    s.emit("catchUp", { since: lastSeenRef.current }, (missedPosts) => {
      if (missedPosts.length > 0) {
        setPosts((prev) => [...missedPosts, ...prev]);
        lastSeenRef.current = missedPosts[0].createdAt;
      }
    });
  });

  // Handle new real-time posts
  s.on("newPost", (post) => {
      // Merge and dedupe by id using Map
      let newArray = [...new Map([...posts, post].map(obj => [obj.id, obj])).values()];
      //sort newArray
      newArray.sort((a,b) => parseInt(b.id) - parseInt(a.id) );
      
      // if length of new array > maxLength all then truncate
      // the excess from the start of the array
      if(newArray.length > maxLength){
        let excess = newArray.length - maxLength;
        newArray.splice(-1 * excess);
      }
      console.log("original posts",posts)
      setTimeout(()=>console.log("Posts after adition:",posts),10000);
      setPosts(newArray);
      setLastPostId(newArray[0].id);
      setTimeout(()=>console.log("Posts after adition:",posts),10000);
    // setPosts((prev) => [post, ...prev]);
    // lastSeenRef.current = post.createdAt;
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


  return ( 
    <>
      <div className='posts'>
        {
          posts.map((post) => <Post key={post.id} data={post} setPosts={setPosts} posts={posts}/>)
        }
        <div ref={loaderRef}>Loading more...</div>
        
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

export default Main;

