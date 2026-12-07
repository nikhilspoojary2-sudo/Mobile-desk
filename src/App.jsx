import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { StoreProvider } from "./context/StoreContext";

// Storefront
import StoreLayout from "./components/store/StoreLayout";
import HomePage from "./pages/store/HomePage";
import ShopPage from "./pages/store/ShopPage";
import CategoriesPage from "./pages/store/CategoriesPage";
import ProductDetailPage from "./pages/store/ProductDetailPage";
import WishlistPage from "./pages/store/WishlistPage";
import CartPage from "./pages/store/CartPage";
import CheckoutPage from "./pages/store/CheckoutPage";
import OrderConfirmationPage from "./pages/store/OrderConfirmationPage";
import TrackOrderPage from "./pages/store/TrackOrderPage";
import AccountPage from "./pages/store/AccountPage";
import CustomerAuthPage from "./pages/store/CustomerAuthPage";
import SupportPage from "./pages/store/SupportPage";

// Admin Panel (Phase 1)
import AdminLayout from "./components/layout/AdminLayout";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import ProductsPage from "./pages/ProductsPage";
import TaxonomyPage from "./pages/TaxonomyPage";
import DealersPage from "./pages/DealersPage";
import InventoryPage from "./pages/InventoryPage";
import OrdersPage from "./pages/OrdersPage";
import PaymentsPage from "./pages/PaymentsPage";
import CustomersPage from "./pages/CustomersPage";
import CouponsPage from "./pages/CouponsPage";
import BannersPage from "./pages/BannersPage";
import StaffPage from "./pages/StaffPage";
import SettingsPage from "./pages/SettingsPage";
import LogsPage from "./pages/LogsPage";

// Staff Panel (Phase 3)
import StaffLayout from "./components/staff/StaffLayout";
import StaffLoginPage from "./pages/staff/StaffLoginPage";
import StaffDashboardPage from "./pages/staff/StaffDashboardPage";
import StaffOrdersPage from "./pages/staff/StaffOrdersPage";
import StaffInventoryPage from "./pages/staff/StaffInventoryPage";
import StaffSupportPage from "./pages/staff/StaffSupportPage";
import StaffTasksPage from "./pages/staff/StaffTasksPage";
import StaffNotificationsPage from "./pages/staff/StaffNotificationsPage";
import StaffActivityPage from "./pages/staff/StaffActivityPage";
import StaffProfilePage from "./pages/staff/StaffProfilePage";

function ProtectedAdminRoute({ allowedRoles, children }) {
  const { user, staffMember, loading, hasRole } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg text-sm text-text-secondary">
        Verifying admin session...
      </div>
    );
  }

  if (!user || !staffMember) {
    return <Navigate to="/admin/login" replace />;
  }

  if (allowedRoles && !hasRole(allowedRoles)) {
    return (
      <div className="rounded-2xl border border-danger/30 bg-surface p-8 text-center">
        <h2 className="font-display text-lg font-bold text-text-primary">Access Restricted</h2>
        <p className="mt-1 text-sm text-text-secondary">
          Your staff role does not have permission to access this module.
        </p>
      </div>
    );
  }

  return children;
}

