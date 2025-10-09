import styles from '../css/Post.module.css';
import usePostStore from '../stores/PostStore';
import {AppContext} from './Layout'
import {useContext} from 'react'
import tiptapToHTML from '../helpers/TiptapParser'
// import { getFormattedPreview } from '../helpers/TiptapParser';
import parse from 'html-react-parser';
import {Link} from 'react-router-dom';
import {useNavigate} from 'react-router-dom';
import Dropdown from './Dropdown';
import TimeSincePost from './TimeSincePost';
import { useEffect, useState, useRef } from "react";
import classNames from "classnames";
import axios from 'axios';


const FullPost = ({data}) => {
const token = usePostStore((state)=> state.token);// login token
const isAuthenticated = usePostStore((state)=> state.isAuthenticated);

const isLiking = useRef(false); // is a Like add/remove in process
const isUpvoting = useRef(false); // is Upvote add/remove in process
const isDownvoting = useRef(false); // is Downvote add/remove in process

//tracks whether current user liked, upvoted or downvoted
const [isLiked, setIsLiked] = useState(data.is_liked);
const [isUpvoted, setIsUpvoted] = useState(data.is_upvoted);
const [isDownvoted, setIsDownvoted] = useState(data.is_downvoted);

// set the text e.g downvote|downvoted, like|liked, upvote|upvoted
const [likeText, setLikeText] = useState((data.is_liked ? 'Liked':'Like'));
const [upvoteText, setUpvoteText] = useState((data.is_upvoted ? 'Upvoted':'Upvote'));
const [downvoteText, setDownvoteText] = useState((data.is_downvoted ? 'Downvoted':'Downvote'));

// tracks the number of counts
const [likeCount, setLikeCount] = useState(data.likes_count);
const [upvoteCount, setUpvoteCount] = useState(data.upvote_count);
const [downvoteCount, setDownvoteCount] = useState(data.downvote_count);
const [commentCount, setCommentCount] = useState(data.comments_count)

const {updateShowLoginPage ,updateShowSignupPage} = useContext(AppContext);
console.log('liked:','upvoted:','downvoted:',isLiked,isUpvoted,isDownvoted)
const navigate = useNavigate();
const handleClickPost = (e)=>{
    e.preventDefault();
    const url =  '/post/rwl';
    const params = new URLSearchParams();
    params.set('jw',data.id);
    //navigate to that particular post
    navigate(`/post/rwl?${params.toString()}`)
}

 
  // Add Like
  const handleAddLike = async(e)=>{
    setLikeCount(likeCount + 1)
    setLikeText('Liked');
    setIsLiked(!isLiked); // evaluates to true
    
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
        
        setLikeCount(likeCount- 1);
        setLikeText('Like');
        setIsLiked(!isLiked); // evaluates to false
    }finally{
        isLiking.current = false;
    }
  }
 
  // Remove Like
  const handleRemoveLike = async(e)=>{
        setLikeCount(likeCount- 1);
        setLikeText('Like');
        setIsLiked(!isLiked); // evaluates to false
    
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
        setLikeCount(likeCount + 1);
        setLikeText('Liked');
        setIsLiked(!isLiked);
    }finally{
        isLiking.current = false;
    }
  }

  // toggle Like
  const toggleLike = (e)=>{
    e.preventDefault();
    if(!isAuthenticated){
        // redirect to login
      return navigate('/accounts/login');
    }
    if(isLiking.current === true) return;
    // if the user is not logged in then re-direct to login
    // navigate('/login');
    if(isLiked){
        handleRemoveLike();
    }else{
        handleAddLike();
    }
    
  }
// Add Upvote
  const handleAddUpvote = async ()=>{
    //remove the downvote
    let downvoteExists = false;
    if(isDownvoted){
        downvoteExists = true;
    }
    if(downvoteExists && downvoteCount > 0){
        setDownvoteCount(downvoteCount - 1);
        setDownvoteText('Downvote');
        setIsDownvoted(false);
    }
    setUpvoteCount(upvoteCount + 1);
    setUpvoteText('Upvoted');
    setIsUpvoted(!isUpvoted);
    
    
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
        setUpvoteCount(upvoteCount - 1);
        setUpvoteText('Upvote');
        setIsUpvoted(!isUpvoted);

        if(downvoteExists){
            setDownvoteCount(downvoteCount + 1);
            setDownvoteText('Downvoted');
            setIsDownvoted(true);
        }
    }finally{
        isUpvoting.current = false;
    }
  }

  // Remove upvote
  const handleRemoveUpvote = async ()=>{
    setUpvoteCount(upvoteCount- 1);
    setUpvoteText('Upvote');
    setIsUpvoted(!isUpvoted);
    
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
        setUpvoteCount(upvoteCount + 1);
        setUpvoteText('Upvoted');
        setIsUpvoted(!isUpvoted);
    }finally{
        isUpvoting.current = false;
    }

  }
