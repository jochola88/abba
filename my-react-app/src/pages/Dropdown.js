import {useState, useContext,useEffect,useRef} from 'react';
// import styles from '../css/dropdown.module.css';
import axios from 'axios';

function Dropdown({values}){
    const dropdownRef = useRef(null);
    useEffect(()=>{
    const dropdown = dropdownRef.current;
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
      const dropdown = dropdownRef.current
      dropdown.classList.toggle('open');
    };

    const handleItemClick = (e) => {
      const dropdown = document.querySelector('.dropdown');
      const toggle = dropdown.querySelector('.dropdown-toggle');
      toggle.textContent = e.target.textContent;
      dropdown.classList.remove('open');
    };


return (
  <div ref={dropdownRef} className="dropdown">
    <button className="dropdown-toggle" onClick={handleToggleClick}><i className="ri-arrow-down-s-line"></i></button>
    <ul className="dropdown-menu">
      {
      values.map((value) => (
        <li
          key={value}
          data-value={value}
          onClick={(e) => console.log(e.currentTarget.dataset.value)}
        >
          {value}
        </li>
      ))
      }
    </ul>
  </div>
      )
}

export default Dropdown;
