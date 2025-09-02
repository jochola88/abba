import {useState, useContext,useEffect, useRef} from 'react';
import styles from '../css/Signup2.module.css';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
// import DateSelector from './DateSelector';
import validator from 'validator';
// import CustomSelect from './CustomSelect';
import Select from "react-select";

function Signup2(){

const [dob, setDob] = useState({ day: null, month: null, year: null });
// Days: 1 - 31
  const days = Array.from({ length: 31 }, (_, i) => ({
    value: i + 1,
    label: i + 1
  }));


  // Months: Jan - Dec
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ].map((month, i) => ({ value: i + 1, label: month }));

  // Years: from current year - 100 to current year
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 100 }, (_, i) => ({
    value: currentYear - i,
    label: currentYear - i
  }));

  // Handler for setting state
  const handleDOBChange = (field, selectedOption) => {
    console.log(dob);
    setDob((prev) => ({ ...prev, [field]: selectedOption }));
  };


const navigate = useNavigate();
const [signupDetails, setSignupDetails] = useState({
  full_name:'',
  username:'',
  phone_no_or_email:'',
  password:''
});
const [isDoSignup, setIsDoSignup] = useState(false);
const [isSignupDisabled, setIsSignupDisabled] = useState(true);//set to true once all Signup details are provided and user submits
// const [doSignup, setDoSignup] = useState(false);//set to true once all registration details are provided and user is ready to submit
// const [isPasswordLabelVisible, setIsPasswordLabelVisible] = useState(false);
// const [isUsernameLabelVisible, setIsUsernameLabelVisible] = useState(false);
// const [isFullnameLabelVisible, setIsFullnameLabelVisible] = useState(false);
// const [isEmailLabelVisible, setIsEmailLabelVisible] = useState(false);

const [isPasswordValid, setIsPasswordValid] = useState(false);
const [isUsernameValid, setIsUsernameValid] = useState(false);
const [isFullnameValid, setIsFullnameValid] = useState(false);
const [isEmailValid, setIsEmailValid] = useState(false);
const [isDobValid, setIsDobValid] = useState(false);

//Label String
const [passwordLabel, setPasswordLabel] = useState('');
const [usernameLabel, setUsernameLabel] = useState('');
const [fullnameLabel, setFullnameLabel] = useState('');
const [emailLabel, setEmailLabel] = useState('');
const [dobLabel, setDobLabel] = useState('');


const [isUsernameError, setIsUsernameError] = useState(false);

// const [query, setQuery] = useState("");
const [results, setResults] = useState({exists:false});

// used for username tracking
const controllerRef = useRef(null);
const debounceRef = useRef(null);

//used for email tracking
const controllerRef2 = useRef(null);
const debounceRef2 = useRef(null);


