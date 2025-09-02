import {useState, useContext,useEffect} from 'react';
import styles from '../css/Login2.module.css';
import axios from 'axios';
import {useNavigate} from 'react-router-dom'
import usePostStore from '../stores/PostStore';

function Login2(){
const {setUser,setToken,setIsAuthenticated} = usePostStore();
const navigate = useNavigate();
const [loginDetails, setLoginDetails] = useState({});
const [isDoLogin, setIsDoLogin] = useState(false);
const [isLoginDisabled, setIsLoginDisabled] = useState(true);//set to true once all Login details are provided and user submits
// const {showSignupPage,updateShowSignupPage} = useContext(AppContext);
useEffect(()=>{
  // const login_btn = document.getElementById('login_btn');
  const isDisabled = !(Boolean(loginDetails.phone_no_or_email_or_username) && Boolean(loginDetails.password));
  setIsLoginDisabled(isDisabled);
  
},[loginDetails.phone_no_or_email_or_username,loginDetails.password]);

useEffect(()=>{
  async function login_user(){
    const login_data = {
      userid:loginDetails.phone_no_or_email_or_username,
      password:loginDetails.password
    };
    const post_headers = {
      'Content-Type':'application/json'
    };
    // setIsLoginDisabled(true);
    setIsDoLogin(false);
    setLoginDetails({});
    const login_url = "http://localhost:3000/login";
    const {data} = await axios.post(login_url,login_data,{headers:post_headers});
    // localStorage.setItem("user",JSON.stringify(data));
    setUser(data)
    setToken(data.token);
    setIsAuthenticated(true);
    navigate('/',{replace:true});
    console.log('user logged in successfully');
    console.log(data);
  }//end async
  if(isDoLogin)
    login_user();
}, [isDoLogin]);

const handleLogin = (e) => {
  e.preventDefault();
    // setIsLoginDisabled(true);
  
};

const handleChange = (e) => {
  const name = e.target.name;
  const value = e.target.value;
  setLoginDetails((details) => ({
    ...details, [name]:value
  }));
 
};

return (
       <div className={styles.wrapper_container}>
          <div className={styles.signup_content}>
            <div className={styles.signup_details}>
                <div className={styles.app_title}>Paropo</div>
                <div className={styles.app_motto}>See. Question. Connect.</div>
                {/* <button className={styles.fb_login}>Login with Facebook</button> */}
                {/* <button className={styles.google_login}>Login with Google</button> */}
                <div className={styles.divider}>Login</div>
              
                <form className={styles.signup_form} onSubmit={handleLogin}>
                  <input type="text" name="phone_no_or_email_or_username" value={loginDetails.phone_no_or_email_or_username || ""} onChange={handleChange} placeholder="Email, Username or Phone No."/>
                  <input type="password" name="password" value={loginDetails.password || ""} onChange={handleChange} placeholder="Password" autocomplete="new-password"/>
                  <div className={styles.forgot_password}><a>Forgot password?</a></div>
                  <button id="login_btn" type="submit" disabled={isLoginDisabled} onClick={(e)=>{setIsDoLogin(true)}}>Log in</button>
                </form>

            </div>
            <div className={styles.login}>
              <div>Don't have an account?</div>
              <div><a href="#" onClick={(e)=>{e.preventDefault(); navigate('/accounts/signup',{replace:true})}}>Sign up</a></div>
            </div>
          </div>
          <div className={styles.signup_footer}>
            <div>
              <div>About</div>
              <div>Blog</div>
              <div>Jobs</div>
              <div>Help</div>
              <div>Privacy</div>
              <div>Terms</div>
              <div>Locations</div>
              <div>Threads</div>
              <div>Contact Uploading & Non-Users</div>
            </div>
            <div>
              <div>English</div>
              <div>© 2025 Parropo</div>
              
            </div>

          </div>

        </div>
      )
}

export default Login2;
