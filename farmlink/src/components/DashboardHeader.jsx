import { useNavigate } from 'react-router-dom';

function DashboardHeader() {
  const navigate = useNavigate();

  let user = null;
  try {
    user = JSON.parse(localStorage.getItem('farmlinkUser'));
  } catch {
    user = null;
  }

  const logout = () => {
    localStorage.removeItem('farmlinkUser');
    navigate('/');
  };

  return (
    <header className="dash-header">
      <div className="dash-brand">FarmLink</div>
      <div className="dash-user">
        <span>{user ? `${user.name} (${user.role})` : ''}</span>
        <button className="btn-outline-light" onClick={logout}>Logout</button>
      </div>
    </header>
  );
}

export default DashboardHeader;