// Add Downvote
const handleAddDownvote = async ()=>{
    //remove the upvotevote
    let upvoteExists = false;
    if(isUpvoted){
        upvoteExists = true;
    }
    if(upvoteExists && upvoteCount > 0){
        setUpvoteCount(upvoteCount - 1);
        setUpvoteText('Upvote');
        setIsUpvoted(false);
    }
    setDownvoteCount(downvoteCount + 1);
    setDownvoteText('Downvoted');
    setIsDownvoted(!isDownvoted);
    
    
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
        setDownvoteCount(downvoteCount - 1);
        setDownvoteText('Downvote');
        setIsDownvoted(!isDownvoted);

        if(upvoteExists){
            setUpvoteCount(upvoteCount + 1);
            setUpvoteText('Upvoted');
            setIsUpvoted(true);
        }
    }finally{
        isDownvoting.current = false;
    }
  }

  // Undo upvote
  const handleRemoveDownvote = async ()=>{
    setDownvoteCount(downvoteCount- 1);
    setDownvoteText('Downvote');
    setIsDownvoted(!isDownvoted);
    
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
        setDownvoteCount(downvoteCount + 1);
        setDownvoteText('Downvoted');
        setIsDownvoted(!isDownvoted);
    }finally{
        isDownvoting.current = false;
    }

  }

const toggleUpvote = (e)=>{
    e.preventDefault();
    if(!isAuthenticated){
        // redirect to login
      return navigate('/accounts/login')
    }
    if(isUpvoting.current === true || isDownvoting.current === true) return;
    // if the user is not logged in then re-direct to login
    // navigate('/login');

     if(isUpvoted){//then user is removing the upvote 
        handleRemoveUpvote();
     }else{
        // user is adding an upvote
        handleAddUpvote();
     }
   }

const toggleDownvote = (e)=>{
    e.preventDefault();
    if(!isAuthenticated){
        // redirect to login
      return navigate('/accounts/login')
    }
    if(isUpvoting.current === true || isDownvoting.current === true) return;
    // if the user is not logged in then re-direct to login
    // navigate('/login');

     if(isDownvoted){//then user is removing the Downvote 
        handleRemoveDownvote();
     }else{
        // user is adding a Downvote
        handleAddDownvote();
     }
   }
    return ( 
     <div className="post-container">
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
                <div className="post-content" role="link" tabIndex={0} style={{color:'rgb(51, 61, 66)'}}>
                
                {
                parse(tiptapToHTML(data?.content?.doc))
                // parse(getFormattedPreview(data?.content?.doc))
                }
                {/* {
                data?.media_url && (
                    <img
                        src={data.media_url}
                        alt=""
                        title=""
                        className="style-images-class"
                    />
                    )
                } */}
            </div>
          
            

            <div className="post-metrics">
                <div className="p-comment">
                    <a className={styles.a_comment}>
                        <span><i className="ri-chat-1-line"></i></span>
                        <span>Comment</span>
                        <span>{commentCount>0 ? commentCount:''}</span>
                    </a>
                </div>
                <div className="p-upvote">
                    <a className={classNames(styles.a_upvote,{[styles.a_upvoted]:isUpvoted}) } onClick={toggleUpvote}>
                        <span><i className="ri-arrow-up-fill r-upvote"></i></span>
                        <span>{upvoteText}</span>
                        <span>{upvoteCount>0 ? upvoteCount:''}</span>
                    </a>
                </div>
                <div className="p-downvote">
                    <a className={classNames(styles.a_downvote,{[styles.a_downvoted]:isDownvoted}) } onClick={toggleDownvote}>
                        <span><i className="ri-arrow-down-fill r-downvote"></i></span>
                        <span>{downvoteText}</span>
                        <span>{downvoteCount>0 ? downvoteCount:''}</span>
                    </a>
                </div>
                <div className="p-like">
                    <a className={styles.a_like} onClick={toggleLike}>
                        <span><i className={ classNames(`ri-heart-3-fill ${styles.r_like}`,{[styles.r_liked]:isLiked})}></i></span>
                        <span>{likeText}</span>
                        <span>{likeCount>0 ? likeCount:''}</span>
                    </a>
                </div>
                
            </div>
            <hr className="post-separator"/>
        </div>
     </div>
    )
  };
  
  export default FullPost;
  