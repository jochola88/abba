import React from 'react';
import 'remixicon/fonts/remixicon.css';
import ReactDOM from 'react-dom/client';
import './App.css';
import Main from './pages/Main'
// import Blogs from './pages/Blogs'
// import Contact from './pages/Main'
import Layout from './pages/Layout'
import NoPage from './pages/NoPage'
import Login from './pages/Login'
// import Signup from './pages/Signup'
import Signup2 from './pages/Signup2'
import CreatePost from './pages/CreatePost'
import Login2 from './pages/Login2'
import VerifyAccount from './pages/VerifyAccount'
import ReviewPost from './pages/ReviewPost'
// import Tiptap from './Tiptap.tsx'
// import SimpleTiptap from './pages/SimpleTiptap'
import Dashboard from './pages/Dashboard';
import ProtectedRoute from './pages/ProtectedRoute'
import usePostStore from './stores/PostStore';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import reportWebVitals from './reportWebVitals';


// const PrivateRoute = ({ children }) => {
//   return localStorage.getItem("token") ? children : <Navigate to="/signup" />;
// };


// const App = () => {
//   return (
//       <Tiptap />
//   )
// }


// export default function App() {
//   return (
//     <BrowserRouter>
//       <Routes>
//         <Route path="/" element={<App />} />
//       </Routes>
//     </BrowserRouter>
//   );
// }

export default function App() {
  const isAuthenticated = () => {
    // const user = localStorage.getItem("user");
    // if(user){
    //   const token = JSON.parse(user).token;
    //   if(token) return true;
    // }
    // return false;
    const isLoggedIn = usePostStore.getState().isAuthenticated;
    return isLoggedIn;
  }
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Main/>} />
          <Route path="post/rwl" element={<ReviewPost/>} />
          {/* <Route path="login" element={<Login/>}/> */}
          <Route path="nopage" element={<NoPage />} />
          <Route element={<ProtectedRoute  isAuthenticated={ isAuthenticated() } />} >
            <Route path="post/create" element={<CreatePost/>}/>
          </Route>
        </Route>

        <Route path="/accounts/signup" element={<Signup2 />} />
        <Route path="/accounts/login" element={<Login2 />} />
        <Route path="/api/account/verify" element={<VerifyAccount/>} />

      </Routes>
    </BrowserRouter>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
