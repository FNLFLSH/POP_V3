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
      // Verify token by making a request to a protected endpoint
      const response = await api.get('/api/host/events');
      // If we get here, user is authenticated
      setUser({ role: 'host' });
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
            <button onClick={handleLogout} className="nav-link logout">
              Logout
            </button>
          )}
        </div>
      </header>
      <main className="host-main">
        {children}
      </main>
    </div>
  );
}

