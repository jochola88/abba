import styles from '../css/Comment.module.css';
import {AppContext} from './Layout'
import {useContext, useEffect, useRef, useState} from 'react'
import tiptapToHTML from '../helpers/TiptapParser'
import parse from 'html-react-parser';
import usePostStore from '../stores/PostStore';
import axios from 'axios';
import TimeSincePost from './TimeSincePost';
import classNames from 'classnames';
import {useNavigate} from 'react-router-dom';


const Comment = ({data, setComments, comments}) => {
const {updateShowLoginPage ,updateShowSignupPage} = useContext(AppContext);

const isLiking = useRef(false); // is a Like add/remove in process
const isAgreeing = useRef(false); // is Agree add/remove in process
const isDisagreeing = useRef(false); // is Disagree add/remove in process
const token = usePostStore((state)=>state.token);
const isAuthenticated = usePostStore((state)=> state.isAuthenticated);
const navigate = useNavigate();
const[comment, setComment] = useState(data);

//synchronize state when changed by parent
useEffect(()=>{
    setComment(data);
    console.log('Use effect called to set new comment data', data);
},[data]);
  
  //Add Like
  const handleAddLike = async(e)=>{
    // comment.likes_count += 1;
    // comment.is_liked = true;
    setComment(prev => ({...prev, 'likes_count': prev.like_count +1, 'is_liked': true}));
    // send update request to server
    try {
        const url = 'http://localhost:3000/api/comment/like/add';
        const body = {
            comment_id: comment.id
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
        console.error("Error adding Like on comment: ",comment.id," : ",error.response?.data || error.message);
        //Reverse the changes
        // comment.likes_count -= 1;
        // comment.is_liked = false;
        // setComments([...comments]);
        setComment(prev => ({...prev, 'likes_count': prev.like_count - 1, 'is_liked': false}));
    }finally{
      isLiking.current = false;
    }
  }

  // Remove  Like
  const handleRemoveLike = async(e)=>{
    // comment.likes_count -= 1;
    // comment.is_liked = false;
    // setComments([...comments]);
    setComment(prev => ({...prev, 'likes_count': prev.like_count - 1, 'is_liked': false}));
    
    // send update request to server
    try {
        const url = 'http://localhost:3000/api/comment/like/remove';
        const body = {
            comment_id: comment.id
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
        console.error("Error removing Like on comment: ",data.id," : ",error.response?.data || error.message);
        //Reverse the changes
        // comment.likes_count += 1;
        // comment.is_liked = true;
        // setComments([...comments]);
        setComment(prev => ({...prev, 'likes_count': prev.like_count +1, 'is_liked': true}));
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
    if(comment.is_liked){
        handleRemoveLike();
    }else{
        handleAddLike();
    }   
  }


  const handleAddAgree = async ()=>{
    //remove the downvote
    let disagreeExists = false;
    if(comment.is_disagreed){
        disagreeExists = true;
    }
    // if(disagreeExists && data.disagree_count > 0){
    //     comment.disagree_count -= 1;
    //     comment.is_disagreed = false;
    // }
    // comment.agrees_count += 1;
    // comment.is_agreed = true;
    // setComments([...comments]);
    setComment(prev =>{
        return {...prev,
            'agrees_count':prev.agrees_count + 1,
            'is_agreed': true,
            'disagree_count': disagreeExists ? Math.max(0, prev.disagree_count - 1) : prev.disagree_count,
            'is_disagreed': disagreeExists ? false : prev.is_disagreed
        }
    })
    // send update request to server
    try {
        const url = 'http://localhost:3000/api/comment/agree/add';
        const body = {
            comment_id: comment.id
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
        console.error("Error upvoting post: ",comment.id," : ",error.response?.data || error.message);
        //Reverse the changes
        // comment.agrees_count -= 1;
        // comment.is_agreed = false;

        // if(disagreeExists){
        //     comment.disagree_count += 1;
        //     comment.is_disagreed = true;
        // }
        // setComments([...comments]);
        setComment(prev =>{
        return {...prev,
            'agrees_count':prev.agrees_count - 1,
            'is_agreed': false,
            'disagree_count': disagreeExists ? prev.disagree_count + 1 : prev.disagree_count,
            'is_disagreed': disagreeExists ? true : prev.is_disagreed
        }
    })
    }finally{
        isAgreeing.current = false;
    }
  }

  // Remove Agree
  const handleRemoveAgree = async ()=>{
    // comment.agrees_count -= 1;
    // comment.is_agreed = false;
    // setComments([...comments]);
    setComment(prev => {
        return {...prev,
            'agrees_count':prev.agrees_count - 1,
            'is_agreed': false
        }
    })
    // send update request to server
    try {
        const url = 'http://localhost:3000/api/comment/agree/remove';
        const body = {
            comment_id: data.id
        };
        const config = {
            headers:{
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        }
        const resp = await axios.post(url,body,config);
        //console.log(resp.data);
    }catch(error){
        console.error("Error Removing downvote: ",comment.id," : ",error.response?.data || error.message);
        //Reverse the changes
        // comment.agrees_count += 1;
        // comment.is_agreed = true;
        // setComments([...comments]);
         setComment(prev => {
        return {...prev,
            'agrees_count':prev.agrees_count + 1,
            'is_agreed': true
        }
    })
    }finally{
        isAgreeing.current = false;
    }

  }
// Add Disagree
const handleAddDisagree = async ()=>{
    //remove the upvotevote
    let agreeExists = false;
    if(comment.is_agreed){
        agreeExists = true;
    }
    // if(agreeExists && comment.agrees_count > 0){
    //     comment.agrees_count -= 1;
    //     comment.is_agreed = false;
    // }
    
    // comment.disagree_count += 1;
    // comment.is_disagreed = true;
    
    // setComments([...comments]);
     setComment(prev =>{
        return {...prev,
            'disagree_count':prev.disagree_count + 1,
            'is_disagreed': true,
            'agrees_count': agreeExists ? Math.max(0, prev.agrees_count - 1) : prev.agrees_count,
            'is_agreed': agreeExists ? false : prev.is_agreed
        }
    })
    // send update request to server
    try {
        const url = 'http://localhost:3000/api/comment/disagree/add';
        const body = {
            comment_id: comment.id
        };
        const config = {
            headers:{
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        }
        const resp = await axios.post(url,body,config);
        // console.log(resp.data);
    }catch(error){
        console.error("Error upvoting post: ",comment.id," : ",error.response?.data || error.message);
        //Reverse the changes
        // comment.disagree_count -= 1;
        // comment.is_disagreed = false;
        // if(agreeExists){
        //     comment.agrees_count += 1;
        //     comment.is_agreed = true;
        // }
        // setComments([...comments]);
        setComment(prev =>{
        return {...prev,
            'disagree_count':prev.disagree_count - 1,
            'is_disagreed': false,
            'agrees_count': agreeExists ? prev.agrees_count + 1 : prev.agrees_count,
            'is_agreed': agreeExists ? true : prev.is_agreed
        }
    })
    }finally{
        isDisagreeing.current = false;
    }
  }

  // Remove Disagree
  const handleRemoveDisagree = async ()=>{
    // comment.disagree_count -= 1;
    // comment.is_disagreed = false;
    // setComments([...comments]);
    setComment(prev => {
        return {...prev,
            'disagree_count':prev.disagree_count - 1,
            'is_disagreed': false
        }
    })
    // send update request to server
    try {
        const url = 'http://localhost:3000/api/comment/disagree/remove';
        const body = {
            comment_id: comment.id
        };
        const config = {
            headers:{
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        }
        const resp = await axios.post(url,body,config);
        // console.log(resp.data);
    }catch(error){
        console.error("Error Removing downvote: ",comment.id," : ",error.response?.data || error.message);
        //Reverse the changes
        // comment.disagree_count += 1;
        // comment.is_disagreed = true;
        // setComments([...comments]);
        setComment(prev => {
        return {...prev,
            'disagree_count':prev.disagree_count + 1,
            'is_disagreed': true
        }
    })
    }finally{
        isDisagreeing.current = false;
    }

  }

const toggleAgree = (e)=>{
    e.preventDefault();
    e.stopPropagation();
    if(!isAuthenticated){
        // redirect to login
      return navigate('/accounts/login')
    }
    if(isAgreeing.current === true || isDisagreeing.current === true) return;
    // if the user is not logged in then re-direct to login
    // navigate('/login');

     if(comment.is_agreed){//then user is removing the Agree 
        handleRemoveAgree();
     }else{
        // user is adding an Agree
        handleAddAgree();
     }
   }

const toggleDisagree = (e)=>{
    e.preventDefault();
    e.stopPropagation();
    if(!isAuthenticated){
        // redirect to login
      return navigate('/accounts/login')
    }
    if(isAgreeing.current === true || isDisagreeing.current === true) return;
    // if the user is not logged in then re-direct to login
    // navigate('/login');

     if(comment.is_disagreed){//then user is removing the Disagree 
        handleRemoveDisagree();
     }else{
        // user is adding a Disagree
        handleAddDisagree();
     }
   }

    const likesCount = ()=>{
    if(comment.is_liked && comment.likes_count > 0){
        return comment.likes_count - 1;
    }else{
        return comment.likes_count;
    }
   }

   const agreeCount = ()=>{
    if(comment.is_agreed && comment.agrees_count > 0){
        return comment.agrees_count - 1;
    }else{
        return comment.agrees_count;
    }
   }

   const disagreeCount = ()=>{
    if(comment.is_disagreed && comment.disagree_count > 0){
        return comment.disagree_count - 1;
    }else{
        return comment.disagree_count;
    }
   }

    return ( 
     <div className={styles.post_container}>
        <div className={styles.post_photo} style={{ color:'white', backgroundColor: comment.badge_code ? comment.badge_code:'#ff5733'}}>
            {comment?.full_name?.charAt(0) || '@'}
        </div>
        <div className={styles.post_main}>
            <div className={styles.post_header}>
                {/* <div className={styles.profile_name}>{data?.full_name}</div> */}
                <div className={styles.profile_name}>{comment.full_name}</div>
                <div className={styles.post_time}><TimeSincePost postDate={comment.created_at}/></div>
                <div className={styles.post_menu}>::</div>
            </div>
            <div className={styles.post_content}>
                {
                parse(tiptapToHTML(comment?.content))
                }
                
            </div>
            
            <div className={styles.post_metrics}>
                  <div className={styles.p_comment}>
                    <a className={styles.a_comment}>
                        <span><i className="ri-chat-1-line"></i></span>
                        <span>Reply</span>
                        <span>17</span>
                    </a>
                </div>
                <div className={styles.p_agree}>
                    <a className={styles.a_agree} onClick={toggleAgree}>
                        <span><i className={ classNames(`ri-check-line ${styles.r_agree}`,{[styles.r_agreed]:comment.is_agreed})}></i></span>
                        <span>{comment.is_agreed ? 'Agreed':'Agree'}</span>
                        <span>{agreeCount() > 0 ? agreeCount():''} </span>
                    </a>
                </div>
                <div className={styles.p_disagree}>
                    <a className={styles.a_disagree} onClick={toggleDisagree}>
                        <span><i className={ classNames(`ri-close-fill ${styles.r_disagree}`,{[styles.r_disagreed]:comment.is_disagreed})} ></i></span>
                        <span>{comment.is_disagreed ? 'Disagreed':'Disagree'}</span>
                        <span>{disagreeCount() > 0 ? disagreeCount():''}</span>
                    </a>
                </div>
                <div className={styles.p_like}>
                    <a className={styles.a_like} onClick={toggleLike}>
                        <span><i className={ classNames(`ri-heart-3-fill ${styles.r_like}`,{[styles.r_liked]:comment.is_liked})} ></i></span>
                        <span>{comment.is_liked ? 'Liked':'Like'}</span>
                        <span>{likesCount() > 0 ? likesCount():''}</span>
                    </a>
                </div>
            </div>
            {/* <hr className={styles.post_separator}/> */}
        </div>
     </div>
    )
  };
  
  export default Comment;
  
  