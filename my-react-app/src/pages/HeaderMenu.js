import {useState, useContext,useEffect,useRef} from 'react';
import avatar from '../images/icons8_avatar.png';
import { useNavigate }  from 'react-router-dom';
import usePostStore from '../stores/PostStore';
// import styles from '../css/dropdown.module.css';
import axios from 'axios';

function HeaderMenu({values}){
    const headerDropdownRef = useRef(null);
    const reset = usePostStore((state) => state.reset);
    const navigate = useNavigate();
    useEffect(()=>{
    const dropdown = headerDropdownRef.current;
    const handleDocumentClick = (e) => {
      if (!dropdown.contains(e.target)) {
        dropdown.classList.remove('open');
      }
    };

    document.addEventListener('click', handleDocumentClick);

    // 🧹 Cleanup
    return () => {
      document.removeEventListener('click', handleDocumentClick);
    };
    }, []);

    const handleToggleClick = () => {
      const dropdown = headerDropdownRef.current
      dropdown.classList.toggle('open');
    };

    const handleItemClick = (e) => {
      const dropdown = document.querySelector('.header-dropdown');
      dropdown.classList.remove('open');
      logout();
      console.log(e.target.dataset.value);
    };
    
    const logout = () => {
      // localStorage.removeItem('user',null);
      console.log('Logging out....');
      console.log(window.history.length);
      navigate('/accounts/login',{replace:true});
      console.log('Wiping out entire history....');
      // window.location.replace('/accounts/login');
     
      setTimeout(() => {
          //clear Local storage
          usePostStore.persist.clearStorage();
          usePostStore.getState().reset();
        }, 0); // or use useEffect on new route
      
      // console.log("Logout: ",usePostStore.getState().isAuthenticated);

    }


return (
  <div ref={headerDropdownRef} className="header-dropdown">
    <button className="header-dropdown-toggle" onClick={handleToggleClick}>
    <img src={ avatar } alt="avatar" className="user_avatar"/>
    </button>
    <ul className="header-dropdown-menu">
      {
      values.map((value) => (
        <li
          key={value}
          data-value={value}
          onClick={handleItemClick}
        >
          {value}
        </li>
      ))
      }
    </ul>
  </div>
      )
}

export default HeaderMenu;
