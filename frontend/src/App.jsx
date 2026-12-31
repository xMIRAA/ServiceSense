import React from 'react';
import { useApp } from './context/AppContext';
import LoginPage from './pages/LoginPage';
import CustomerDashboard from './pages/CustomerDashboard';
import BookServicePage from './pages/BookServicePage';
import BookingConfirmationPage from './pages/BookingConfirmationPage';
import PaymentReceiptPage from './pages/PaymentReceiptPage';
import AdminDashboard from './pages/AdminDashboard';
import TechnicianDashboard from './pages/TechnicianDashboard';
import ToastContainer from './components/ToastContainer';
import ServiceIntro from './intro/ServiceIntro';

export default function App() {
  const { currentUser, activeRoute, starting } = useApp();

  const renderPage = () => {
    if (starting) {
      return <p className="p-10 text-center text-sm text-ink-muted">Loading your account…</p>;
    }

    if (!currentUser) {
      return <LoginPage />;
    }

    // Strict role-based portal isolation
    if (currentUser.role === 'admin') {
      return <AdminDashboard />;
    }

    if (currentUser.role === 'technician') {
      return <TechnicianDashboard />;
    }

    // Customer portal routes
    switch (activeRoute) {
      case 'book-service':
        return <BookServicePage />;
      case 'booking-confirmation':
        return <BookingConfirmationPage />;
      case 'payment-receipt':
        return <PaymentReceiptPage />;
      case 'customer-dashboard':
      default:
        return <CustomerDashboard />;
    }
  };

  return (
    <>
      {renderPage()}
      <ToastContainer />
      {/* Only on the login and register page, never on the dashboards */}
      {!starting && !currentUser && <ServiceIntro />}
    </>
  );
}
