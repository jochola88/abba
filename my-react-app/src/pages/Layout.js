import { Outlet, useLocation } from "react-router-dom";
import { createContext,useState } from "react"
import Header from "./Header";
import Sidebar from "./Sidebar";
import Login from "./Login.js"
import Signup from "./Signup.js"

const AppContext = createContext();
export default function Layout() {
 const [showLoginPage, toggleShowLoginPage] = useState(false);
 const [showSignupPage, toggleShowSignupPage] = useState(false);

 const updateShowLoginPage = () => toggleShowLoginPage(!showLoginPage);
 const updateShowSignupPage = () => toggleShowSignupPage(!showSignupPage);
 const context_object = {showLoginPage,showSignupPage,updateShowLoginPage,updateShowSignupPage}
  return (
    <AppContext.Provider value={context_object}>
      <Header />
      <div className="container">
        <div>
          <Sidebar />
        </div>
        <main className="main">
          <Outlet /> {/* This acts as the 'main' outlet */}
        </main>
      </div>
      <Login/>
      <Signup/>
      </AppContext.Provider>
  );
}

export {AppContext}
