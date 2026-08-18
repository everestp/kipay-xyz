import { useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom';

import { CheckoutModal } from '@/components/CheckoutModal';
import { Sidebar } from '@/components/Sidebar';
import { AuthProvider } from '@/lib/auth';
import { ThemeProvider } from '@/lib/theme';
import { ToastProvider } from '@/lib/toast';

import type { LinkInvoice } from '@/types';

import { ApiKeysView } from '@/views/ApiKeysView';
import { ApiPlaygroundView } from '@/views/ApiPlaygroundView';
import { DashboardView } from '@/views/DashboardView';
import { InvoicesView } from '@/views/InvoicesView';
import { LandingPage } from '@/views/LandingPage';
import { LoginPage } from '@/views/LoginPage';
import { OnboardingPage } from '@/views/OnboardingPage';
import { PaymentLinkCreationView } from '@/views/PaymentLinkCreationView';
import { PaymentLinksPage } from '@/views/PaymentLinksPage';
import { PaymentLinksFullPageView } from '@/views/PaymentLinksFullPageView';
import { SdkDemoView } from '@/views/SdkDemoView';
import { SignupPage } from '@/views/SignupPage';
import { TransactionsView } from '@/views/TransactionsView';
import { WalletsView } from '@/views/WalletsView';
import ClientLinkView from './views/ClientPageView';
import CheckoutPage from './views/CheckOutPage';


// ============================================================
// DASHBOARD LAYOUT
// ============================================================

function DashboardLayout() {
  const [checkoutInvoice, setCheckoutInvoice] =
    useState<LinkInvoice | null>(null);

  const openCheckout = (invoice: LinkInvoice) => {
    setCheckoutInvoice(invoice);
  };

  const closeCheckout = () => {
    setCheckoutInvoice(null);
  };

  return (
    <div
      className="min-h-screen"
      style={{
        background: 'var(--bg-primary)',
      }}
    >
      <Sidebar />

      <main className="ml-64 min-h-screen">
        <div className="mx-auto max-w-7xl px-8 py-8">
          <Routes>

            {/* =========================
                DASHBOARD
            ========================== */}

            <Route
              path="/"
              element={
                <DashboardView
                  onOpenCheckout={openCheckout}
                />
              }
            />

            {/* =========================
                INVOICES
            ========================== */}

            <Route
              path="/invoices"
              element={
                <InvoicesView
                  onOpenCheckout={openCheckout}
                />
              }
            />

            {/* =========================
                PAYMENT LINKS
            ========================== */}

            <Route
              path="/payment-links"
              element={
                <PaymentLinkCreationView />
              }
            />

            {/* =========================
                YOUR LINKS
            ========================== */}

            <Route
              path="/your-links"
              element={
                <PaymentLinksPage />
              }
            />

            <Route
              path="/your-links/:paymentLinkId"
              element={
                <PaymentLinksFullPageView paymentLinkId={''} onBack={function (): void {
                  throw new Error('Function not implemented.');
                } } />
              }
            />

            {/* =========================
                CLIENT VIEW
            ========================== */}

            <Route
              path="/client-view"
              element={
                <ClientLinkView />
              }
            />

            {/* =========================
                TRANSACTIONS
            ========================== */}

            <Route
              path="/transactions"
              element={
                <TransactionsView />
              }
            />

            {/* =========================
                WALLETS
            ========================== */}

            <Route
              path="/wallets"
              element={
                <WalletsView />
              }
            />

            {/* =========================
                API KEYS
            ========================== */}

            <Route
              path="/api-keys"
              element={
                <ApiKeysView />
              }
            />

            {/* =========================
                API PLAYGROUND
            ========================== */}

            <Route
              path="/developers/api-playground"
              element={
                <ApiPlaygroundView />
              }
            />

            {/* =========================
                SDK DEMO
            ========================== */}

            <Route
              path="/developers/sdk-demo"
              element={
                <SdkDemoView />
              }
            />

            {/* =========================
                UNKNOWN DASHBOARD ROUTE
            ========================== */}

            <Route
              path="*"
              element={
                <Navigate
                  to="/dashboard"
                  replace
                />
              }
            />

          </Routes>
        </div>
      </main>

      <CheckoutModal
        invoice={checkoutInvoice}
        onClose={closeCheckout}
      />
    </div>
  );
}


// ============================================================
// APP ROUTES
// ============================================================

function AppRoutes() {
  return (
    <Routes>

      {/* =========================
          PUBLIC ROUTES
      ========================== */}

      <Route
        path="/"
        element={
          <LandingPage />
        }
      />

      <Route
        path="/login"
        element={
          <LoginPage />
        }
      />

      <Route
        path="/signup"
        element={
          <SignupPage />
        }
      />

      <Route
        path="/onboarding"
        element={
          <OnboardingPage />
        }
      />

      {/* =========================
          PUBLIC HOSTED INVOICE
      ========================== */}

      <Route
        path="/pay/:invoiceId"
        element={
          <CheckoutPage />
        }
      />

      {/* =========================
          PUBLIC PAYMENT LINK
      ========================== */}

      <Route
        path="/link/pay/:linkId"
        element={
          <ClientLinkView />
        }
      />

      {/* =========================
          DASHBOARD
      ========================== */}

      <Route
        path="/dashboard/*"
        element={
          <DashboardLayout />
        }
      />

      {/* =========================
          UNKNOWN ROUTE
      ========================== */}

      <Route
        path="*"
        element={
          <Navigate
            to="/"
            replace
          />
        }
      />

    </Routes>
  );
}


// ============================================================
// APP
// ============================================================

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
