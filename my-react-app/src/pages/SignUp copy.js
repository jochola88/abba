import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const SignUp = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstname, setFirstname] = useState("");
  const [lastname, setLastname] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
        console.log({password,email,firstname,lastname,password})
      const response = await axios.post("http://localhost:3000/register", { email, password,firstname,lastname,username });
      
      // Store JWT token in localStorage
    //   localStorage.setItem("token", response.data.token);
    //   localStorage.setItem("user", JSON.stringify(response.data.user));

    //   alert("Signup Successful!");
      navigate("/dashboard"); // Redirect after signup
    } catch (error) {
      setError(error.response?.data?.error || "Signup failed");
    }
  };

  return (
    <div className="">
      <div className="">
        <h2 className="">Sign Up</h2>
        
        {error && <p className="">{error}</p>}

        <form onSubmit={handleSubmit} className="">
        <div>
            <label className="">First Name</label>
            <input
              type="text"
              className=""
              placeholder="Enter your First Name"
              value={firstname}
              onChange={(e) => setFirstname(e.target.value)}
            />
          </div>
          <div>
          <label className="">Last Name</label>
            <input
              type="text"
              className=""
              placeholder="Enter your Last Name"
              value={lastname}
              onChange={(e) => setLastname(e.target.value)}
            />
          </div>
          <div>
            <label className="">Email</label>
            <input
              type="email"
              className=""
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="">Password</label>
            <input
              type="password"
              className=""
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button 
            type="submit" 
            className=""
          >
            Sign Up
          </button>
        </form>
      </div>
    </div>
  );
};

export default SignUp;