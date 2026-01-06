import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './components/Home';
import EventLanding from './components/attendee/EventLanding';
import Checkout from './components/attendee/Checkout';
import PurchaseSuccess from './components/attendee/PurchaseSuccess';
import TicketView from './components/attendee/TicketView';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Home */}
        <Route path="/" element={<Home />} />
        
        {/* Attendee Flow */}
        <Route path="/events/:eventId" element={<EventLanding />} />
        <Route path="/checkout/:eventId" element={<Checkout />} />
        <Route path="/purchase-success" element={<PurchaseSuccess />} />
        <Route path="/tickets/:ticketId" element={<TicketView />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
