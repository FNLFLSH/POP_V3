import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import './AdminLayout.css';

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/admin/login');
      return;
    }

    try {
      // Verify token by making a request to a protected endpoint
      const response = await api.get('/api/admin/analytics');
      // If we get here, user is authenticated
      setUser({ role: 'admin' }); // You can decode token to get user info
      setLoading(false);
    } catch (error: any) {
      // Token invalid or not admin
      localStorage.removeItem('token');
      navigate('/admin/login');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/admin/login');
  };

  if (loading) {
    return (
      <div className="admin-layout">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="admin-layout">
      <header className="admin-header">
        <div className="admin-header-content">
          <h1 className="admin-logo">POP Admin</h1>
          <nav className="admin-nav">
            <button onClick={() => navigate('/admin')} className="nav-link">
              Dashboard
            </button>
            <button onClick={() => navigate('/admin/create-event')} className="nav-link">
              Create Event
            </button>
            <button onClick={handleLogout} className="nav-link logout">
              Logout
            </button>
          </nav>
        </div>
      </header>
      <main className="admin-main">
        {children}
      </main>
    </div>
  );
}

