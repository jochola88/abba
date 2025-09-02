import React from "react";
import { useNavigate } from "react-router-dom";

const Dashboard = () => {
//   const user = JSON.parse(localStorage.getItem("user"));
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/signup");
  };

  return (
    <div className="">
      {/* <h1 className="">Welcome, {user?.email}</h1> */}
      <h1 className="">Welcome, Jacob</h1>
      <button 
        className=""
        onClick={handleLogout}
      >
        Logout
      </button>
    </div>
  );
};

export default Dashboard;