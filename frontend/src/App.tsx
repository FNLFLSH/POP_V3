import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './components/Home';
import EventLanding from './components/attendee/EventLanding';
import Checkout from './components/attendee/Checkout';
import PurchaseSuccess from './components/attendee/PurchaseSuccess';
import TicketView from './components/attendee/TicketView';
import AdminLayout from './components/admin/AdminLayout';
import AdminDashboard from './components/admin/AdminDashboard';
import EventCreator from './components/admin/EventCreator';
import AdminLogin from './components/admin/AdminLogin';
import HostLogin from './components/host/HostLogin';
import HostLayout from './components/host/HostLayout';
import HostDashboard from './components/host/HostDashboard';
import HostEventCreator from './components/host/HostEventCreator';
import Profile from './components/host/Profile';
import ForgotPassword from './components/host/ForgotPassword';
import ResetPassword from './components/host/ResetPassword';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Host Routes - Root path shows host login */}
        <Route path="/" element={<HostLogin />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route
          path="/host"
          element={
            <HostLayout>
              <HostDashboard />
            </HostLayout>
          }
        />
        <Route
          path="/host/create-event"
          element={
            <HostLayout>
              <HostEventCreator />
            </HostLayout>
          }
        />
        <Route
          path="/host/profile"
          element={
            <HostLayout>
              <Profile />
            </HostLayout>
          }
        />

        {/* Attendee Flow */}
        <Route path="/public" element={<Home />} />
        <Route path="/events/:eventId" element={<EventLanding />} />
        <Route path="/checkout/:eventId" element={<Checkout />} />
        <Route path="/purchase-success" element={<PurchaseSuccess />} />
        <Route path="/tickets/:ticketId" element={<TicketView />} />
        
        {/* Admin Routes */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin"
          element={
            <AdminLayout>
              <AdminDashboard />
            </AdminLayout>
          }
        />
        <Route
          path="/admin/create-event"
          element={
            <AdminLayout>
              <EventCreator />
            </AdminLayout>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
