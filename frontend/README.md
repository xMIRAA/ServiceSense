# Expert_Engines — Smart Car Service Booking System (React + Vite + Tailwind CSS)

Standalone frontend built with **HTML + Vite + React (JSX) + Tailwind CSS**, updated to match the **Expert_Engines V2** warm burnt-orange (`#CC3B00`) light-mode design system, unified role-less login interface, strict per-role portals, and merged Technician + QA workflow.

## Tech Stack

- **Vite 5** (fast dev server & production bundler)
- **React 18 (JSX)** with Context API state persistence (`localStorage` / `sessionStorage`)
- **Tailwind CSS 3** with custom Expert_Engines V2 brand palette
- **Lucide React** icons

## Folder Structure

```text
Expert_Engines_React/
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── README.md
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── index.css
    ├── data/
    │   └── seedData.js
    ├── utils/
    │   ├── formatters.js
    │   └── aiEngine.js
    ├── context/
    │   └── AppContext.jsx
    ├── components/
    │   ├── BrandLogo.jsx
    │   ├── StatusBadge.jsx
    │   ├── AppShell.jsx
    │   ├── NotificationBell.jsx
    │   ├── ToastContainer.jsx
    │   ├── Modal.jsx
    │   └── VehicleModals.jsx
    └── pages/
        ├── LoginPage.jsx
        ├── CustomerDashboard.jsx
        ├── BookServicePage.jsx
        ├── BookingConfirmationPage.jsx
        ├── PaymentReceiptPage.jsx
        ├── AdminDashboard.jsx
        └── TechnicianDashboard.jsx
```

## Getting Started

1. Extract **`Expert_Engines-v3-React.zip`**.
2. Open a terminal inside `Expert_Engines_React/` and install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Open the local URL shown in your terminal (default: `http://localhost:5173`).

## Demo Accounts (Unified Login — Automatic Role Detection)

The login screen has **no role dropdown**. Roles are resolved automatically from the matched user account (just like a backend database lookup):

| Portal Destination | Email | Password |
| :--- | :--- | :--- |
| **Customer Dashboard** | `customer@example.com` | `demo1234` |
| **Admin Dashboard** | `admin@example.com` | `demo1234` |
| **Technician Dashboard** (Service + QA) | `technician@example.com` | `demo1234` |

You can also click the **Customer Demo Login**, **Admin Demo Login**, or **Technician Demo Login** shortcut buttons under **Demo access** on the login page.

To restore all demo bookings, vehicles, and checklists at any time, click the notification bell in the top bar and choose **Reset Demo Data**.
