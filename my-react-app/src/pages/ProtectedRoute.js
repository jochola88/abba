import { Navigate, Outlet} from 'react-router-dom';
const ProtectedRoute = ({ isAuthenticated }) => {
  return isAuthenticated ? <Outlet/> : <Navigate to="/accounts/login" replace/>
}
export default ProtectedRoute;