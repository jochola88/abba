import {useState, useContext,useEffect} from 'react'
import {AppContext} from './Layout'
import '../LoginPopup.css'

function LoginPopup(){
const [login_details, set_login_details] = useState({});
const {showLoginPage,updateShowLoginPage} = useContext(AppContext);
useEffect(()=>{
  const login_continue_btn = document.getElementById('login_continue_btn');
  const is_login_continue = Boolean(login_details.username) && Boolean(login_details.password);
  //Enable or Disable the login continue button
  if(login_continue_btn)
    login_continue_btn.disabled = !is_login_continue;
},[login_details.username,login_details.password])
const handleLogin = (e) => {
  e.preventDefault();
  alert(`${login_details.username},${login_details.password}`);
  set_login_details({});
};

const handleChange = (e) => {
  const name = e.target.name;
  const value = e.target.value;
  set_login_details((details) => ({
    ...details, [name]:value
  }));
 
};

return (
  <>
    {
      showLoginPage && (
      
        <div className="popup" onClick={updateShowLoginPage}>
          
            <div className="popup-inner"  onClick={(e)=> e.stopPropagation()}>
              <div className="login-dialog-close-wrapper">
                <button className='login-dialog-close' onClick={updateShowLoginPage}>&times;</button>
              </div>
              
              <div className="pp-cc">
                <h2 className="login-header">Log In</h2>
                <div>
                By continuing, you agree to our <a href="#" className="login-user-agreement">User Agreement</a> and acknowledge that you understand the <a href="#" className="login-privacy-policy">Privacy Policy</a>.
                </div>
                <button className="google-btn">
                  <img src="/google_logo.png" alt="G" />
                  <span>Continue with Google</span>
              </button>
              <button className="facebook-btn">
                  <img src="/facebook_logo.png" alt="f" />
                  <span>Continue with Facebook</span>
              </button>

              <div className="divider">
                <span>or continue with</span>
              </div>

                <form onSubmit={handleLogin}>
                    <label>
                        Username:
                        <input type="text" name='username' value={login_details.username || "" } onChange={handleChange} className="login-username" placeholder="Email, Phone no. or Username"/>
                    </label>
                    <label>
                        Password:
                        <input type="password" name='password' value={login_details.password || "" } onChange={handleChange} className="login-password" placeholder="Password"/>
                    </label>
                    <div className="forget-password-prompt"><a href="#" className="forgot-password">Forgot password?</a></div>
                <div className="sign-up-prompt"><span>New to oneChat? </span> <a href="#" className="sign-up">Sign Up</a></div>
                <button id="login_continue_btn" className="login-continue-btn" type='submit'>Login</button>
                </form>
            </div>
            
            </div>
        </div>
      )
    }
  </>
)
}

export default LoginPopup;