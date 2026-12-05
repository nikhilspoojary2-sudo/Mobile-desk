import { Outlet } from "react-router-dom";
import StoreHeader from "./StoreHeader";
import CartDrawer from "./CartDrawer";
import StoreFooter from "./StoreFooter";

export default function StoreLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-text-primary">
      <StoreHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <CartDrawer />
      <StoreFooter />
    </div>
  );
}
