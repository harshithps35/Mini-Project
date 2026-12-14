import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Layout & Guards
import ProtectedRoute from './ProtectedRoute';

// Shared & Public Pages
import Home from '../pages/shared/Home';
import NotFound from '../pages/shared/NotFound';
import Profile from '../pages/shared/Profile';
import QRPassportView from '../pages/public/QRPassportView';

// Auth Pages
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';

// Seller Pages
import SellerDashboard from '../pages/seller/Dashboard';
import AddProperty from '../pages/seller/AddProperty';
import MyListings from '../pages/seller/MyListings';
import Enquiries from '../pages/seller/Enquiries';
import Visits from '../pages/seller/Visits';

// Supervisor Pages
import SupervisorDashboard from '../pages/supervisor/Dashboard';
import Queue from '../pages/supervisor/Queue';
import PropertyReview from '../pages/supervisor/PropertyReview';
import InspectionForm from '../pages/supervisor/InspectionForm';
import Reports from '../pages/supervisor/Reports';
import AuditLog from '../pages/supervisor/AuditLog';

// Buyer Pages
import Search from '../pages/buyer/Search';
import PropertyDetail from '../pages/buyer/PropertyDetail';
import Compare from '../pages/buyer/Compare';

// Admin Pages
import Users from '../pages/admin/Users';
import Config from '../pages/admin/Config';
import AuditViewer from '../pages/admin/AuditViewer';
import ChainVerify from '../pages/admin/ChainVerify';

function AppRoutes() {
  return (
    <Routes>
      {/* Public Pages */}
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/public/passport/:qrToken" element={<QRPassportView />} />

      {/* Buyer Pages */}
      <Route path="/buyer" element={<Search />} />
      <Route path="/buyer/property/:id" element={<PropertyDetail />} />
      <Route path="/buyer/compare" element={<Compare />} />

      {/* Shared Authenticated Pages */}
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />

      {/* Seller Portal */}
      <Route
        path="/seller"
        element={
          <ProtectedRoute allowedRoles={['SELLER', 'ADMIN']}>
            <SellerDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/seller/add"
        element={
          <ProtectedRoute allowedRoles={['SELLER', 'ADMIN']}>
            <AddProperty />
          </ProtectedRoute>
        }
      />
      <Route
        path="/seller/listings"
        element={
          <ProtectedRoute allowedRoles={['SELLER', 'ADMIN']}>
            <MyListings />
          </ProtectedRoute>
        }
      />
      <Route
        path="/seller/enquiries"
        element={
          <ProtectedRoute allowedRoles={['SELLER', 'ADMIN']}>
            <Enquiries />
          </ProtectedRoute>
        }
      />
      <Route
        path="/seller/visits"
        element={
          <ProtectedRoute allowedRoles={['SELLER', 'ADMIN']}>
            <Visits />
          </ProtectedRoute>
        }
      />

      {/* Supervisor Portal */}
      <Route
        path="/supervisor"
        element={
          <ProtectedRoute allowedRoles={['SUPERVISOR', 'SENIOR_SUPERVISOR', 'ADMIN']}>
            <SupervisorDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/supervisor/queue"
        element={
          <ProtectedRoute allowedRoles={['SUPERVISOR', 'SENIOR_SUPERVISOR', 'ADMIN']}>
            <Queue />
          </ProtectedRoute>
        }
      />
      <Route
        path="/supervisor/review/:id"
        element={
          <ProtectedRoute allowedRoles={['SUPERVISOR', 'SENIOR_SUPERVISOR', 'ADMIN']}>
            <PropertyReview />
          </ProtectedRoute>
        }
      />
      <Route
        path="/supervisor/inspect/:propertyId"
        element={
          <ProtectedRoute allowedRoles={['SUPERVISOR', 'SENIOR_SUPERVISOR', 'ADMIN']}>
            <InspectionForm />
          </ProtectedRoute>
        }
      />
      <Route
        path="/supervisor/reports"
        element={
          <ProtectedRoute allowedRoles={['SUPERVISOR', 'SENIOR_SUPERVISOR', 'ADMIN']}>
            <Reports />
          </ProtectedRoute>
        }
      />
      <Route
        path="/supervisor/audit"
        element={
          <ProtectedRoute allowedRoles={['SUPERVISOR', 'SENIOR_SUPERVISOR', 'ADMIN']}>
            <AuditLog />
          </ProtectedRoute>
        }
      />

      {/* Admin Portal */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <Users />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <Users />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/config"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <Config />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/audit"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <AuditViewer />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/chain-verify"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <ChainVerify />
          </ProtectedRoute>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default AppRoutes;
