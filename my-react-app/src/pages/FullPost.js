import styles from '../css/Post.module.css';
import usePostStore from '../stores/PostStore';
import {AppContext} from './Layout'
import {useContext} from 'react'
// import tiptapToHTML from '../helpers/TiptapParser'
import tiptapToHTML  from '../helpers/TiptapParser';
import parse from 'html-react-parser';
import {Link} from 'react-router-dom';
import {useNavigate} from 'react-router-dom';
import Dropdown from './Dropdown';
import TimeSincePost from './TimeSincePost';
import { useEffect, useState, useRef } from "react";
import classNames from "classnames";
import axios from 'axios';
import io from "socket.io-client";


const FullPost = ({data}) => {
const token = usePostStore((state)=> state.token);// login token
const isAuthenticated = usePostStore((state)=> state.isAuthenticated);
const [post, setPost] = useState(data);

const isLiking = useRef(false); // is a Like add/remove in process
const isUpvoting = useRef(false); // is Upvote add/remove in process
const isDownvoting = useRef(false); // is Downvote add/remove in process

const {updateShowLoginPage ,updateShowSignupPage} = useContext(AppContext);

const navigate = useNavigate();
const handleClickPost = (e)=>{
    e.preventDefault();
    const url =  '/post/rwl';
    const params = new URLSearchParams();
    params.set('jw',data.id);
    //navigate to that particular post
    navigate(`/post/rwl?${params.toString()}`)
}

  // Handle click on the container div (except when clicking inner links)
  const onClick = (e) => {
    // If the click target is an <a> (or inside an <a>), do nothing (let <a> handle)
    if (e.target.closest('a')) {
      return;
    }
    const url =  '/post/rwl';
    const params = new URLSearchParams();
    params.set('jw',data.id);
    //navigate to that particular post
    navigate(`/post/rwl?${params.toString()}`, {state : data})
  };

   // Handle click on Comment link
  const onComment = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if(!isAuthenticated){
        // redirect to login
      return navigate('/accounts/login')
    }
    const url =  '/post/rwl';
    const params = new URLSearchParams();
    params.set('jw',data.id);
    //navigate to that particular post
    navigate(`/post/rwl?${params.toString()}`, {state : data})
  };

  // Add Like
  const handleAddLike = async(e)=>{
    post.likes_count += 1;
    post.is_liked = true;
    setPost({...post});
    // setPosts([...posts]);
    
    // send update request to server
    try {
        const url = 'http://localhost:3000/api/post/like';
        const body = {
            post_id: post.id
        };
        const config = {
            headers:{
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        }
        const resp = await axios.post(url,body,config);
        console.log(resp.data);
    }catch(error){
        console.error("Error liking post: ",data.id," : ",error.response?.data || error.message);
        //Reverse the changes
        post.likes_count -= 1;
        post.is_liked = false;
        // setPosts([...posts]);
        setPost({...post});
    }finally{
        isLiking.current = false;
    }
  }
 
  // Remove Like
  const handleRemoveLike = async(e)=>{
        post.likes_count -= 1;
        post.is_liked = false;
        setPost({...post});
        // setPosts([...posts]);
    
    // send update request to server
    try {
        const url = 'http://localhost:3000/api/post/unlike';
        const body = {
            post_id: post.id
        };
        const config = {
            headers:{
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        }
        const resp = await axios.post(url,body,config);
        console.log(resp.data);
    }catch(error){
        console.error("Error Removing like on post: ",data.id," : ",error.response?.data || error.message);
        //Reverse the changes
        post.likes_count += 1;
        post.is_liked = true;
        // setPosts([...posts]);
    }finally{
        isLiking.current = false;
    }
  }

  // toggle Like
  const toggleLike = (e)=>{
    e.preventDefault();
    e.stopPropagation();
    if(!isAuthenticated){
        // redirect to login
      return navigate('/accounts/login')
    }
    if(isLiking.current === true) return;
    // if the user is not logged in then re-direct to login
    // navigate('/login');
    if(post.is_liked){
        handleRemoveLike();
    }else{
        handleAddLike();
    }   
  }

  const handleAddUpvote = async ()=>{
    //remove the downvote
    let downvoteExists = false;
    if(post.is_downvoted){
        downvoteExists = true;
    }
    if(downvoteExists && post.downvote_count > 0){
        post.downvote_count -= 1;
        post.is_downvoted = false;
    }
    post.upvote_count += 1;
    post.is_upvoted = true;
    setPost({...post});
    // setPosts([...posts])
    // send update request to server
    try {
        const url = 'http://localhost:3000/api/post/upvote/add';
        const body = {
            post_id: post.id
        };
        const config = {
            headers:{
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        }
        const resp = await axios.post(url,body,config);
        console.log(resp.data);
    }catch(error){
        console.error("Error upvoting post: ",data.id," : ",error.response?.data || error.message);
        //Reverse the changes
        post.upvote_count -= 1;
        post.is_upvoted = false;

        if(downvoteExists){
            post.downvote_count += 1;
            post.is_downvoted = true;
        }
        // setPosts([...posts]);
        setPost({...post});
    }finally{
        isUpvoting.current = false;
    }
  }

  // Undo upvote
  const handleRemoveUpvote = async ()=>{
    post.upvote_count -= 1;
    post.is_upvoted = false;
    // setPosts([...posts]);
    setPost({...post});
    // send update request to server
    try {
        const url = 'http://localhost:3000/api/post/upvote/remove';
        const body = {
            post_id: post.id
        };
        const config = {
            headers:{
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        }
        const resp = await axios.post(url,body,config);
        console.log(resp.data);
    }catch(error){
        console.error("Error Removing downvote: ",data.id," : ",error.response?.data || error.message);
        //Reverse the changes
        post.upvote_count += 1;
        post.is_upvoted = true;
        // setPosts([...posts]);
    }finally{
        isUpvoting.current = false;
    }

  }

const handleAddDownvote = async ()=>{
    //remove the upvotevote
    let upvoteExists = false;
    if(post.is_upvoted){
        upvoteExists = true;
    }
    if(upvoteExists && data.upvote_count > 0){
        post.upvote_count -= 1;
        post.is_upvoted = false;
    }
    // setDownvoteCount(downvoteCount + 1);
    post.downvote_count += 1;
    post.is_downvoted = true;
    
    // setPosts([...posts]);
    setPost({...post});
    // send update request to server
    try {
        const url = 'http://localhost:3000/api/post/downvote/add';
        const body = {
            post_id: data.id
        };
        const config = {
            headers:{
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        }
        const resp = await axios.post(url,body,config);
        console.log(resp.data);
    }catch(error){
        console.error("Error upvoting post: ",data.id," : ",error.response?.data || error.message);
        //Reverse the changes
        post.downvote_count -= 1;
        post.is_downvoted = false;
        if(upvoteExists){
            post.upvote_count += 1;
            post.is_upvoted = true;
        }
        // setPosts([...posts]);
    }finally{
        isDownvoting.current = false;
    }
  }

  // Undo upvote
  const handleRemoveDownvote = async ()=>{
    post.downvote_count -= 1;
    post.is_downvoted = false;
    // setPosts([...posts]);
    // send update request to server
    try {
        const url = 'http://localhost:3000/api/post/downvote/remove';
        const body = {
            post_id: data.id
        };
        const config = {
            headers:{
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        }
        const resp = await axios.post(url,body,config);
        console.log(resp.data);
    }catch(error){
        console.error("Error Removing downvote: ",data.id," : ",error.response?.data || error.message);
        //Reverse the changes
        post.downvote_count += 1;
        post.is_downvoted = true;
        // setPosts([...posts]);
        setPost({...post});
    }finally{
        isDownvoting.current = false;
    }

  }

  // toggle upvote
const toggleUpvote = (e)=>{
    e.preventDefault();
    e.stopPropagation();
    if(!isAuthenticated){
        // redirect to login
      return navigate('/accounts/login')
    }
    if(isUpvoting.current === true || isDownvoting.current === true) return;
    // if the user is not logged in then re-direct to login
    // navigate('/login');

     if(post.is_upvoted){//then user is removing the upvote 
        handleRemoveUpvote();
     }else{
        // user is adding an upvote
        handleAddUpvote();
     }
   }

const toggleDownvote = (e)=>{
    e.preventDefault();
    e.stopPropagation();
    if(!isAuthenticated){
        // redirect to login
      return navigate('/accounts/login')
    }
    if(isUpvoting.current === true || isDownvoting.current === true) return;
    // if the user is not logged in then re-direct to login
    // navigate('/login');

     if(post.is_downvoted){//then user is removing the Downvote 
        handleRemoveDownvote();
     }else{
        // user is adding a Downvote
        handleAddDownvote();
     }
   }

   const likesCount = ()=>{
    if(post.is_liked && post.likes_count > 0){
        return post.likes_count - 1;
    }else{
        return post.likes_count;
    }
   }

   const upvoteCount = ()=>{
    if(post.is_upvoted && post.upvote_count > 0){
        return post.upvote_count - 1;
    }else{
        return post.upvote_count;
    }
   }

   const downvoteCount = ()=>{
    if(post.is_downvoted && post.downvote_count > 0){
        return post.downvote_count - 1;
    }else{
        return post.downvote_count;
    }
   }
    return ( 
     <div className="post-container" onClick={onClick}>
        <div className="post-photo" style={{ backgroundColor: data.badge_code ? data.badge_code:'#ff5733'}}>
            {data?.full_name?.charAt(0) || '@'}
        </div>
        <div className="post-main">
            <div className="post-header">
                <div className="profile-name">{data?.full_name}</div>
                <div className="post-time">
                    <TimeSincePost postDate={data.created_at}/>
                </div>
                 <div className="post-menu"><Dropdown values={['edit','reply','delete','share']}/></div>
                
            </div>

            <div className="post-title">
                {data.content.title}

            </div>
                <div className="post-content"  role="link" tabIndex={0} style={{color:'rgb(51, 61, 66)'}}>
                
                {
                // parse(tiptapToHTML(data?.content?.doc))
                parse(tiptapToHTML(data?.content?.doc))
                }
            </div>
          
            

            <div className="post-metrics">
                <div className="p-comment">
                    <a className={styles.a_comment} onClick={onComment}>
                        <span><i className="ri-chat-1-line"></i></span>
                        <span>Comment</span>
                        <span>{post.comments_count > 0 ? post.comments_count:''}</span>
                    </a>
                </div>
                <div className="p-upvote">
                    <a className={classNames(styles.a_upvote,{[styles.a_upvoted]:post.is_upvoted}) } onClick={toggleUpvote}>
                        <span><i className="ri-arrow-up-fill r-upvote"></i></span>
                        <span>{post.is_upvoted ? 'Upvoted':'Upvote'}</span>
                        <span>{upvoteCount() > 0 ? upvoteCount():''}</span>
                    </a>
                </div>
                <div className="p-downvote">
                    <a className={classNames(styles.a_downvote,{[styles.a_downvoted]:post.is_downvoted}) } onClick={toggleDownvote}>
                        <span><i className="ri-arrow-down-fill r-downvote"></i></span>
                        <span>{post.is_downvoted ? 'Downvoted':'Downvote'}</span>
                        <span>{downvoteCount() > 0 ? downvoteCount():''}</span>
                    </a>
                </div>
                <div className="p-like">
                    <a className={styles.a_like} onClick={toggleLike}>
                        <span><i className={ classNames(`ri-heart-3-fill ${styles.r_like}`,{[styles.r_liked]:post.is_liked})}></i></span>
                        <span>{post.is_liked ? 'Liked':'Like'}</span>
                        <span>{likesCount() > 0 ? likesCount():''}</span>
                    </a>
                </div>
                
            </div>
            <hr className="post-separator"/>
        </div>
     </div>
    )
  };
  
  export default FullPost;
  