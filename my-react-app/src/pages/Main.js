// import Tiptap from '../Tiptap.tsx'
import Post from './Post.js'
import usePostStore from '../stores/PostStore';
import {AppContext} from './Layout.js'
import { useEffect,useState, useRef,useCallback} from 'react'
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
const Main = () => {
  const navigate = useNavigate();
  const {isAuthenticated,setIsAuthenticated} = usePostStore();
  const [lastPostId,setLastPostId] = useState(0);//this is the id of the earliest post downloaded so far
  const {posts, setPosts} = usePostStore();
  const loaderRef = useRef(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadMore, setLoadMore] = useState(false);
  const [maxLength, setMaxLength] = useState(100);// maxLength of the posts array

  const handleObserver = useCallback((entries) => {
    const target = entries[0];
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
  // call the function to get the posts
  useEffect(()=>{
     //function to get posts
  async function getPosts(){
    console.log('Get new posts with id: ',lastPostId);
    const url = 'http://localhost:3000/posts/list';
    try{
      const response = await axios.get(url, {params:{
        lastId:lastPostId
      }});
      let newPosts = response.data.posts;
      if(newPosts.length > 0){
        let newArray = posts.concat(newPosts);
        //sort newArray
        newArray.sort((a,b) => b-a);
        // if length of new array > maxLength all then truncate
        // the excess from the start of the array
        if(newArray.length > maxLength){
          let excess = newArray.length - maxLength;
          newArray.splice(0,excess);
        }
        setPosts(newArray);
      //update the lastPostId
        let id = newPosts.at(-1).id;
        console.log(id);
        console.log(newPosts.at(-1));
        setLastPostId(id);
      }else{
        setHasMore(false);
      }
      
      console.log(response.data);
    }catch(error){
      console.log("An error occurred");
      console.log(error);
    }
  };
    if(hasMore && loadMore){
      getPosts();
      setLoadMore(false);
    }
    
  },[loadMore]);

  return ( 
    <>
      <div className='posts'>
        {
          posts.map((post) => <Post key={post.id} data={post}/>)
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

