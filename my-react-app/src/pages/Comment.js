import styles from '../css/Comment.module.css';
import {AppContext} from './Layout'
import {useContext, useEffect, useState} from 'react'
import tiptapToHTML from '../helpers/TiptapParser'
import parse from 'html-react-parser';
import usePostStore from '../stores/PostStore';
import axios from 'axios';
import TimeSincePost from './TimeSincePost';
// import {useNavigate} from 'react-router-dom';


const Comment = ({data}) => {
const {updateShowLoginPage ,updateShowSignupPage} = useContext(AppContext);
const [likes, setLikes] = useState(data.likes_count);
const [liked, setLiked] = useState(data.is_liked);
const [agrees, setAgrees] = useState(data.agrees_count);
const [agreed, setAgreed] = useState(data.is_agreed);
const [isProcessingLike, setIsProcessingLike] = useState(false); // is a like in process
const [isProcessingAgree, setIsProcessingAgree] = useState(false); // is agree in process
const token = usePostStore((state)=>state.token);

const toggleLike = () => {
        setLiked(!liked)
    };
const toggleAgree = () => {
    setAgreed(!agreed);
};

   
  const doLikeOrUnlike = (e) => {
  e.preventDefault();
    if(isProcessingLike) return;
        setIsProcessingLike(true);
  };

  const doAgreeOrUnagree = (e) => {
    e.preventDefault();
    if(isProcessingAgree) return;
        setIsProcessingAgree(true);
}

  // Like/Unlike Effect
  useEffect(() =>{
     // process like
  const processLike = async () => {
    try {
        setLiked(true);
        console.log('login_token',token);
        await axios.post(`http://localhost:3000/api/comment/like`,{}, {
         headers:{
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
      },
      params:{
        comment_id:data.id
      }
        });
    } catch (error) {
      console.error('Failed to toggle like:', error);
      toggleLike();
    } finally {
      setIsProcessingLike(false);
    }
  };
  // process unlike

  const processUnlike = async () => {
    try {
        setLiked(false)
        console.log('login_token',token);
        await axios.post(`http://localhost:3000/api/comment/unlike`, {},{
         headers:{
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
      },
      params:{
        comment_id:data.id
      }
        });
    }catch (error) {
      console.error('Failed to toggle like:', error);
      toggleLike();
    } finally {
      setIsProcessingLike(false);
    }
  };
  if(isProcessingLike){
  if(!liked){
        processLike();
    }else{
        processUnlike();
    }
  }

  }, [isProcessingLike]);

 // Agree/Unagree Effect
  useEffect(() =>{
          // process agree
  const processAgree = async () => {
    try {
        setAgreed(true)
        console.log('login_token',token);
        await axios.post(`http://localhost:3000/api/comment/agree`, {}, {
         headers:{
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
      },
      params:{
        comment_id:data.id
      }
        });
    } catch (error) {
      console.error('Failed to toggle agree:', error);
      toggleAgree();
    } finally {
      setIsProcessingAgree(false);
    }
  };
  // process unagree

  const processUnagree = async () => {

    try {
        setAgreed(false)
        console.log('login_token',token);
        await axios.post(`http://localhost:3000/api/comment/unagree`, {}, {
         headers:{
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
      },
      params:{
        comment_id:data.id
      }
        });
    } catch (error) {
      console.error('Failed to toggle agree:', error);
      toggleAgree();
    } finally {
      setIsProcessingAgree(false);
    }
  };
if(isProcessingAgree){
  if(!agreed){
        processAgree();
    }else{
        processUnagree();
    }
  }
  }, [isProcessingAgree]);

    return ( 
     <div className={styles.post_container}>
        <div className={styles.post_photo} style={{ color:'white', backgroundColor: data.badge_code ? data.badge_code:'#ff5733'}}>
            {data?.full_name?.charAt(0) || '@'}
        </div>
        <div className={styles.post_main}>
            <div className={styles.post_header}>
                {/* <div className={styles.profile_name}>{data?.full_name}</div> */}
                <div className={styles.profile_name}>{data.full_name}</div>
                <div className={styles.post_time}><TimeSincePost postDate={data.created_at}/></div>
                <div className={styles.post_menu}>::</div>
            </div>
            <div className={styles.post_content}>
                {
                parse(tiptapToHTML(data?.content))
                }
                
            </div>
            <div className={styles.post_metrics}>
                {/* <a href="#" className={styles.metrics_item} onClick={updateShowLoginPage}>Like<i className="ri-chat-1-line icon-comment"></i> 5</a>
                <div className={styles.metrics_item}>Agree<i className="ri-heart-line icon_comment"></i> 100</div>
                <div className={styles.metrics_item}>Reply<i className="ri-heart-line icon_comment"></i> 100</div> */}
                {/* <a href="#" className={styles.metrics_item} onClick={updateShowLoginPage}>Like</a> */}
                <a href="#" className={styles.metrics_item} onClick={doLikeOrUnlike}>{ liked ? 'Unliked':'Like'}</a>
                {/* <div className={styles.metrics_item}><i className="ri-heart-3-fill icon_comment" style={{ color: 'red' }}></i></div> */}
                {/* <a href="#" className={styles.metrics_item} onClick={updateShowLoginPage}>Agree</a> */}
                <a href="#" className={styles.metrics_item} onClick={doAgreeOrUnagree}>{ agreed ? 'Unagree': 'Agree'}</a>
                {/* <div className={styles.metrics_item}><i className="ri-check-line icon_comment" style={{ color: 'green', fontWeight:'bold' }}></i></div> */}
                {/* <a href="#" className={styles.metrics_item} onClick={updateShowLoginPage} >Reply</a> */}
                <a href="#" className={styles.metrics_item} onClick={updateShowLoginPage} >Reply</a>
                {/* <div className={styles.metrics_item} onClick={updateShowSignupPage}><i className="ri-share-forward-line icon-comment"></i></div> */}
            </div>
            {/* <hr className={styles.post_separator}/> */}
        </div>
     </div>
    )
  };
  
  export default Comment;
  