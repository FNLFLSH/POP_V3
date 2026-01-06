import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import './AttendeeList.css';

export default function AttendeeList() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [attendees, setAttendees] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;

    const loadAttendees = async () => {
      try {
        const params = searchQuery ? { search: searchQuery } : {};
        const res = await api.get(`/api/host/events/${id}/attendees`, { params });
        setAttendees(res.data.attendees);
      } catch (err) {
        console.error('Failed to load attendees:', err);
      } finally {
        setLoading(false);
      }
    };

    loadAttendees();
  }, [id, searchQuery]);

  const handleExportCSV = () => {
    const headers = ['Name', 'Ticket Type', 'Phone', 'Email', 'Checked In', 'Purchase Date'];
    const rows = attendees.map((a) => [
      `${a.first_name} ${a.last_name}`,
      a.ticket_type,
      a.phone || '',
      a.email || '',
      a.checked_in ? 'Yes' : 'No',
      new Date(a.purchased_at).toLocaleDateString(),
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendees-${id}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="attendee-list">
        <div className="loading">Loading attendees...</div>
      </div>
    );
  }

  return (
    <div className="attendee-list">
      <div className="attendee-list-container">
        <div className="list-header">
          <button onClick={() => navigate(`/host/events/${id}`)} className="back-btn">
            ← Back to Event
          </button>
          <h1>Attendees</h1>
        </div>

        <div className="list-controls">
          <div className="search-bar">
            <input
              type="text"
              placeholder="Search attendees..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="action-buttons">
            <button onClick={handleExportCSV} className="export-btn">
              Export CSV
            </button>
            <button className="message-btn" disabled>
              Message Attendees
            </button>
          </div>
        </div>

        <div className="attendees-table">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Ticket Type</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Checked In</th>
                <th>Purchase Date</th>
              </tr>
            </thead>
            <tbody>
              {attendees.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty-state">
                    No attendees found
                  </td>
                </tr>
              ) : (
                attendees.map((attendee) => (
                  <tr key={attendee.id}>
                    <td>
                      {attendee.first_name} {attendee.last_name}
                    </td>
                    <td>{attendee.ticket_type}</td>
                    <td>{attendee.phone || '-'}</td>
                    <td>{attendee.email || '-'}</td>
                    <td>
                      <span className={attendee.checked_in ? 'checked-in' : 'not-checked-in'}>
                        {attendee.checked_in ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td>{new Date(attendee.purchased_at).toLocaleDateString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

