import {useState, useContext,useEffect} from 'react';
import {AppContext} from './Layout';
import styles from '../css/Signup.module.css';
import axios from 'axios';

function Signup(){
const [signup_details, set_signup_details] = useState({});
const [doSignup, setDoSignup] = useState(false);//set to true once all registration details are provided and user submits
const {showSignupPage,updateShowSignupPage} = useContext(AppContext);
useEffect(()=>{
  const signup_continue_btn = document.getElementById('signup_continue_btn');
  const is_signup_continue = Boolean(signup_details.username) && Boolean(signup_details.password);
  //Enable or Disable the signup continue button
  if(signup_continue_btn)
    signup_continue_btn.disabled = !is_signup_continue;
  
},[signup_details.username,signup_details.password]);

useEffect(()=>{
  async function register_user(){
    const registration_data = {
      full_name:signup_details.full_name,
      username:signup_details.username,
      email_or_phone_no:signup_details.email_or_phone_no,
      password:signup_details.password
    };
    const post_headers = {
      'Content-Type':'application/json'
    };
    setDoSignup(false);
    set_signup_details({});
    const {data} = await axios.post("http://localhost:3000/register",registration_data,{headers:post_headers});
    console.log('user registered successfully');
    console.log(data);
  }//end async
  if(doSignup)
    register_user();
}, [doSignup]);

const handleSignup = (e) => {
  e.preventDefault();
  if(signup_details.username && signup_details.password && signup_details.email_or_phone_no && signup_details.full_name)
    setDoSignup(true);
  
};

const handleChange = (e) => {
  const name = e.target.name;
  const value = e.target.value;
  set_signup_details((details) => ({
    ...details, [name]:value
  }));
 
};

return (
  <>
    {
      showSignupPage && (
        <div className={styles.popup} onClick={updateShowSignupPage}>
          
            <div className={styles.popup_inner}  onClick={(e)=> e.stopPropagation()}>
              <div className={styles.login_dialog_close_wrapper}>
                <button className={styles.login_dialog_close} onClick={updateShowSignupPage}>&times;</button>
              </div>
              
              <div className={styles.pp_cc}>
                <h2 className={styles.login_header}>Sign Up</h2>
                <div>
                By continuing, you agree to our <a href="#" className={styles.login_user_agreement}>User Agreement</a> and acknowledge that you understand the <a href="#" className="login-privacy-policy">Privacy Policy</a>.
                </div>
                <button className={styles.google_btn}>
                  <img src="/google_logo.png" alt="G" />
                  <span>Continue with Google</span>
              </button>
              <button className={styles.facebook_btn}>
                  <img src="/facebook_logo.png" alt="f" />
                  <span>Continue with Facebook</span>
              </button>

              <div className={styles.divider}>
                <span>or continue with</span>
              </div>

                <form onSubmit={handleSignup}>
                  <label>
                        Full Name:
                        <input type="text" name="full_name" value={signup_details.full_name || "" } onChange={handleChange} className={styles.login_username} placeholder="Full Name"/>
                    </label>
                    <label>
                        Username:
                        <input type="text" name="username" value={signup_details.username || "" } onChange={handleChange} className={styles.login_username} placeholder="Username"/>
                    </label>
                    <label>
                        Email or Phone no.:
                        <input type="text" name="email_or_phone_no" value={signup_details.email_or_phone_no || "" } onChange={handleChange} className={styles.login_username} placeholder="Email or Phone no."/>
                    </label>
                    <label>
                        Password:
                        <input type="password" name="password" value={signup_details.password || "" } onChange={handleChange} className={styles.login_password} placeholder="Password"/>
                    </label>
                    <div className={styles.forget_password_prompt}><a href="#" className={styles.forgot_password}>Forgot password?</a></div>
                <div className={styles.sign_up_prompt}><span>Already a member? </span> <a href="#" className={styles.sign_up}>Login</a></div>
                <button id="signup_continue_btn" className={styles.login_continue_btn} type="submit">Signup</button>
                </form>
            </div>
            
            </div>
        </div>
      )
    }
  </>
)
}

export default Signup;