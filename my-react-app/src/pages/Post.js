import styles from '../css/Post.module.css';
import usePostStore from '../stores/PostStore';
import {AppContext} from './Layout'
import {useContext} from 'react'
// import tiptapToHTML from '../helpers/TiptapParser'
import { getFormattedPreview } from '../helpers/TiptapParser';
import parse from 'html-react-parser';
import {Link} from 'react-router-dom';
import {useNavigate} from 'react-router-dom';
import Dropdown from './Dropdown';
import TimeSincePost from './TimeSincePost';
import { useEffect, useState, useRef } from "react";
import classNames from "classnames";
import axios from 'axios';


const Post = ({data,setPosts,posts}) => {
const token = usePostStore((state)=> state.token);// login token
const isAuthenticated = usePostStore((state)=> state.isAuthenticated);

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
    navigate(`/post/rwl?${params.toString()}`, {state : {'post': data }})
    // navigate(`/post/rwl?${params.toString()}`)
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
    // navigate to that particular post
    navigate(`/post/rwl?${params.toString()}`, {state : {'post':data }})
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
    navigate(`/post/rwl?${params.toString()}`, {state : {'post': data}})
    // navigate(`/post/rwl?${params.toString()}`)
  };

  // Add Like
  const handleAddLike = async(e)=>{
    data.likes_count += 1;
    data.is_liked = true;
    setPosts([...posts]);
    
    // send update request to server
    try {
        const url = 'http://localhost:3000/api/post/like';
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
        console.error("Error liking post: ",data.id," : ",error.response?.data || error.message);
        //Reverse the changes
        data.likes_count -= 1;
        data.is_liked = false;
        setPosts([...posts]);
    }finally{
        isLiking.current = false;
    }
  }
 
  // Remove Like
  const handleRemoveLike = async(e)=>{
        data.likes_count -= 1;
        data.is_liked = false;
        setPosts([...posts]);
    
    // send update request to server
    try {
        const url = 'http://localhost:3000/api/post/unlike';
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
        console.error("Error Removing like on post: ",data.id," : ",error.response?.data || error.message);
        //Reverse the changes
        data.likes_count += 1;
        data.is_liked = true;
        setPosts([...posts]);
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
    if(data.is_liked){
        handleRemoveLike();
    }else{
        handleAddLike();
    }   
  }

  const handleAddUpvote = async ()=>{
    //remove the downvote
    let downvoteExists = false;
    if(data.is_downvoted){
        downvoteExists = true;
    }
    if(downvoteExists && data.downvote_count > 0){
        data.downvote_count -= 1;
        data.is_downvoted = false;
    }
    data.upvote_count += 1;
    data.is_upvoted = true;
    setPosts([...posts])
    // send update request to server
    try {
        const url = 'http://localhost:3000/api/post/upvote/add';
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
        data.upvote_count -= 1;
        data.is_upvoted = false;

        if(downvoteExists){
            data.downvote_count += 1;
            data.is_downvoted = true;
        }
        setPosts([...posts]);
    }finally{
        isUpvoting.current = false;
    }
  }

  // Undo upvote
  const handleRemoveUpvote = async ()=>{
    data.upvote_count -= 1;
    data.is_upvoted = false;
    setPosts([...posts]);
    // send update request to server
    try {
        const url = 'http://localhost:3000/api/post/upvote/remove';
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
        data.upvote_count += 1;
        data.is_upvoted = true;
        setPosts([...posts]);
    }finally{
        isUpvoting.current = false;
    }

  }

const handleAddDownvote = async ()=>{
    //remove the upvotevote
    let upvoteExists = false;
    if(data.is_upvoted){
        upvoteExists = true;
    }
    if(upvoteExists && data.upvote_count > 0){
        data.upvote_count -= 1;
        data.is_upvoted = false;
    }
    // setDownvoteCount(downvoteCount + 1);
    data.downvote_count += 1;
    data.is_downvoted = true;
    
    setPosts([...posts]);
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
        data.downvote_count -= 1;
        data.is_downvoted = false;
        if(upvoteExists){
            data.upvote_count += 1;
            data.is_upvoted = true;
        }
        setPosts([...posts]);
    }finally{
        isDownvoting.current = false;
    }
  }

  // Undo upvote
  const handleRemoveDownvote = async ()=>{
    data.downvote_count -= 1;
    data.is_downvoted = false;
    setPosts([...posts]);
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
        data.downvote_count += 1;
        data.is_downvoted = true;
        setPosts([...posts]);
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

     if(data.is_upvoted){//then user is removing the upvote 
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

     if(data.is_downvoted){//then user is removing the Downvote 
        handleRemoveDownvote();
     }else{
        // user is adding a Downvote
        handleAddDownvote();
     }
   }

   const likesCount = ()=>{
    if(data.is_liked && data.likes_count > 0){
        return data.likes_count - 1;
    }else{
        return data.likes_count;
    }
   }

   const upvoteCount = ()=>{
    if(data.is_upvoted && data.upvote_count > 0){
        return data.upvote_count - 1;
    }else{
        return data.upvote_count;
    }
   }

   const downvoteCount = ()=>{
    if(data.is_downvoted && data.downvote_count > 0){
        return data.downvote_count - 1;
    }else{
        return data.downvote_count;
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
                parse(getFormattedPreview(data?.content?.doc))
                }
            </div>
          
            

            <div className="post-metrics">
                <div className="p-comment">
                    <a className={styles.a_comment} onClick={onComment}>
                        <span><i className="ri-chat-1-line"></i></span>
                        <span>Comment</span>
                        <span>{data.comments_count > 0 ? data.comments_count:''}</span>
                    </a>
                </div>
                <div className="p-upvote">
                    <a className={classNames(styles.a_upvote,{[styles.a_upvoted]:data.is_upvoted}) } onClick={toggleUpvote}>
                        <span><i className="ri-arrow-up-fill r-upvote"></i></span>
                        <span>{data.is_upvoted ? 'Upvoted':'Upvote'}</span>
                        <span>{upvoteCount() > 0 ? upvoteCount():''}</span>
                    </a>
                </div>
                <div className="p-downvote">
                    <a className={classNames(styles.a_downvote,{[styles.a_downvoted]:data.is_downvoted}) } onClick={toggleDownvote}>
                        <span><i className="ri-arrow-down-fill r-downvote"></i></span>
                        <span>{data.is_downvoted ? 'Downvoted':'Downvote'}</span>
                        <span>{downvoteCount() > 0 ? downvoteCount():''}</span>
                    </a>
                </div>
                <div className="p-like">
                    <a className={styles.a_like} onClick={toggleLike}>
                        <span><i className={ classNames(`ri-heart-3-fill ${styles.r_like}`,{[styles.r_liked]:data.is_liked})}></i></span>
                        <span>{data.is_liked ? 'Liked':'Like'}</span>
                        <span>{likesCount() > 0 ? likesCount():''}</span>
                    </a>
                </div>
                
            </div>
            <hr className="post-separator"/>
        </div>
     </div>
    )
  };
  
  export default Post;
  