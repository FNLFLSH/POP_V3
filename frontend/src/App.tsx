import { BrowserRouter, Routes, Route } from 'react-router-dom';
import EventLanding from './components/attendee/EventLanding';
import Checkout from './components/attendee/Checkout';
import PurchaseSuccess from './components/attendee/PurchaseSuccess';
import TicketView from './components/attendee/TicketView';
import EventOverview from './components/host/EventOverview';
import AttendeeList from './components/host/AttendeeList';
import GlobalAnalytics from './components/admin/GlobalAnalytics';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Attendee Routes */}
        <Route path="/events/:eventId" element={<EventLanding />} />
        <Route path="/checkout/:eventId" element={<Checkout />} />
        <Route path="/purchase-success" element={<PurchaseSuccess />} />
        <Route path="/tickets/:ticketId" element={<TicketView />} />
        
        {/* Host Routes */}
        <Route path="/host/events" element={<EventOverview />} />
        <Route path="/host/events/:id" element={<EventOverview />} />
        <Route path="/host/events/:id/attendees" element={<AttendeeList />} />
        
        {/* Admin Routes */}
        <Route path="/admin/analytics" element={<GlobalAnalytics />} />
        
        {/* Default */}
        <Route path="/" element={<div>POP Tickets</div>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
