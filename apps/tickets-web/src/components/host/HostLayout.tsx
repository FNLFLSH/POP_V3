import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../../utils/api';
import './HostLayout.css';

interface HostLayoutProps {
  children: React.ReactNode;
}

export default function HostLayout({ children }: HostLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  
  const isCreateEventPage = location.pathname === '/host/create-event';
  const isProfilePage = location.pathname === '/host/profile';

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/');
      return;
    }

    try {
      // Verify token and get user info
      const [eventsResponse, userResponse] = await Promise.all([
        api.get('/api/host/events'),
        api.get('/api/host/me').catch(() => null) // Fallback if endpoint doesn't exist yet
      ]);
      
      // If we get here, user is authenticated
      if (userResponse?.data?.user) {
        setUser(userResponse.data.user);
      } else {
        setUser({ role: 'host' });
      }
      setLoading(false);
    } catch (error: any) {
      console.error('Auth check failed:', error);
      console.error('Error details:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      // Token invalid or not host
      localStorage.removeItem('token');
      navigate('/');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/');
  };

  const getUserDisplayName = () => {
    if (user?.email) {
      // Extract name from email (part before @) or use email
      const emailPart = user.email.split('@')[0];
      return emailPart.charAt(0).toUpperCase() + emailPart.slice(1);
    }
    return 'User';
  };

  const getUserInitial = () => {
    if (user?.email) {
      return user.email.charAt(0).toUpperCase();
    }
    return 'U';
  };

  if (loading) {
    return (
      <div className="host-layout">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="host-layout">
      <header className="host-header">
        <div className={`host-header-content ${isCreateEventPage ? 'centered' : ''}`}>
          <h1 
            className="host-logo" 
            onClick={() => navigate('/host')}
            style={{ cursor: 'pointer' }}
          >
            POP
          </h1>
          {!isCreateEventPage && (
            <div className="header-actions">
              <div 
                className="profile-button-container"
                onClick={() => navigate('/host/profile')}
              >
                <button className="profile-button">
                  {getUserInitial()}
                </button>
                <span className="profile-name">{getUserDisplayName()}</span>
              </div>
              <button onClick={handleLogout} className="nav-link logout">
                Logout
              </button>
            </div>
          )}
        </div>
      </header>
      <main className="host-main">
        {children}
      </main>
    </div>
  );
}

