import SearchBar from './SearchBar';
import avatar from '../images/icons8_avatar.png'
import parroppo_icon from '../images/parroppo.png';
// import paropo from '../images/paropo.png';
import HeaderMenu from './HeaderMenu'
import NotificationIcon from './NotificationIcon'
import { useNavigate } from 'react-router-dom';
export default function Header(){
  const navigate = useNavigate();
  const onCreatePost = ()=>{
    navigate('/post/create')
  }
  return ( 
  <header className="header">
    <img src={ parroppo_icon } alt="Parroppo icon" className="parroppo_icon"/>
    <span className="parroppo_title">Paropo</span>
    {/* <img src={ paropo } alt="Paropo" className="parroppo_icon"/> */}
    <SearchBar/>
    {/* <img src={ avatar } alt="avatar" className="user_avatar"/> */}
    {/* <span><i class="ri-notification-fill" style={{color:'white'}}></i></span> */}
    <NotificationIcon count={5}/>
    <button className="create_post_btn" onClick={onCreatePost}>Create a Post</button>
    <HeaderMenu values={['View profile','Log out']}/>
  </header> 
  )
}
