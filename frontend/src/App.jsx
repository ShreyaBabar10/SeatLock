import { Routes, Route, Link } from 'react-router-dom';
import { Ticket, ArrowLeft } from 'lucide-react';

import MainLayout from './components/layout/MainLayout';
import ProtectedRoute from './components/common/ProtectedRoute';
import ScrollToTop from './components/common/ScrollToTop';

import Home from './pages/Home';
import Events from './pages/Events';
import EventDetails from './pages/EventDetails';

import Login from './pages/Login';
import Register from './pages/Register';

import SeatSelection from './pages/SeatSelection';
import Checkout from './pages/Checkout';
import Confirmation from './pages/Confirmation';
import MyBookings from './pages/MyBookings';

import AdminDashboard from './pages/admin/AdminDashboard';

function NotFound() {
  return (
    <div className="page-container py-24 text-center">

      <Ticket
        size={55}
        className="mx-auto text-primary-light mb-7"
      />

      <p className="text-7xl font-extrabold gradient-text">
        404
      </p>

      <h1 className="text-3xl font-extrabold mt-5">
        Page not found
      </h1>

      <p className="text-muted mt-4">
        The page you are looking for does not exist.
      </p>

      <Link to="/" className="btn-primary mt-8">
        <ArrowLeft size={18} />
        Back to Home
      </Link>

    </div>
  );
}

export default function App() {
  return (
    <>
      <ScrollToTop />

      <Routes>

        <Route element={<MainLayout />}>

          {/* Public Routes */}

          <Route index element={<Home />} />

          <Route
            path="events"
            element={<Events />}
          />

          <Route
            path="events/:eventId"
            element={<EventDetails />}
          />

          <Route
            path="login"
            element={<Login />}
          />

          <Route
            path="register"
            element={<Register />}
          />

          {/* Customer-Only Protected Routes */}

          <Route element={<ProtectedRoute customerOnly />}>

            <Route
              path="events/:eventId/seats"
              element={<SeatSelection />}
            />

            <Route
              path="checkout/:reservationId"
              element={<Checkout />}
            />

            <Route
              path="confirmation/:bookingId"
              element={<Confirmation />}
            />

            <Route
              path="my-bookings"
              element={<MyBookings />}
            />

          </Route>

          {/* Admin-Only Protected Routes */}

          <Route element={<ProtectedRoute adminOnly />}>

            <Route
              path="admin"
              element={<AdminDashboard />}
            />

          </Route>

          {/* 404 */}

          <Route path="*" element={<NotFound />} />

        </Route>

      </Routes>
    </>
  );
}