function ProtectedStaffRoute({ requiredPermissions, children }) {
  const { user, profile, staffMember, loading, hasPermission } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg text-sm text-text-secondary">
        Verifying staff session...
      </div>
    );
  }

  const isVerifiedStaff =
    Boolean(user) &&
    Boolean(staffMember?.is_active) &&
    (staffMember?.status ? staffMember.status === "active" : true) &&
    (profile?.account_type ? profile.account_type === "staff" : true);

  if (!isVerifiedStaff) {
    return <Navigate to="/staff/login" replace />;
  }

  if (requiredPermissions && !hasPermission(requiredPermissions)) {
    return (
      <div className="rounded-2xl border border-danger/30 bg-surface p-8 text-center">
        <h2 className="font-display text-lg font-bold text-text-primary">Access Restricted</h2>
        <p className="mt-1 text-sm text-text-secondary">
          Your staff permissions do not allow access to this module.
        </p>
      </div>
    );
  }

  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <StoreProvider>
        <BrowserRouter>
          <Routes>
            {/* Customer Storefront Routes (Phase 2) */}
            <Route path="/" element={<StoreLayout />}>
              <Route index element={<HomePage />} />
              <Route path="shop" element={<ShopPage />} />
              <Route path="categories" element={<CategoriesPage />} />
              <Route path="product/:slug" element={<ProductDetailPage />} />
              <Route path="wishlist" element={<WishlistPage />} />
              <Route path="cart" element={<CartPage />} />
              <Route path="checkout" element={<CheckoutPage />} />
              <Route path="order-confirmation/:orderNumber" element={<OrderConfirmationPage />} />
              <Route path="track" element={<TrackOrderPage />} />
              <Route path="account" element={<AccountPage />} />
              <Route path="auth" element={<CustomerAuthPage />} />
              <Route path="support" element={<SupportPage />} />
            </Route>

            {/* Admin Panel Routes (Phase 1) */}
            <Route path="/admin/login" element={<LoginPage />} />
            <Route
              path="/admin"
              element={
                <ProtectedAdminRoute>
                  <AdminLayout />
                </ProtectedAdminRoute>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route
                path="products"
                element={
                  <ProtectedAdminRoute allowedRoles={["super_admin", "admin", "manager"]}>
                    <ProductsPage />
                  </ProtectedAdminRoute>
                }
              />
              <Route
                path="taxonomy"
                element={
                  <ProtectedAdminRoute allowedRoles={["super_admin", "admin", "manager"]}>
                    <TaxonomyPage />
                  </ProtectedAdminRoute>
                }
              />
              <Route
                path="dealers"
                element={
                  <ProtectedAdminRoute allowedRoles={["super_admin", "admin", "manager"]}>
                    <DealersPage />
                  </ProtectedAdminRoute>
                }
              />
              <Route
                path="inventory"
                element={
                  <ProtectedAdminRoute allowedRoles={["super_admin", "admin", "manager", "order_manager"]}>
                    <InventoryPage />
                  </ProtectedAdminRoute>
                }
              />
              <Route path="orders" element={<OrdersPage />} />
              <Route
                path="payments"
                element={
                  <ProtectedAdminRoute allowedRoles={["super_admin", "admin", "manager"]}>
                    <PaymentsPage />
                  </ProtectedAdminRoute>
                }
              />
              <Route path="customers" element={<CustomersPage />} />
              <Route
                path="coupons"
                element={
                  <ProtectedAdminRoute allowedRoles={["super_admin", "admin", "manager"]}>
                    <CouponsPage />
                  </ProtectedAdminRoute>
                }
              />
              <Route
                path="banners"
                element={
                  <ProtectedAdminRoute allowedRoles={["super_admin", "admin", "manager"]}>
                    <BannersPage />
                  </ProtectedAdminRoute>
                }
              />
              <Route
                path="staff"
                element={
                  <ProtectedAdminRoute allowedRoles={["super_admin", "admin"]}>
                    <StaffPage />
                  </ProtectedAdminRoute>
                }
              />
              <Route
                path="settings"
                element={
                  <ProtectedAdminRoute allowedRoles={["super_admin", "admin"]}>
                    <SettingsPage />
                  </ProtectedAdminRoute>
                }
              />
              <Route path="logs" element={<LogsPage />} />
            </Route>

            {/* Staff Panel Routes (Phase 3) */}
            <Route path="/staff/login" element={<StaffLoginPage />} />
            <Route
              path="/staff"
              element={
                <ProtectedStaffRoute>
                  <StaffLayout />
                </ProtectedStaffRoute>
              }
            >
              <Route index element={<StaffDashboardPage />} />
              <Route
                path="orders"
                element={
                  <ProtectedStaffRoute
                    requiredPermissions={["orders.view", "orders.update_status", "orders.manage_shipment", "orders.manage"]}
                  >
                    <StaffOrdersPage />
                  </ProtectedStaffRoute>
                }
              />
              <Route
                path="inventory"
                element={
                  <ProtectedStaffRoute
                    requiredPermissions={["inventory.view", "inventory.adjust", "inventory.manage", "products.view", "products.edit"]}
                  >
                    <StaffInventoryPage />
                  </ProtectedStaffRoute>
                }
              />
              <Route
                path="support"
                element={
                  <ProtectedStaffRoute requiredPermissions={["support.view", "support.reply", "customers.view"]}>
                    <StaffSupportPage />
                  </ProtectedStaffRoute>
                }
              />
              <Route
                path="tasks"
                element={
                  <ProtectedStaffRoute requiredPermissions={["tasks.view", "tasks.manage"]}>
                    <StaffTasksPage />
                  </ProtectedStaffRoute>
                }
              />
              <Route
                path="notifications"
                element={
                  <ProtectedStaffRoute requiredPermissions={["notifications.view", "notifications.manage"]}>
                    <StaffNotificationsPage />
                  </ProtectedStaffRoute>
                }
              />
              <Route
                path="activity"
                element={
                  <ProtectedStaffRoute requiredPermissions={["activity.view_own", "activity.view_all", "logs.view"]}>
                    <StaffActivityPage />
                  </ProtectedStaffRoute>
                }
              />
              <Route path="profile" element={<StaffProfilePage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </StoreProvider>
    </AuthProvider>
  );
}
