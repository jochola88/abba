import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const response = await axios.post("http://localhost:5000/api/login", { email, password });

      // Store JWT token in localStorage
      localStorage.setItem("token", response.data.token);
      localStorage.setItem("user", JSON.stringify(response.data.user));

      alert("Login Successful!");
      navigate("/dashboard", {replace:true}); // Redirect after login
    } catch (error) {
      setError(error.response?.data?.error || "Login failed");
    }
  };

  return (
    <div className="">
      <div className="">
        <h2 className="">Login</h2>
        
        {error && <p className="">{error}</p>}

        <form onSubmit={handleSubmit} className="">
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
            Login
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;