// checks if the username already exists
  useEffect(() => {
    
    // Clear any previous debounce timer
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    // Cancel the previous request if still running
    if (controllerRef.current) {
      controllerRef.current.abort();
    }

    if (!signupDetails.username.trim()) {
      setUsernameLabel('');
      return;
    }

     // if the username is less two characters, just ignore
      let userLength = signupDetails.username.trim().length;
      if(userLength < 2) return;

    // Delay the request by 500ms
    debounceRef.current = setTimeout(() => {
      const controller = new AbortController();
      controllerRef.current = controller;
      let query_url = 'http://localhost:3000/api/user/exists';
     
     
  
      axios
        .get(query_url, {
          params: { q: signupDetails.username },
          signal: controller.signal,
        })
        .then((res) => {
          setResults(res.data);
          console.log(res.data);
          if(res.data.exists === true){
            setUsernameLabel('Username already exists');
            setIsUsernameError(true);
          }else{
            // setUsernameLabel('Use only numbers, letters, underscores and full stops');
            setUsernameLabel('');
            setIsUsernameError(false);
            console.log('username does not exists');
          }
        })
        .catch((err) => {
          if (err.name === "CanceledError") {
            console.log("Request canceled");
          } else {
            console.error(err);
          }
        });
    }, 500); // Delay time in ms

    // Cleanup on unmount
    return () => {
      clearTimeout(debounceRef.current);
      if (controllerRef.current) {
        controllerRef.current.abort();
      }
    };
  }, [signupDetails.username]);

  //Checks if the email already exists
    useEffect(() => {
    
    // Clear any previous debounce timer
    if (debounceRef2.current) {
      clearTimeout(debounceRef2.current);
    }

    // Cancel the previous request if still running
    if (controllerRef2.current) {
      controllerRef2.current.abort();
    }

    if (!signupDetails.phone_no_or_email.trim()) {
      setEmailLabel('');
      return;
    }

    //check if it is a valid email
    let email = signupDetails.phone_no_or_email;
    if (!validator.isEmail(email)) {
      setEmailLabel('');
      return;
    }


    // Delay the request by 500ms
    debounceRef2.current = setTimeout(() => {
      const controller = new AbortController();
      controllerRef2.current = controller;
      let query_url = 'http://localhost:3000/api/email/exists';
     
     
  
      axios
        .get(query_url, {
          params: { q: signupDetails.phone_no_or_email },
          signal: controller.signal,
        })
        .then((res) => {
          //setResults(res.data);
          console.log(res.data);
          if(res.data.exists === true){
            setEmailLabel('Email already exists');
          }else{
            // setUsernameLabel('Use only numbers, letters, underscores and full stops');
            setEmailLabel('');
            console.log('Email does not exists');
          }
        })
        .catch((err) => {
          if (err.name === "CanceledError") {
            console.log("Request canceled");
          } else {
            console.error(err);
          }
        });
    }, 500); // Delay time in ms

    // Cleanup on unmount
    return () => {
      clearTimeout(debounceRef.current);
      if (controllerRef.current) {
        controllerRef.current.abort();
      }
    };
  }, [signupDetails.phone_no_or_email]);

// const {showSignupPage,updateShowSignupPage} = useContext(AppContext);
useEffect(()=>{
  // const signup_btn = document.getElementById('signup_btn');
  const isDisabled = !(Boolean(signupDetails.username) && Boolean(signupDetails.password) && Boolean(signupDetails.full_name) && Boolean(signupDetails.phone_no_or_email));
  //Enable or Disable the signup button
  setIsSignupDisabled(isDisabled);

},[signupDetails.username,signupDetails.password,signupDetails.full_name,signupDetails.phone_no_or_email]);

// handle Birthdate Select changes
const handleDateChange = (date) => {
    console.log('Selected date:', date);
  };

// useEffect(()=>{
//   async function register_user(){
//     const registration_data = {
//       full_name:signupDetails.full_name,
//       username:signupDetails.username,
//       email_or_phone_no:signupDetails.phone_no_or_email,
//       password:signupDetails.password
//     };
//     console.log(registration_data);
//     const post_headers = {
//     headers:{
//       'Content-Type':'application/json'
//     }
//   }
//     setIsDoSignup(false);//disable the signup button
//     setSignupDetails({});//remove the signup details
//     const signup_url = "http://localhost:3000/register";
//     const {data} = await axios.post(signup_url,registration_data,post_headers);
//     alert('user registered successfully');
//     navigate('/accounts/login',{replace:true});
//     console.log(data);
//   }//end async
//   if(isDoSignup)
//     register_user();
// }, [isDoSignup]);

// const handleSubmit = (e) => {
//   e.preventDefault();
//   // setIsDoSignup(true);
// };

//validate Username
function validateUsername(){
  if(signupDetails.username.trim() === ''){
    setUsernameLabel('Username is required');
    setIsUsernameValid(false);
    return;
  }

  if(signupDetails.username.trim().length <= 1){
    setUsernameLabel('Username should be atleast 2 characters');
    setIsUsernameValid(false);
    return;
  }
  setIsUsernameValid(true);
  setUsernameLabel('');
}

//validate Full Name
function validateFullname(){
  if(signupDetails.full_name.trim() === ''){
    setFullnameLabel('Full Name is required');
    setIsFullnameValid(false);
    return;
  }

  if(signupDetails.full_name.trim().length <= 1){
    setFullnameLabel('Full Name should be atleast 2 characters');
    setIsFullnameValid(false);
    return;
  }
  setIsFullnameValid(true);
  setFullnameLabel('');
}

