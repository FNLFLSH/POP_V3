import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import './Profile.css';

export default function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUserInfo();
  }, []);

  const loadUserInfo = async () => {
    try {
      const response = await api.get('/api/host/me');
      setUser(response.data.user);
    } catch (error) {
      console.error('Failed to load user info:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="profile-page">
        <div className="loading">Loading profile...</div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="profile-container">
        <h1 className="profile-title">Profile</h1>
        
        <div className="profile-content">
          <div className="profile-section">
            <h2>Account Information</h2>
            <div className="profile-info">
              <div className="info-item">
                <label>Email</label>
                <p>{user?.email || 'N/A'}</p>
              </div>
              <div className="info-item">
                <label>Role</label>
                <p>{user?.role || 'N/A'}</p>
              </div>
            </div>
          </div>

          <div className="profile-section">
            <h2>Additional Information</h2>
            <p className="placeholder-text">
              More profile information will be added here later.
            </p>
          </div>
        </div>

        <button 
          onClick={() => navigate('/host')} 
          className="back-button"
        >
          Back to Dashboard
        </button>
      </div>
    </div>
  );
}

