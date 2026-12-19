import { useNavigate } from 'react-router-dom';
import { useLang } from '../i18n/LanguageContext';
import LanguageSwitcher from './LanguageSwitcher';

function DashboardHeader() {
  const navigate = useNavigate();
  const { t, tRole } = useLang();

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
        <span>{user ? `${user.name} (${tRole(user.role)})` : ''}</span>
        <LanguageSwitcher />
        <button className="btn-outline-light" onClick={logout}>{t('nav.logout')}</button>
      </div>
    </header>
  );
}

export default DashboardHeader;