//validate password
function validatePassword(){
  if(signupDetails.password.trim() === ''){
    setPasswordLabel('Password is required');
    setIsPasswordValid(false);
    return;
  }

  if(signupDetails.password.trim().length <= 1){
    setPasswordLabel('Password should be atleast 2 characters');
    setIsPasswordValid(false);
    return;
  }
  setIsPasswordValid(true);
  setPasswordLabel('');
}
//validate email
function validateEmail(){
  if(signupDetails.phone_no_or_email.trim() === ''){
    setEmailLabel('Email is required');
    setIsEmailValid(false);
    return;
  }
  const email = signupDetails.phone_no_or_email.trim();
  const isValid = validator.isEmail(email);
  if(!isValid){
    setEmailLabel('Enter a valid Email Address');
    setIsEmailValid(false);
    return;
  }
  setIsEmailValid(true);
  setEmailLabel('');
}

//Check if DOB selected and valid
function validateDob(){
 if(dob.day === null || dob.day?.value === ''){
  setIsDobValid(false);
  setDobLabel('Select a valid Date of birth');
  return;
 }

 if(dob.month === null || dob.month?.value === ''){
  setIsDobValid(false);
  setDobLabel('Select a valid Date of birth');
  return;
 }

 if(dob.year === null || dob.year?.value === ''){
  setIsDobValid(false);
  setDobLabel('Select a valid Date of birth');
  return;
 }

 const birthDateStr = new Date(dob.year.value,dob.month.value - 1,dob.day.value).toISOString().split('T')[0];
 const [y1,m1,d1] = birthDateStr.split('-').map(Number);
 const birthDate = new Date(y1,m1-1,d1);
  
 const currentDateStr = new Date().toISOString().split('T')[0];
 const [y2,m2,d2] = currentDateStr.split('-').map(Number);
 const currentDate = new Date(y2,m2-1,d2);
 // check if the user is atleast 10 years
 const yearDiff = getYearDifference(currentDate,birthDate);
 if(yearDiff < 10){
  setIsDobValid(false);
  setDobLabel('User must be atleast 10 years old');
  return;
 }
setIsDobValid(true);
setDobLabel('');
return;

}

//get the Date of birth as a string
function getDobString(){
  const birthDateStr = new Date(dob.year.value,dob.month.value - 1,dob.day.value).toISOString().split('T')[0];
  return birthDateStr;
}

//Validate Email
function validateEmail(){
  if(signupDetails.phone_no_or_email.trim() === ''){
    setEmailLabel('Email is required');
    setIsEmailValid(false);
    return;
  }
  const email = signupDetails.phone_no_or_email.trim();
  const isValid = validator.isEmail(email);
  if(!isValid){
    setEmailLabel('Enter a valid Email Address');
    setIsEmailValid(false);
    return;
  }
  setIsEmailValid(true);
  setEmailLabel('');
}

// calls all validate utility functions
function validateForm(){
  validateUsername();
  validatePassword();
  validateFullname();
  validateEmail();
  validateDob();
}

// Register the user
  async function register_user(){
    const registration_data = {
      full_name:signupDetails.full_name,
      username:signupDetails.username,
      email_or_phone_no:signupDetails.phone_no_or_email,
      password:signupDetails.password,
      dob:getDobString()
    };
    console.log(registration_data);
    const post_headers = {
    headers:{
      'Content-Type':'application/json'
    }
  }
    // setIsDoSignup(false);//disable the signup button
    // setSignupDetails({});//remove the signup details
    const signup_url = "http://localhost:3000/register";
    const {data} = await axios.post(signup_url,registration_data,post_headers);
    alert('user registered successfully');
    navigate('/accounts/login',{replace:true});
    console.log(data);
  }//end async
  


// const handleSubmit = (e) => {
//   e.preventDefault();
//   // setIsDoSignup(true);
// };

const handleSubmit = (e) => {
  e.preventDefault();
  validateForm();
  if(!isPasswordValid || !isUsernameValid || !isFullnameValid || !isEmailValid){
    return;
  }
};

// get the year difference between dates
function getYearDifference(d1, d2) {
  let diff = d1.getFullYear() - d2.getFullYear();
  if (
    d1.getMonth() < d2.getMonth() ||
    (d1.getMonth() === d2.getMonth() && d1.getDate() < d2.getDate())
  ) {
    diff--;
  }
  return diff;
}

