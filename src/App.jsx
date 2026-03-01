import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import Customers from './pages/Customers';
import Sales from './pages/Sales';
import ProfitReports from './pages/ProfitReports';
import Expenses from './pages/Expenses';
import Loans from './pages/Loans';
import UserAdmin from './pages/UserAdmin';
import Settings from './pages/Settings';
import PDFReports from './pages/PDFReports';
import Login from './pages/Login';
import Signup from './pages/Signup';
import { AuthProvider } from './AuthContext';
import { SettingsProvider } from './SettingsContext';
import ProtectedRoute from './ProtectedRoute';

function App() {
  return (
    <AuthProvider>
      <SettingsProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />

            {/* Protected Routes */}
            <Route path="/" element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={
                <ProtectedRoute allowedRoles={['owner', 'admin', 'staff']} permissionKey="view_dashboard">
                  <Dashboard />
                </ProtectedRoute>
              } />
              <Route path="inventory" element={
                <ProtectedRoute allowedRoles={['owner', 'admin', 'staff']} permissionKey="manage_inventory">
                  <Inventory />
                </ProtectedRoute>
              } />
              <Route path="customers" element={
                <ProtectedRoute allowedRoles={['owner', 'admin', 'staff']} permissionKey="manage_sales">
                  <Customers />
                </ProtectedRoute>
              } />
              <Route path="sales" element={
                <ProtectedRoute allowedRoles={['owner', 'admin', 'staff']} permissionKey="view_sales">
                  <Sales />
                </ProtectedRoute>
              } />
              <Route path="reports" element={
                <ProtectedRoute allowedRoles={['owner', 'admin']} permissionKey="view_profit_reports">
                  <ProfitReports />
                </ProtectedRoute>
              } />
              <Route path="expenses" element={
                <ProtectedRoute allowedRoles={['owner', 'admin']} permissionKey="manage_expenses">
                  <Expenses />
                </ProtectedRoute>
              } />
              <Route path="loans" element={
                <ProtectedRoute allowedRoles={['owner', 'admin']} permissionKey="manage_loans">
                  <Loans />
                </ProtectedRoute>
              } />
              <Route path="users" element={
                <ProtectedRoute allowedRoles={['owner']} permissionKey="manage_users">
                  <UserAdmin />
                </ProtectedRoute>
              } />
              <Route path="settings" element={
                <ProtectedRoute allowedRoles={['owner', 'admin']} permissionKey="manage_settings">
                  <Settings />
                </ProtectedRoute>
              } />
              <Route path="pdf-reports" element={
                <ProtectedRoute allowedRoles={['owner', 'admin', 'staff']} permissionKey="view_pdf_reports">
                  <PDFReports />
                </ProtectedRoute>
              } />
            </Route>
          </Routes>
        </BrowserRouter>
      </SettingsProvider>
    </AuthProvider>
  );
}

export default App;
