import {AppContext} from './Layout'
import {useContext} from 'react'
import tiptapToHTML from '../helpers/TiptapParser'
import parse from 'html-react-parser';
import {Link} from 'react-router-dom';
import {useNavigate} from 'react-router-dom';
import Dropdown from './Dropdown';
import TimeSincePost from './TimeSincePost';


const FullPost = ({data}) => {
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
    navigate(`/post/rwl?${params.toString()}`)
  };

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
                {/* <div className="post-menu">::</div> */}
                 <div className="post-menu"><Dropdown values={['edit','reply','delete','share']}/></div>
                
            </div>
            {/* <Link to="post/create" className="a_wrapper_link" onClick={handleClickPost}> */}
                <div className="post-content" onClick={onClick} role="link" tabIndex={0}>
                
                {
                parse(tiptapToHTML(data?.full_content?.doc))
                }
                {
                    console.log('Full Content:' ,data.full_content)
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
            {/* </Link> */}
            <div className="post-title">
                {/* Why songstress Jowy Landa dates older men */}
                {/* {data.content.title} */}

            </div>
            <div className="post-metrics">
                {/* <a href="#" className="metrics-item" onClick={handleClickPost}><i className="ri-chat-1-line icon-comment" style={{color:data.comments_count > 0 ? '#008000':'black'}}></i> {data.comments_count === 0 ? 'Comments' : data.comments_count === 1 ? `${data.comments_count} Comment`:`${data.comments_count} Comments`}</a>
                <div className="metrics-item" tooltip="comments"> {data.likes_count > 0 ? <i className="ri-thumb-up-fill icon-comment" style={{color: '#008000'}}></i>: <i className="ri-thumb-up-line icon-comment" ></i> } {data.likes_count === 0 ? 'Likes' : data.likes_count === 1 ? `${data.like_count} Like` : `${data.like_count} Likes`}</div> */}
                <a href="#" className="metrics-item" onClick={handleClickPost}><i className="ri-chat-1-line icon-comment" style={{color:data.comments_count > 0 ? '#008000':'black'}}></i> { `Comments ${data.comments_count === 0 ? '': data.comments_count}`}</a>
                <div className="metrics-item" tooltip="comments"> {data.likes_count > 0 ? <i className="ri-thumb-up-fill icon-comment" style={{color: '#008000'}}></i>: <i className="ri-thumb-up-line icon-comment" ></i> } {data.likes_count === 0 ? 'Likes' : data.likes_count === 1 ? `${data.like_count} Like` : `${data.like_count} Likes`}</div>
                {/* <div className="metrics-item" onClick={updateShowSignupPage}><i className="ri-share-forward-line icon-comment"></i></div> */}
            </div>
            <hr className="post-separator"/>
        </div>
     </div>
    )
  };
  
  export default FullPost;
  