const handleChange = (e) => {
  const name = e.target.name;
  const value = e.target.value;
  setSignupDetails((details) => {
    // switch(name){
    //   case 'username': validateUsername();
    //   break;
    //   case 'password': validatePassword();
    //   break;
    //   case 'phone_no_or_email': validateEmail();
    //   break;
    //   case 'full_name': validateFullname();
    // }
    return {
    ...details, [name]:value
  }});
};

return (
       <div className={styles.wrapper_container}>
          <div className={styles.signup_content}>
            <div className={styles.signup_details}>
                <div className={styles.app_title}>Paropo</div>
                {/* <div className={styles.app_motto}>Where content sparks questions and questions spark community.</div> */}
                <div className={styles.app_motto}>See. Question. Connect.</div>
                {/* <button className={styles.fb_login}>Continue with Facebook</button> */}
                {/* <button className={styles.google_login}>Continue with Google</button> */}
                <div className={styles.divider}>Sign Up</div>
                <form className={styles.signup_form} onSubmit={handleSubmit}>
                  { emailLabel && <label htmlFor="phone_no_or_email" style={{color:'red'}}>{emailLabel}</label> }
                  <input id="phone_no_or_email" type="text" name="phone_no_or_email" value={signupDetails.phone_no_or_email || ""} onChange={handleChange}  placeholder="Email or Phone No." style={{outline:emailLabel ? '1px solid red':''}}/>
                  { passwordLabel && <label htmlFor="password" style={{color:'red'}}>{passwordLabel}</label> }
                  <input id="password" type="password" name="password" value={signupDetails.password || ""} onChange={handleChange} placeholder="Password" autocomplete="new-password" style={{outline:passwordLabel ? '1px solid red':''}}/>
                  { fullnameLabel && <label htmlFor="full_name" style={{color:'red'}}>{fullnameLabel}</label> }
                  <input id="full_name" type="text" name="full_name" value={signupDetails.full_name || ""} onChange={handleChange}  placeholder="Full Name" style={{outline:fullnameLabel ? '1px solid red':''}}/>
                  { usernameLabel && <label htmlFor="username" style={{color:isUsernameError ? 'red': 'blue', fontSize:'10px'}}>{usernameLabel}</label> }
                  <input id="username" type="text" name="username" value={signupDetails.username || ""} onChange={handleChange} placeholder="Username" style={{outline:usernameLabel ? '1px solid red':''}}/>
                  <div style={{marginBottom:5}}>Date of Birth</div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <Select
                      options={days}
                      value={dob.day}
                      onChange={(option) => handleDOBChange("day", option)}
                      placeholder="Day"
                    />
                    <Select
                      options={months}
                      value={dob.month}
                      onChange={(option) => handleDOBChange("month", option)}
                      placeholder="Month"
                    />
                    <Select
                      options={years}
                      value={dob.year}
                      onChange={(option) => handleDOBChange("year", option)}
                      placeholder="Year"
                    />
                </div>
                { dobLabel && <label style={{color:'red'}}>{dobLabel}</label> }
                  <div className={styles.contact_upload}>People who use our service may have uploaded your contact information to Paropo. <a href="">Learn More</a></div>
                  <div className={styles.user_agreement}>By signing up, you agree to our <a href="#">Terms</a> , <a href="">Privacy Policy</a> and <a href="">Cookies Policy</a> .</div>
                  {/* <button id="signup_btn" type="submit" disabled={isSignupDisabled} onClick={(e)=>{setIsDoSignup(true)}}>Sign Up</button> */}
                  {/* <button id="signup_btn" type="submit"  onClick={(e)=>{setIsDoSignup(true)}}>Sign Up</button> */}
                  <button id="signup_btn" type="submit"  onClick={register_user}>Sign Up</button>
                </form>

            </div>
            <div className={styles.login}>
              <div>Have an account?</div>
              <div><a href="#" onClick={(e)=>{e.preventDefault(); navigate('/accounts/login',{replace:true})}}>Login</a></div>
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

export default Signup2;

