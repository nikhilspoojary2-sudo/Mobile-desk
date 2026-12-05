export const STAFF_ROLES = [
  "super_admin",
  "admin",
  "manager",
  "order_manager",
  "support_staff",
];

export const PERMISSION_CATALOG = [
  { code: "dashboard.view", module: "Dashboard", label: "View Dashboard", description: "Access overview KPIs and workspace" },
  { code: "orders.view", module: "Orders", label: "View Orders", description: "View order queue and item details" },
  { code: "orders.update_status", module: "Orders", label: "Update Order Status", description: "Move orders through packing and delivery stages" },
  { code: "orders.manage_shipment", module: "Orders", label: "Manage Shipments", description: "Assign courier partner and tracking details" },
  { code: "inventory.view", module: "Inventory", label: "View Inventory", description: "View variant stock levels and movements" },
  { code: "inventory.adjust", module: "Inventory", label: "Adjust Stock", description: "Record stock receiving, damage, or adjustments" },
  { code: "products.view", module: "Products", label: "View Products", description: "View catalog products and variants" },
  { code: "products.edit", module: "Products", label: "Edit Product Details", description: "Edit product descriptions and metadata" },
  { code: "products.edit_pricing", module: "Products", label: "Edit Pricing", description: "Modify product MRP and selling prices" },
  { code: "products.delete", module: "Products", label: "Delete Products", description: "Remove products or variants" },
  { code: "customers.view", module: "Customers", label: "View Customers", description: "Look up customer profiles and order history" },
  { code: "customers.view_sensitive", module: "Customers", label: "View Sensitive Info", description: "View unmasked phone numbers, emails, and addresses" },
  { code: "support.view", module: "Support", label: "View Support Tickets", description: "View customer enquiries and return requests" },
  { code: "support.reply", module: "Support", label: "Reply to Tickets", description: "Respond to customer support tickets" },
  { code: "support.resolve", module: "Support", label: "Resolve Tickets", description: "Close tickets and approve return/refund workflows" },
  { code: "tasks.view", module: "Tasks", label: "View Assigned Tasks", description: "View and update own assigned tasks" },
  { code: "tasks.manage", module: "Tasks", label: "Manage All Tasks", description: "Create and assign tasks to staff members" },
  { code: "notifications.view", module: "Notifications", label: "View Notifications", description: "View alerts and assignments" },
  { code: "notifications.manage", module: "Notifications", label: "Manage Notifications", description: "Mark notifications as read" },
  { code: "activity.view_own", module: "Activity", label: "View Own Activity", description: "View personal work history" },
  { code: "activity.view_all", module: "Activity", label: "View Team Activity", description: "View all staff logs and performance summaries" },
  { code: "staff.manage", module: "Administration", label: "Manage Staff", description: "Manage staff roles, status, and permission overrides" },
  { code: "settings.manage", module: "Administration", label: "Manage Settings", description: "Modify GST, shipping, and website settings" },
];

export const ROLE_DEFAULT_PERMISSIONS = {
  super_admin: PERMISSION_CATALOG.map((p) => p.code),
  admin: PERMISSION_CATALOG.map((p) => p.code),
  manager: [
    "dashboard.view",
    "orders.view",
    "orders.update_status",
    "orders.manage_shipment",
    "inventory.view",
    "inventory.adjust",
    "products.view",
    "products.edit",
    "products.edit_pricing",
    "customers.view",
    "customers.view_sensitive",
    "support.view",
    "support.reply",
    "support.resolve",
    "tasks.view",
    "tasks.manage",
    "notifications.view",
    "notifications.manage",
    "activity.view_own",
    "activity.view_all",
  ],
  order_manager: [
    "dashboard.view",
    "orders.view",
    "orders.update_status",
    "orders.manage_shipment",
    "inventory.view",
    "inventory.adjust",
    "products.view",
    "customers.view",
    "tasks.view",
    "notifications.view",
    "activity.view_own",
  ],
  support_staff: [
    "dashboard.view",
    "orders.view",
    "customers.view",
    "products.view",
    "support.view",
    "support.reply",
    "support.resolve",
    "tasks.view",
    "notifications.view",
    "activity.view_own",
  ],
};

export function maskEmail(email) {
  if (!email || !email.includes("@")) return "—";
  const [local, domain] = email.split("@");
  const visible = local.slice(0, 2);
  return `${visible}${"•".repeat(Math.max(2, local.length - 2))}@${domain}`;
}

export function maskPhone(phone) {
  if (!phone) return "—";
  const clean = String(phone).trim();
  if (clean.length <= 4) return "••••";
  return `${"•".repeat(clean.length - 4)}${clean.slice(-4)}`;
}
