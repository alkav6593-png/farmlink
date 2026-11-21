import { Navigate } from 'react-router-dom';

function ProtectedRoute({ role, children }) {
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem('farmlinkUser'));
  } catch {
    user = null;
  }

  if (!user || user.role !== role) {
    return <Navigate to="/" replace />;
  }
  return children;
}

export default ProtectedRoute;
