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

export default function App() {
  const { currentUser, activeRoute } = useApp();

  const renderPage = () => {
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
    </>
  );
}
