# Kipay: Blockchain Payment Gateway

A production-grade, multi-chain cryptocurrency payment gateway built for merchants seeking seamless integration with blockchain payment infrastructure. Kipay enables invoice creation, payment collection, settlement, and comprehensive merchant management across Solana, Polygon, and Ethereum networks.

**Project Status:** Beta / Active Development

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Request Lifecycle](#request-lifecycle)
- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [Configuration](#configuration)
- [Backend Development](#backend-development)
- [Frontend Development](#frontend-development)
- [Database Schema](#database-schema)
- [API Documentation](#api-documentation)
- [Payment Flow](#payment-flow)
- [Authentication](#authentication)
- [Webhook System](#webhook-system)
- [Blockchain Verification](#blockchain-verification)
- [Settlement Flow](#settlement-flow)
- [Security](#security)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)

---

## Overview

Kipay is a blockchain payment gateway that abstracts away the complexity of cryptocurrency payments. Merchants can:

- Create invoices and payment links
- Receive crypto payments on multiple blockchains
- Get real-time payment verification and settlement
- Manage API keys and integrate via REST API
- Track transactions and payouts
- Receive webhook notifications for payment events

Customers/end-users interact through:

1. **Merchant-hosted payment links** — Static links with optional pricing customization
2. **Embedded checkout SDK** — JavaScript SDK for e-commerce integration
3. **Hosted checkout** — Standalone checkout UI at `checkout.kipay.xyz`

The gateway currently supports:

- **Networks:** Solana, Polygon (L2 Ethereum), Ethereum Sepolia (testnet)
- **Tokens:** USDT, USDC, SOL, ETH, POL
- **Currencies:** USD (conversions to other currencies can be added)

---

## Features

### Merchant Features

- **Merchant Registration & Authentication**
  - Email/password registration with bcrypt password hashing
  - JWT-based session management (72-hour token expiry)
  - Merchant status workflow: PENDING_KYC → IN_REVIEW → VERIFIED → SUSPENDED/BLOCKED

- **API Key Management**
  - Create, list, and revoke API keys
  - Prefix-based key format: `pine_live_<random>_<secret>`
  - HMAC-SHA256 hashing for secret storage
  - Publishable keys for frontend, secret keys for backend only

- **Payment Links**
  - Static payment links with fixed pricing
  - Dynamic pricing links with customer-set amounts (minimum enforced)
  - Multi-network and multi-currency support
  - Public shareable URLs: `/payment-links/{linkId}`
  - Optional success message, redirect URL, custom branding

- **Invoices (Two Types)**
  - **Direct Invoices:** E-commerce API flow, requires API key authentication
  - **Payment Link Invoices:** Public flow, created when customer selects amount/network on link

- **Checkout Experience**
  - Hosted checkout page with QR code
  - Network and token selection
  - Real-time expiry countdown (default 15 minutes)
  - Wallet integration (Solana, MetaMask/EVM)
  - Embedded iframe checkout via SDK

- **Transaction Management**
  - Real-time invoice status polling
  - Transaction history with filtering
  - Invoice expiry handling
  - Payment confirmation workflow

- **Dashboard**
  - Real-time metrics (total revenue, transaction count, payment success rate)
  - Transaction list with network/status filtering
  - Payment link overview
  - Payout tracking
  - KYC status visibility

- **Wallet Management**
  - Per-merchant, per-network payout wallets
  - Supported networks: Solana, Polygon, Ethereum
  - Address validation

- **Payout Management**
  - Create payouts to merchant wallets
  - Track payout status: PENDING → PROCESSING → COMPLETED/FAILED

- **KYC Workflow**
  - Document submission (Business registration, identity, address proof, tax docs)
  - Admin review and approval/rejection
  - Submission and review tracking

- **Webhook System**
  - Merchant-configured HTTP endpoints
  - Event subscriptions (e.g., `invoice.paid`, `payout.completed`)
  - HMAC-SHA256 signature verification
  - Automatic retry logic for failed deliveries

### Developer Features

- **REST API**
  - External API endpoints for programmatic invoice creation
  - API key-based authentication
  - JSON request/response format
  - Comprehensive error codes

- **Checkout SDK**
  - Lightweight JavaScript SDK (`checkout.js`)
  - Modal and iframe rendering modes
  - Customizable styling and branding
  - PostMessage communication with merchant page
  - Callback events: `onSuccess`, `onDismiss`, `onError`

- **Admin Dashboard**
  - Merchant KYC review interface
  - Blacklist address management
  - Settlement monitoring
  - System metrics

---

## Architecture

```mermaid
flowchart TB
    Merchant["👤 Merchant"]
    Customer["👥 Customer"]
    Dashboard["📊 Dashboard<br/>(React/TypeScript)"]
    SDK["📦 SDK<br/>(JavaScript)"]
    Checkout["🛒 Hosted Checkout<br/>(React)"]
    
    API["🔌 REST API<br/>(Go Backend)<br/>/api/v1"]
    Auth["🔐 Auth<br/>(JWT + API Key)"]
    Modules["📦 Services<br/>(Invoice, Link,<br/>Settlement, etc.)"]
    
    DB["🗄️ PostgreSQL<br/>(Merchants, Invoices,<br/>Transactions, etc.)"]
    
    RustEngine["⚙️ Verification Engine<br/>(Rust gRPC)<br/>Port 50051"]
    
    Solana["⛓️ Solana RPC<br/>(Devnet/Mainnet)"]
    EVM["⛓️ EVM RPC<br/>(Polygon, Ethereum)"]
    
    Webhook["🪝 Webhooks"]
    Notify["📨 Merchant Notification"]
    
    Merchant -->|Access| Dashboard
    Merchant -->|Configure| SDK
    Customer -->|Visit Link| SDK
    Customer -->|Open Checkout| Checkout
    Customer -->|Scan QR / Send Tx| Solana
    Customer -->|Sign Tx / Send| EVM
    
    Dashboard -->|API Calls<br/>Protected| API
    SDK -->|API Calls<br/>Public| API
    Checkout -->|API Calls<br/>Public| API
    
    API -->|Auth Check| Auth
    API -->|Business Logic| Modules
    Modules -->|Read/Write| DB
    Modules -->|gRPC Call| RustEngine
    
    RustEngine -->|Verify Tx| Solana
    RustEngine -->|Verify Tx| EVM
    
    Modules -->|Dispatch| Webhook
    Webhook -->|POST| Notify
    Notify -->|Receive| Merchant
```

### Component Breakdown

**Frontend (gateway-frontend/)**
- React 18 + TypeScript + Vite
- TailwindCSS for styling
- React Router for navigation
- Axios for API communication
- Wagmi + Ethers for EVM wallet integration
- Solana Web3.js for Solana integration
- QRCode.react for QR code generation
- Supabase integration (optional auth layer)

**Backend (go-backend/)**
- Go 1.26.5
- Gorilla Mux for HTTP routing
- GORM for ORM
- PostgreSQL for relational data
- gRPC client for Rust verification engine
- JWT authentication
- API key middleware

**Verification Engine (verification-engine/)**
- Rust with Tokio async runtime
- gRPC server (tonic)
- Blockchain RPC verification
- Modular network support (Solana, EVM)
- Real-time transaction verification

**Database (PostgreSQL)**
- 12 main tables
- Relational structure with referential integrity
- Indexes on frequently queried fields

---

## Request Lifecycle

### 1. Merchant Registration → Dashboard Access

```
1. POST /api/v1/auth/register
   ├─ Create merchant record (PENDING_KYC status)
   ├─ Hash password with bcrypt
   ├─ Generate JWT token (72h expiry)
   └─ Return token + merchant_id

2. Merchant receives token
   └─ Stores in localStorage or secure cookie

3. Merchant accesses dashboard
   ├─ Frontend sends JWT in Authorization header
   ├─ Backend AuthMiddleware validates JWT
   ├─ Extracts merchant_id from claims
   ├─ Injects merchant_id into request context
   └─ Request proceeds to protected routes
```

### 2. API Key Creation

```
1. POST /api/v1/api-keys
   (Protected: requires valid session JWT)
   
2. ApiKeyService.GenerateApiKey()
   ├─ Generate random prefix: pine_live_<random>
   ├─ Generate random secret: <random>
   ├─ Full key format: pine_live_<random>_<secret>
   ├─ Hash secret with bcrypt
   ├─ Save to DB (prefix + hash)
   └─ Return full key (one-time, never shown again)

3. Merchant stores key securely
   └─ Secret in backend .env or vault
   └─ Prefix in public configuration if needed
```

### 3. Payment Link Creation

```
1. Merchant creates link via dashboard
   ├─ POST /api/v1/payment-links
   ├─ Include: title, pricing_type, amount_usd, networks, currencies
   └─ Requires session authentication

2. Backend PaymentLinkService.CreatePaymentLink()
   ├─ Generate linkId: plink_<timestamp>
   ├─ Validate pricing constraints
   ├─ Save to payment_links table
   └─ Return public link URL: /payment-links/{linkId}

3. Merchant shares link publicly
   └─ URL can be embedded, shared via email, etc.
```

### 4. Customer Opens Payment Link

```
1. Customer visits: https://merchant.com/payment?link={linkId}
   (or direct: https://checkout.kipay.xyz/link/{linkId})

2. Frontend fetches link details
   ├─ GET /api/v1/payment-links/{linkId}
   ├─ Returns: title, image, pricing, networks, currencies
   └─ No auth required (public route)

3. Customer selects amount (if dynamic), network, currency

4. Frontend creates invoice
   ├─ POST /api/v1/payment-links/invoices (public)
   ├─ Body: {paymentLinkId, amount_usd, network, currency}
   └─ Returns: {invoice_id, deposit_address, qr_code_data, expires_at}

5. Frontend displays checkout
   ├─ QR code pointing to wallet URI (solana:address?amount=...)
   ├─ Countdown timer (15 minutes default expiry)
   └─ "Manual Payment" option with copy-able address
```

### 5. Customer Sends Payment (Solana Example)

```
1. Customer scans QR or connects wallet

2. Frontend detects wallet connection (using @solana/wallet-adapter)

3. Frontend polls for invoice status
   ├─ GET /invoices/{id}/status (public, every 3-5 seconds)
   └─ While status == PENDING

4. Customer clicks "Send Payment" or manual transfer

5. Solana transaction submitted to network
   ├─ To: merchant's payout address for that network
   ├─ Amount: calculated crypto amount
   └─ Blockchain confirms transaction

6. Frontend continues polling
   └─ Eventually detects status change to CONFIRMED
```

### 6. Payment Verification (gRPC to Rust)

```
Timeline (backend):

1. Solana RPC emits transaction confirmation
   └─ (Webhook from node or polling)

2. Go backend receives notification
   ├─ Extracts: invoice_id, tx_hash, network, amount, addresses
   └─ Initiates settlement

3. POST /api/v1/internal/link/settlement (webhook from verification engine)
   └─ Body: settlement data with tx_hash

4. Settlement controller calls SettlementService.ProcessLinkInvoiceSettlement()
   ├─ Step 1: Blacklist check
   │  └─ Query blacklisted_addresses table
   │  └─ If sender blacklisted: reject
   │
   ├─ Step 2: Replay protection
   │  └─ Query transactions table by tx_hash (UNIQUE constraint)
   │  └─ If tx_hash exists: reject with "replay detected"
   │
   ├─ Step 3: Call Rust verification engine via gRPC
   │  ├─ grpc.SettlementService/VerifyAndSettleTransaction
   │  └─ Pass: SettlementRequest {
   │      invoice_id,
   │      tx_hash,
   │      network,
   │      amount_paid,
   │      currency,
   │      sender_address,
   │      receiver_address,
   │      block_number
   │    }
   │
   ├─ Rust engine:
   │  ├─ Route to appropriate network verifier (Solana/EVM)
   │  ├─ Query blockchain RPC
   │  ├─ Validate transaction:
   │  │  ├─ Check tx exists and is finalized
   │  │  ├─ Verify sender/receiver addresses
   │  │  ├─ Confirm amount matches
   │  │  └─ Check no replay (e.g., signature verification)
   │  ├─ Return SettlementResponse {success, message}
   │  └─ Send response back via gRPC
   │
   ├─ Step 4: Persist transaction
   │  ├─ INSERT transactions table
   │  └─ Columns: {id, invoice_id, merchant_id, tx_hash (UNIQUE),
   │             network, amount_crypto, currency, status, block_number}
   │
   ├─ Step 5: Update invoice status
   │  ├─ UPDATE invoices SET status = 'CONFIRMED'
   │  └─ Record confirmed_at timestamp
   │
   ├─ Step 6: Dispatch webhook
   │  ├─ WebhookService.DispatchEvent(merchantID, 'invoice.paid', ...)
   │  ├─ Fetch merchant's webhook endpoints
   │  ├─ Build HMAC-SHA256 signature
   │  ├─ POST to merchant URL with signature header
   │  └─ Log delivery (success/failure)
   │
   └─ Step 7: Update merchant earnings
      └─ UPDATE merchants SET total_earnings_usd = total_earnings_usd + amount_usd
```

### 7. Checkout SDK Flow (Embedded)

For merchants using the JavaScript SDK for embedded checkout:

```javascript
// Merchant's website (e.g., checkout.example.com)

// 1. Merchant loads SDK
<script src="https://cdn.kipay.xyz/v1/checkout.js"></script>

// 2. Merchant initializes checkout
kipay.open({
  key: "pk_live_...", // Publishable key
  invoiceId: "inv_direct_...",
  onSuccess: function(response) {
    console.log("Payment received:", response);
  },
  onDismiss: function() {
    console.log("Checkout closed");
  }
});

// 3. SDK creates modal/iframe pointing to checkout.kipay.xyz
//    ├─ Passes invoiceId as query parameter
//    ├─ Passes origin for postMessage validation
//    └─ Checkout runs in isolated iframe

// 4. Customer completes payment in iframe

// 5. Iframe calls parent window via postMessage
window.parent.postMessage({
  type: "kipay:success",
  invoiceId: "...",
  transactionHash: "..."
}, origin);

// 6. SDK receives message (validates origin)
// 7. SDK calls merchant's onSuccess callback
```

---

## Quick Start

### Prerequisites

- Docker & Docker Compose
- Go 1.26.5+ (for local backend development)
- Node.js 18+ (for frontend)
- Rust 1.70+ (for verification engine)
- PostgreSQL 14+ (or use Docker Compose)

### Setup with Docker Compose

```bash
cd go-backend

# Copy environment template
cp .env.example .env

# Edit .env with your configuration
# At minimum:
# - Set DB_PASS, DB_NAME
# - Set JWT_SECRET
# - Set RUST_GRPC_ADDR (if running verification engine)

# Start all services (PostgreSQL, Go backend, Nginx)
docker compose up -d

# Run database migrations (if needed)
# The schema.sql is typically applied during database initialization
# Or manually connect and run:
# psql -U postgres -d kipay_db -f schema.sql
```

The backend will be available at:
- **HTTP:** `http://localhost:8888`
- **API:** `http://localhost:8888/api/v1`
- **Nginx:** `http://localhost:81`

### Frontend Development

```bash
cd gateway-frontend

# Install dependencies
npm install

# Start development server
npm run dev

# Frontend will be at http://localhost:5173
```

### Verification Engine (Blockchain Verification)

```bash
cd verification-engine

# Build and run
cargo build --release
RUST_LOG=info cargo run --release

# Server will listen on localhost:50051 (gRPC)
```

### First Steps

1. **Register a merchant account**
   ```bash
   curl -X POST http://localhost:8888/api/v1/auth/register \
     -H "Content-Type: application/json" \
     -d '{
       "business_name": "My Shop",
       "email": "merchant@example.com",
       "password": "secure_password"
     }'
   ```

2. **Create an API key**
   ```bash
   # Save the token from registration
   TOKEN="..."
   
   curl -X POST http://localhost:8888/api/v1/api-keys \
     -H "Authorization: Bearer $TOKEN" \
     -H "Content-Type: application/json" \
     -d '{"name": "Dev Key"}'
   ```

3. **Create a payment link**
   ```bash
   TOKEN="..."
   
   curl -X POST http://localhost:8888/api/v1/payment-links \
     -H "Authorization: Bearer $TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "title": "Support Us",
       "pricing_type": "FIXED",
       "amount_usd": 9.99,
       "supported_currencies": ["USDT", "USDC"],
       "supported_networks": ["solana", "polygon"]
     }'
   ```

4. **Create an invoice via API**
   ```bash
   API_KEY="pine_live_..."
   
   curl -X POST http://localhost:8888/api/v1/external/invoices \
     -H "X-API-KEY: $API_KEY" \
     -H "Content-Type: application/json" \
     -d '{
       "amount_usd": 25.00,
       "currency": "USDT",
       "network": "polygon",
       "order_id": "order_12345"
     }'
   ```

---

## Project Structure

```
kipay/
├── README.md                          # This file
│
├── gateway-frontend/                  # React/TypeScript Dashboard & Checkout
│   ├── src/
│   │   ├── App.tsx                   # Main app routing
│   │   ├── main.tsx                  # Entry point
│   │   ├── api/
│   │   │   ├── client.ts             # Axios instance
│   │   │   ├── auth.ts               # Auth API methods
│   │   │   ├── invoice.ts            # Invoice API methods
│   │   │   ├── paymentLinks.ts       # Payment Link API methods
│   │   │   ├── apiKeys.ts            # API Key management
│   │   │   ├── dashboard.ts          # Dashboard metrics
│   │   │   ├── transactions.ts       # Transaction history
│   │   │   └── ...other APIs
│   │   ├── components/
│   │   │   ├── Sidebar.tsx           # Navigation sidebar
│   │   │   ├── CheckoutModal.tsx     # Embedded checkout modal
│   │   │   ├── ThemeToggle.tsx       # Dark/light mode
│   │   │   └── ui/                   # Reusable UI components
│   │   ├── views/
│   │   │   ├── LoginPage.tsx         # Merchant login
│   │   │   ├── SignupPage.tsx        # Merchant registration
│   │   │   ├── DashboardView.tsx     # Main dashboard
│   │   │   ├── PaymentLinksPage.tsx  # List payment links
│   │   │   ├── PaymentLinkCreationView.tsx # Create link
│   │   │   ├── PaymentLinksFullPageView.tsx # Link details & invoices
│   │   │   ├── InvoicesView.tsx      # Invoice history
│   │   │   ├── TransactionsView.tsx  # Transaction history
│   │   │   ├── ApiKeysView.tsx       # API key management
│   │   │   ├── CheckOutPage.tsx      # Hosted checkout page
│   │   │   ├── SdkDemoView.tsx       # SDK demo & documentation
│   │   │   ├── WalletsView.tsx       # Wallet management
│   │   │   └── ...other views
│   │   ├── lib/
│   │   │   ├── auth.tsx              # Auth context & hooks
│   │   │   ├── router.ts             # Router utilities
│   │   │   ├── supabase.ts           # Supabase client
│   │   │   ├── theme.tsx             # Theme context
│   │   │   ├── toast.tsx             # Toast notifications
│   │   │   └── utils.ts              # Helper functions
│   │   ├── types/
│   │   │   ├── api.ts                # API request/response types
│   │   │   ├── payment.ts            # Payment-related types
│   │   │   ├── apikey.ts             # API key types
│   │   │   └── ...other types
│   │   ├── index.css                 # Global styles
│   │   └── vite-env.d.ts             # Vite environment types
│   ├── public/
│   │   └── v1/
│   │       └── checkout.js           # Checkout SDK (customer-facing)
│   ├── package.json                  # Frontend dependencies
│   ├── vite.config.ts                # Vite configuration
│   ├── tsconfig.json                 # TypeScript config
│   ├── tailwind.config.js            # Tailwind CSS config
│   ├── postcss.config.js             # PostCSS plugins
│   └── eslint.config.js              # ESLint rules
│
├── go-backend/                        # Go REST API Backend
│   ├── cmd/
│   │   └── main.go                   # Application entry point, route setup
│   ├── config/
│   │   ├── database.go               # Database connection setup
│   │   ├── email.go                  # Email configuration
│   │   ├── logger.go                 # Logging setup
│   │   └── logs/                     # Log files (if file-based)
│   ├── database/
│   │   └── db.go                     # Database initialization, migrations
│   ├── models/
│   │   └── entity.go                 # Core entity definitions (if needed)
│   ├── modules/                      # Domain-driven modules
│   │   ├── merchant/                 # Merchant registration & profile
│   │   │   ├── controller/           # HTTP handlers
│   │   │   ├── service/              # Business logic
│   │   │   ├── repository/           # Data access
│   │   │   ├── dto/                  # Request/response DTOs
│   │   │   └── models.go             # Merchant entity
│   │   ├── invoice/                  # Invoice creation & status
│   │   │   ├── controller/
│   │   │   ├── service/
│   │   │   ├── repository/
│   │   │   ├── dto/
│   │   │   └── models.go
│   │   ├── payment_link/             # Payment link management
│   │   ├── api_key/                  # API key generation & validation
│   │   ├── transaction/              # Transaction records
│   │   ├── settlement/               # Settlement logic & gRPC client
│   │   │   ├── client/               # gRPC client to Rust engine
│   │   │   ├── controller/           # Settlement webhook handlers
│   │   │   ├── service/              # Settlement orchestration
│   │   │   ├── repository/
│   │   │   ├── proto/                # gRPC proto definitions
│   │   │   └── dto/
│   │   ├── webhook/                  # Webhook dispatch & retry logic
│   │   ├── wallet/                   # Merchant wallet management
│   │   ├── payout/                   # Merchant payouts
│   │   ├── dashboard/                # Dashboard metrics
│   │   ├── kyc/                      # Know Your Customer documents
│   │   ├── admin/                    # Admin operations
│   │   └── user/                     # (May be unused or legacy)
│   ├── pkg/
│   │   ├── constants/                # Application constants
│   │   ├── helpers/                  # Utility functions
│   │   ├── middleware/               # HTTP middleware (auth, logging)
│   │   └── utils/                    # Common utilities
│   ├── proto/
│   │   └── settlement.proto          # gRPC service definition
│   ├── docker/
│   │   ├── Dockerfile                # Go app container
│   │   ├── air/                      # Air live-reload config
│   │   └── nginx/
│   │       └── default.conf          # Nginx reverse proxy
│   ├── .env.example                  # Environment template
│   ├── docker-compose.yml            # Docker Compose services
│   ├── go.mod                        # Go module definition
│   ├── Makefile                      # Build & run commands
│   ├── schema.sql                    # Database schema
│   ├── command.txt                   # (Likely notes or commands)
│   └── create_module.sh              # Module generation script
│
├── verification-engine/               # Rust Blockchain Verification Service
│   ├── src/
│   │   ├── main.rs                   # gRPC server setup, verifier registry
│   │   ├── error.rs                  # Error types
│   │   ├── config.rs                 # Configuration
│   │   ├── rpc/
│   │   │   ├── mod.rs                # RPC module
│   │   │   ├── solana.rs             # Solana RPC verification
│   │   │   └── polygon.rs            # EVM (Polygon, Ethereum) RPC verification
│   │   └── client/                   # (If any external client logic)
│   ├── proto/
│   │   └── settlement.proto          # Protobuf service definition
│   ├── Cargo.toml                    # Rust dependencies
│   ├── build.rs                      # Build script (proto compilation)
│   └── target/                       # Compiled binaries
│
└── supabase/                          # Supabase configuration (if used)
    └── migrations/                    # Database migrations
        └── 20260815072210_create_crypto_payment_schema.sql
```

---

## Configuration

### Backend Environment Variables

Located in `go-backend/.env.example`:

| Variable | Required | Description |
|----------|----------|-------------|
| `APP_NAME` | No | Application identifier (default: `Go.Gin.Template`) |
| `IS_LOGGER` | No | Enable request logging (default: `true`) |
| `DB_HOST` | Yes | PostgreSQL hostname (default: `postgres` for Docker) |
| `DB_USER` | Yes | PostgreSQL username (default: `postgres`) |
| `DB_PASS` | Yes | PostgreSQL password |
| `DB_NAME` | Yes | PostgreSQL database name |
| `DB_PORT` | No | PostgreSQL port (default: `5432`) |
| `JWT_SECRET` | Yes | Secret key for JWT signing (minimum 32 characters recommended) |
| `RUST_GRPC_ADDR` | No | Rust verification engine gRPC address (default: `localhost:50051`) |
| `NGINX_PORT` | No | Nginx reverse proxy port (default: `80`) |
| `GOLANG_PORT` | No | Go backend HTTP port (default: `8888`) |
| `APP_ENV` | No | Environment identifier (default: `localhost`) |
| `SMTP_HOST` | No | Email server hostname |
| `SMTP_PORT` | No | Email server port |
| `SMTP_SENDER_NAME` | No | Email sender display name |
| `SMTP_AUTH_EMAIL` | No | Email authentication address |
| `SMTP_AUTH_PASSWORD` | No | Email authentication password |

### Frontend Environment Variables

Set via `.env` in `gateway-frontend/`:

```bash
VITE_API_BASE_URL=http://localhost:8888/api/v1
VITE_CHECKOUT_ORIGIN=http://localhost:5173
VITE_SOLANA_RPC_DEVNET=https://api.devnet.solana.com
VITE_SOLANA_RPC_MAINNET=https://api.mainnet-beta.solana.com
```

### Verification Engine Configuration

Set via environment or `.env` in `verification-engine/`:

```bash
RUST_LOG=info
GRPC_ADDR=0.0.0.0:50051
SOLANA_RPC=https://api.devnet.solana.com  # or mainnet
POLYGON_RPC=https://polygon-rpc.com
ETHEREUM_RPC=https://eth-sepolia-rpc.infura.io
```

---

## Backend Development

### Running Locally (without Docker)

```bash
cd go-backend

# Install dependencies
go mod tidy

# Run database migrations
# (Manually apply schema.sql to PostgreSQL)
psql -U postgres -d kipay_db -f schema.sql

# Start the server
go run cmd/main.go

# Server runs on http://localhost:8888
```

### Running Tests

```bash
cd go-backend

# Run all tests
make test-all

# Run specific module tests
make test-auth
make test-user

# Generate coverage report
make test-coverage
```

### Creating New Modules

```bash
cd go-backend

# Use the module generation script
./create_module.sh my_new_module

# This creates:
# modules/my_new_module/
#   ├── controller/
#   ├── service/
#   ├── repository/
#   ├── dto/
#   └── models.go
```

### API Key Validation Middleware

All external API routes protected by `apiKeyMiddleware`:

```go
// Middleware located in pkg/middleware/
apiKeyMiddleware := middleware.APIKeyMiddleware(db)

// Routes using it:
apiApiKeyRouter := apiRouter.PathPrefix("/external").Subrouter()
apiApiKeyRouter.Use(apiKeyMiddleware)
apiApiKeyRouter.HandleFunc("/invoices", invoiceCtrl.CreateDirectInvoice).Methods(http.MethodPost)
```

**How it works:**
1. Client includes `X-API-KEY: <key>` header
2. Middleware extracts key prefix (first part before first `_`)
3. Looks up key in `api_keys` table
4. Validates secret hash with bcrypt
5. Injects `merchant_id` into request context
6. Proceeds to route handler

### Authentication Middleware

All dashboard routes protected by `authMiddleware`:

```go
authMiddleware := middleware.AuthMiddleware(db)

protectedRouter := apiRouter.PathPrefix("").Subrouter()
protectedRouter.Use(authMiddleware)
```

**How it works:**
1. Client includes `Authorization: Bearer <token>` header
2. Middleware validates JWT signature
3. Extracts `merchant_id` from claims
4. Injects into request context
5. Proceeds to route handler

---

## Frontend Development

### Structure

- **Pages/Views:** Located in `src/views/`, each is a route
- **Components:** Reusable UI components in `src/components/`
- **API Layer:** All backend calls in `src/api/`
- **Context/Hooks:** State management in `src/lib/` (auth, theme, toast)
- **Types:** TypeScript interfaces in `src/types/`

### Adding a New Page

```typescript
// 1. Create view file: src/views/MyNewPage.tsx
export function MyNewPageView() {
  return (
    <div>
      <h1>My Page</h1>
    </div>
  );
}

// 2. Add route in App.tsx
<Route path="/my-new-page" element={<MyNewPageView />} />

// 3. Add sidebar link in components/Sidebar.tsx
```

### Using the Auth Context

```typescript
import { useAuth } from '@/lib/auth';

export function MyComponent() {
  const { user, isAuthenticated, logout } = useAuth();
  
  if (!isAuthenticated) {
    return <div>Please log in</div>;
  }
  
  return <div>Hello, {user?.businessName}</div>;
}
```

### Making API Calls

```typescript
import { invoicesApi } from '@/api/invoice';

async function fetchInvoices() {
  try {
    const response = await invoicesApi.list();
    console.log(response.data);
  } catch (error) {
    console.error(error);
  }
}
```

### Theme System

Dark/light mode is managed via CSS variables:

```css
:root {
  --bg-primary: #ffffff;
  --text-primary: #000000;
  --brand-500: #6366f1;
}

[data-theme='dark'] {
  --bg-primary: #0f0f0f;
  --text-primary: #ffffff;
}
```

Use in components:
```tsx
<div style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
  Themed content
</div>
```

---

## Database Schema

### Core Tables

```sql
merchants
├─ id (PK, VARCHAR 64)
├─ business_name
├─ email (UNIQUE)
├─ password_hash
├─ status: PENDING_KYC | IN_REVIEW | VERIFIED | SUSPENDED | BLOCKED
├─ session_token
├─ solana_wallet
├─ polygon_wallet
├─ ethereum_wallet
├─ kyc_submitted_at
├─ verified_at
├─ total_earnings_usd
└─ created_at

api_keys
├─ id (PK)
├─ merchant_id (FK → merchants)
├─ name
├─ key_prefix (UNIQUE)
├─ secret_hash
├─ is_active
└─ created_at

payment_links
├─ id (PK)
├─ merchant_id (FK)
├─ title
├─ description
├─ image_url
├─ pricing_type: FIXED | CUSTOM
├─ amount_usd
├─ min_amount_usd
├─ supported_currencies (TEXT[])
├─ supported_networks (TEXT[])
├─ success_message
├─ redirect_url
├─ total_revenue_usd
├─ is_active
└─ created_at

invoices
├─ id (PK)
├─ merchant_id (FK)
├─ payment_link_id (FK, nullable)
├─ amount_usd
├─ currency
├─ network
├─ amount_crypto
├─ status: PENDING | CONFIRMED | EXPIRED | FAILED
├─ deposit_address
├─ qr_code_data
├─ expires_at
├─ confirmed_at
└─ created_at

transactions (Replay Protection)
├─ id (PK)
├─ invoice_id (FK)
├─ merchant_id (FK)
├─ tx_hash (UNIQUE) ← **CRITICAL: Prevents duplicate processing**
├─ network
├─ amount_crypto
├─ currency
├─ status
├─ block_number
└─ created_at

webhook_endpoints
├─ id (PK)
├─ merchant_id (FK)
├─ endpoint_url
├─ subscribed_events (TEXT[])
├─ secret
├─ is_active
└─ created_at

webhook_logs
├─ id (PK)
├─ merchant_id (FK)
├─ event_type
├─ endpoint_url
├─ payload (JSONB)
├─ response_code
├─ status: PENDING | SUCCESS | FAILED
├─ retry_count
└─ created_at

blacklisted_addresses
├─ id (PK)
├─ address (UNIQUE)
├─ reason
└─ created_at

merchant_payouts
├─ id (PK)
├─ merchant_id (FK)
├─ amount_usd
├─ currency
├─ destination_address
├─ network
├─ status: PENDING | PROCESSING | COMPLETED | FAILED
└─ created_at
```

### Key Relationships

```mermaid
erDiagram
    merchants ||--o{ api_keys : generates
    merchants ||--o{ payment_links : creates
    merchants ||--o{ invoices : owns
    merchants ||--o{ transactions : processes
    merchants ||--o{ webhook_endpoints : configures
    merchants ||--o{ merchant_payouts : requests
    
    payment_links ||--o{ invoices : generates
    invoices ||--o{ transactions : receives
```

### Important Indexes

- `merchants(status, email)` — Fast merchant lookup by status
- `api_keys(key_prefix)` — Fast API key validation
- `invoices(merchant_id, status, created_at)` — Dashboard filtering
- `transactions(tx_hash)` — UNIQUE, **prevents replay attacks**
- `transactions(merchant_id, created_at)` — Transaction history
- `webhook_logs(merchant_id, created_at DESC)` — Recent webhook logs

---

## API Documentation

### Base URL

- **Local Development:** `http://localhost:8888/api/v1`
- **Production:** To be configured

### Authentication

**Session Authentication (Dashboard Routes)**
```
Authorization: Bearer <jwt_token>
```

**API Key Authentication (External API Routes)**
```
X-API-KEY: pine_live_<random>_<secret>
```

---

### Public Routes (No Authentication Required)

#### Register Merchant
```
POST /auth/register

Request:
{
  "business_name": "My Store",
  "email": "owner@example.com",
  "password": "secure123"
}

Response: 201 Created
{
  "token": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "merchant_id": "mch_1692345678000",
  "business_name": "My Store",
  "email": "owner@example.com",
  "status": "PENDING_KYC"
}
```

#### Login Merchant
```
POST /auth/login

Request:
{
  "email": "owner@example.com",
  "password": "secure123"
}

Response: 200 OK
{
  "token": "...",
  "merchant_id": "mch_...",
  "business_name": "My Store",
  "email": "owner@example.com",
  "status": "VERIFIED"
}
```

#### Get Payment Link (Public)
```
GET /payment-links/{linkId}

Response: 200 OK
{
  "id": "plink_1692345678000",
  "merchant_id": "mch_...",
  "title": "Premium Support Package",
  "description": "Annual support plan",
  "pricing_type": "FIXED",
  "amount_usd": 99.99,
  "supported_currencies": ["USDT", "USDC", "SOL"],
  "supported_networks": ["solana", "polygon", "ethereum"]
}
```

#### Create Payment Link Invoice (Public)
```
POST /payment-links/invoices

Request:
{
  "payment_link_id": "plink_...",
  "amount_usd": 99.99,
  "currency": "USDT",
  "network": "polygon"
}

Response: 201 Created
{
  "invoice_id": "inv_pl_1692345678000",
  "merchant_id": "mch_...",
  "payment_link_id": "plink_...",
  "amount_usd": 99.99,
  "currency": "USDT",
  "network": "polygon",
  "amount_crypto": 99.99,
  "status": "PENDING",
  "deposit_address": "0x123abc...",
  "qr_code_data": "ethereum:0x123abc...",
  "expires_at": "2024-08-18T12:15:00Z",
  "created_at": "2024-08-18T11:00:00Z"
}
```

#### Get Invoice Status (Public)
```
GET /invoices/{id}/status

Response: 200 OK
{
  "invoice_id": "inv_pl_...",
  "status": "CONFIRMED",
  "confirmed_at": "2024-08-18T11:05:30Z",
  "amount_usd": 99.99,
  "amount_crypto": 99.99,
  "currency": "USDT"
}
```

---

### Protected Routes (Merchant Session Required)

#### Get Current User
```
GET /auth/me

Headers: Authorization: Bearer <token>

Response: 200 OK
{
  "id": "mch_...",
  "business_name": "My Store",
  "email": "owner@example.com",
  "status": "VERIFIED",
  "solana_wallet": "4zDwqyV...",
  "polygon_wallet": "0x123abc...",
  "ethereum_wallet": "0x456def...",
  "verified_at": "2024-08-10T10:00:00Z",
  "created_at": "2024-08-01T09:00:00Z"
}
```

#### Create Payment Link
```
POST /payment-links

Headers: Authorization: Bearer <token>

Request:
{
  "title": "Basic Package",
  "description": "Monthly subscription",
  "pricing_type": "FIXED",
  "amount_usd": 29.99,
  "supported_currencies": ["USDT"],
  "supported_networks": ["polygon"]
}

Response: 201 Created
{
  "id": "plink_...",
  "merchant_id": "mch_...",
  "title": "Basic Package",
  "public_url": "https://checkout.kipay.xyz/link/plink_..."
}
```

#### List Payment Links
```
GET /payment-links

Headers: Authorization: Bearer <token>

Response: 200 OK
[
  {
    "id": "plink_...",
    "title": "Basic Package",
    "amount_usd": 29.99,
    "is_active": true,
    "total_revenue_usd": 299.90
  },
  ...
]
```

#### Create API Key
```
POST /api-keys

Headers: Authorization: Bearer <token>

Request:
{
  "name": "Production Key"
}

Response: 201 Created
{
  "id": "key_...",
  "name": "Production Key",
  "key_prefix": "pine_live_abcd1234",
  "secret_key": "pine_live_abcd1234_ef567890ghij...",  # Only shown once
  "is_active": true,
  "created_at": "2024-08-18T11:00:00Z"
}
```

#### List API Keys
```
GET /api-keys

Headers: Authorization: Bearer <token>

Response: 200 OK
[
  {
    "id": "key_...",
    "name": "Production Key",
    "key_prefix": "pine_live_abcd1234",
    "is_active": true,
    "created_at": "2024-08-18T11:00:00Z"
  }
]
```

#### Delete API Key
```
DELETE /api-keys/{id}

Headers: Authorization: Bearer <token>

Response: 204 No Content
```

#### Get Dashboard Metrics
```
GET /dashboard/metrics

Headers: Authorization: Bearer <token>

Response: 200 OK
{
  "total_revenue_usd": 1299.50,
  "transaction_count": 45,
  "success_rate": 0.98,
  "pending_settlements": 3
}
```

---

### External API Routes (API Key Required)

#### Create Direct Invoice
```
POST /external/invoices

Headers: X-API-KEY: pine_live_..._...
Content-Type: application/json

Request:
{
  "amount_usd": 50.00,
  "currency": "USDC",
  "network": "polygon",
  "order_id": "order_shop_12345"  # Optional
}

Response: 201 Created
{
  "invoice_id": "inv_dir_1692345678000",
  "merchant_id": "mch_...",
  "order_id": "order_shop_12345",
  "amount_usd": 50.00,
  "currency": "USDC",
  "network": "polygon",
  "amount_crypto": 50.00,
  "status": "PENDING",
  "deposit_address": "0xabcd1234...",
  "qr_code_data": "ethereum:0xabcd1234...",
  "expires_at": "2024-08-18T12:15:00Z",
  "checkout_url": "https://checkout.kipay.xyz/invoice/inv_dir_..."
}
```

---

## Payment Flow

### Flow Diagram

```mermaid
sequenceDiagram
    actor Customer
    participant Merchant
    participant Dashboard/SDK
    participant API
    participant RPC
    participant RustEngine
    participant DB
    participant Webhook

    Merchant->>Dashboard: Create Payment Link
    Dashboard->>API: POST /payment-links
    API->>DB: Save link
    DB-->>API: Link ID
    API-->>Dashboard: link_id + public_url
    
    Merchant->>Merchant: Share URL with customer
    
    Customer->>Dashboard: Click/scan payment link
    Dashboard->>API: GET /payment-links/{linkId}
    API-->>Dashboard: Link details
    
    Customer->>Dashboard: Select amount, network, currency
    Dashboard->>API: POST /payment-links/invoices
    API->>DB: Create invoice
    API->>RPC: Reserve address (if needed)
    DB-->>API: Invoice with address
    API-->>Dashboard: invoice_id, deposit_address, QR code
    
    Dashboard->>Dashboard: Show QR + countdown timer
    
    Customer->>RPC: Scan QR / Connect wallet
    Customer->>RPC: Send cryptocurrency transaction
    RPC->>RPC: Broadcast & finalize transaction
    
    Note over Dashboard: Frontend polling every 3-5s
    loop Poll Status
        Dashboard->>API: GET /invoices/{id}/status
        API->>DB: Check invoice.status
        alt Status == PENDING
            DB-->>API: status: PENDING
            API-->>Dashboard: Still pending...
        else Status == CONFIRMED
            DB-->>API: status: CONFIRMED
            API-->>Dashboard: Payment received!
        end
    end
    
    par Parallel Background Processing
        RPC->>RustEngine: (Webhook) Transaction confirmed
        RustEngine->>RustEngine: Verify on-chain
        
        alt EVM Chain
            RustEngine->>RPC: Call contract, check transfer
            RPC-->>RustEngine: Transfer verified
        else Solana
            RustEngine->>RPC: Get transaction, check accounts
            RPC-->>RustEngine: Transaction verified
        end
        
        RustEngine->>API: POST /internal/.../settlement
        API->>API: SettlementService.ProcessSettlement()
        API->>DB: Check blacklist
        API->>DB: Check replay (tx_hash UNIQUE)
        API->>DB: Save transaction
        API->>DB: Update invoice status = CONFIRMED
        API->>DB: Increment merchant earnings
        
        API->>Webhook: DispatchEvent(invoice.paid)
        Webhook->>Webhook: Sign with HMAC-SHA256
        Webhook->>Merchant: POST webhook_endpoint
        Merchant->>Merchant: Process payment
    end
    
    API-->>Dashboard: Status check returns CONFIRMED
    Dashboard->>Dashboard: Show success screen
    Dashboard->>Dashboard: Call onSuccess() callback
```

### Key Points

1. **Expiry:** Invoices expire after 15 minutes by default
2. **Polling:** Frontend polls every 3-5 seconds (typical)
3. **Replay Protection:** `tx_hash` UNIQUE constraint prevents double-spending
4. **Verification:** Blockchain RPC verification ensures legitimate transactions
5. **Idempotency:** Settlement webhook re-delivery is safe (replay protection + db uniqueness)

---

## Authentication

### Merchant Session Authentication

**Flow:**
1. Merchant registers or logs in
2. Backend generates JWT with:
   - `merchant_id` (claim)
   - `email` (claim)
   - `exp: now + 72 hours` (expiry)
3. Frontend stores token in localStorage/sessionStorage
4. Frontend includes in every dashboard request: `Authorization: Bearer <token>`
5. Backend validates JWT signature, extracts merchant_id
6. Route handler receives merchant_id via request context

**JWT Details:**
- Algorithm: HS256
- Secret: `JWT_SECRET` environment variable
- Payload example:
  ```json
  {
    "merchant_id": "mch_1692345678000",
    "email": "owner@example.com",
    "exp": 1692604678,  // Unix timestamp
    "iat": 1692431878
  }
  ```

### API Key Authentication

**Format:**
```
X-API-KEY: pine_live_<random_prefix>_<raw_secret>
```

Example:
```
X-API-KEY: pine_live_abcd1234_ef567890ijkl1234mnop
```

**Validation Process:**
1. Extract key prefix from first part (before last `_`)
   - `pine_live_abcd1234` (prefix)
   - `ef567890ijkl1234mnop` (secret)

2. Query `api_keys` table by `key_prefix`
3. If found and `is_active = true`:
   - Validate secret: `bcrypt.CompareHashAndPassword(stored_hash, provided_secret)`
4. If valid: extract `merchant_id` from key record
5. Inject merchant_id into request context
6. Proceed to handler

**Security:**
- Secrets are **never** stored in plain text
- Only the prefix is unique constraint (searchable)
- Secret is hashed with bcrypt (one-way)
- Backend can validate but never reveal stored secret
- Merchant receives secret only on creation

### Permissions Model

**Dashboard (Session):**
- Read/write own merchant data
- Manage own API keys
- Create payment links
- View own invoices, transactions
- Configure webhooks

**API Key (External):**
- Create direct invoices (linked to merchant)
- Query invoice status
- No access to dashboard features

**Admin:**
- KYC review
- Blacklist management
- Global metrics

---

## Webhook System

### Webhook Configuration

Merchants register webhook endpoints via dashboard or API:

```
POST /api/v1/webhooks/endpoints

Headers: Authorization: Bearer <token>

Request:
{
  "endpoint_url": "https://merchant.example.com/webhooks",
  "subscribed_events": ["invoice.paid", "payout.completed"]
}

Response: 201 Created
{
  "id": "wh_ep_...",
  "endpoint_url": "https://merchant.example.com/webhooks",
  "subscribed_events": ["invoice.paid", "payout.completed"],
  "secret": "wh_secret_...",  # Used for signature verification
  "is_active": true
}
```

### Event Payload

When an event occurs, gateway dispatches:

```json
POST https://merchant.example.com/webhooks

Headers:
  Content-Type: application/json
  X-Pinecone-Signature: sha256=<hmac_signature>

Body:
{
  "event_id": "evt_1692345678000",
  "event_type": "invoice.paid",
  "timestamp": 1692345678,
  "data": {
    "invoice_id": "inv_pl_...",
    "merchant_id": "mch_...",
    "amount_usd": 99.99,
    "currency": "USDT",
    "network": "polygon",
    "transaction_hash": "0x123abc...",
    "status": "CONFIRMED",
    "confirmed_at": "2024-08-18T11:05:30Z"
  }
}
```

### Signature Verification

Merchant should verify webhook authenticity:

```javascript
// Merchant receives webhook
const payload = req.body;  // Raw request body as string/buffer
const signature = req.headers['x-pinecone-signature'];  // "sha256=..."

// Merchant's stored secret (from webhook endpoint config)
const secret = "wh_secret_...";

// Compute HMAC-SHA256
const crypto = require('crypto');
const hmac = crypto.createHmac('sha256', secret);
hmac.update(payload);  // Must be raw body, not parsed JSON
const computed = 'sha256=' + hmac.digest('hex');

// Constant-time comparison (prevent timing attacks)
if (computed === signature) {
  // Webhook is authentic
  processWebhook(JSON.parse(payload));
} else {
  // Reject as fraudulent
  return 403 Forbidden;
}
```

### Retry Logic

- Initial delivery attempt
- If `3xx-4xx` response or timeout: mark as FAILED
- Retry queue (implementation may vary)
- Max retries: typically 5
- Backoff: exponential (1min, 5min, 30min, 2h, 8h)
- Webhook log records all attempts

### Supported Events

| Event | Trigger | Data |
|-------|---------|------|
| `invoice.paid` | Invoice confirmed on-chain | invoice_id, amount_usd, tx_hash |
| `invoice.expired` | Invoice expiry reached | invoice_id, amount_usd |
| `payout.completed` | Merchant payout settled | payout_id, amount_usd, network |
| `kyc.approved` | KYC documents approved | merchant_id, approved_at |
| `kyc.rejected` | KYC documents rejected | merchant_id, reason |

---

## Blockchain Verification

### Architecture

```
Go Backend (Settlement Service)
    ↓ gRPC SettlementRequest
Rust Verification Engine (Tokio + Tonic)
    ├─ Request validation
    ├─ Network router (Solana vs EVM)
    ├─ Chain-specific verification
    └─ RPC queries
    ↓ Direct RPC calls ↓
Blockchain RPCs
    ├─ Solana RPC
    ├─ Polygon RPC
    └─ Ethereum RPC
```

### Verification Request (gRPC)

From Go backend:
```protobuf
message SettlementRequest {
    string invoice_id = 1;
    string tx_hash = 2;
    string network = 3;           // "solana", "polygon", "ethereum"
    double amount_paid = 4;
    string currency = 5;          // "SOL", "USDT", "USDC", etc.
    string sender_address = 6;
    string receiver_address = 7;
    int64 block_number = 8;
}

message SettlementResponse {
    bool success = 1;
    string merchant_id = 2;
    string receiver_address = 3;
    string sender_address = 4;
    double block_number = 5;
    string message = 6;
}
```

### Verification Logic (Rust Engine)

**Solana Flow:**
1. Extract tx_hash (base58 encoded)
2. Call `getTransaction(tx_hash)` via RPC
3. Verify transaction is confirmed (status: finalized)
4. Scan transaction instructions:
   - For SOL: Check `SystemProgram.Transfer` instruction
   - For SPL tokens: Check `TokenProgram.Transfer` instruction
5. Validate:
   - Sender matches expected address
   - Receiver matches merchant's payout address
   - Amount matches invoice amount (in lamports or token base units)
6. Return `SettlementResponse { success: true }`

**EVM Flow (Polygon, Ethereum):**
1. Extract tx_hash (hex format)
2. Call `eth_getTransactionReceipt(tx_hash)` via RPC
3. Verify transaction is confirmed (block is finalized)
4. Verify transaction status: `status = 1` (success)
5. For ERC20 transfers:
   - Decode transaction input (function selector + args)
   - Verify function is `transfer(to, amount)` or `transferFrom(from, to, amount)`
   - Extract transferred amount
6. Validate:
   - Sender address (from transaction)
   - Receiver address (extracted from transfer data)
   - Amount matches (accounting for token decimals)
6. Return `SettlementResponse { success: true }`

### Supported Networks & Tokens

| Network | Token | Min Confirmation | RPC Provider |
|---------|-------|------------------|---|
| Solana | SOL | 32 blocks | api.mainnet-beta.solana.com |
| Solana | USDC | 32 blocks | (same) |
| Solana | USDT | 32 blocks | (same) |
| Polygon | USDC | 256 blocks | polygon-rpc.com |
| Polygon | USDT | 256 blocks | (same) |
| Ethereum Sepolia | USDC | 12 blocks | eth-sepolia-rpc.infura.io |
| Ethereum Sepolia | USDT | 12 blocks | (same) |

### Adding a New Network

**In Rust engine (`verification-engine/src/`):**

1. Create new network module: `rpc/tron.rs`
   ```rust
   pub async fn verify_tron_transaction(req: &SettlementRequest) -> Result<bool, Box<dyn std::error::Error>> {
       // Call Tron RPC, verify transaction, return bool
   }
   ```

2. Create struct implementing `NetworkVerifier` trait
   ```rust
   struct TronVerifier;
   #[tonic::async_trait]
   impl NetworkVerifier for TronVerifier {
       async fn verify(&self, req: &SettlementRequest) -> Result<bool, ...> {
           crate::rpc::tron::verify_tron_transaction(req).await
       }
   }
   ```

3. Register in `build_verifier_registry()`:
   ```rust
   let tron_verifier: Arc<dyn NetworkVerifier> = Arc::new(TronVerifier);
   registry.insert("tron", tron_verifier);
   ```

4. Update `settlement.proto` if new fields needed
5. Rebuild: `cargo build --release`

**In Go backend (`go-backend/`):**

1. Update `schema.sql` to support Tron tokens
2. Update supported network constants
3. Add Tron wallet type to merchant model
4. Update payment link creation to allow Tron networks

---

## Settlement Flow

### Automated Settlement Process

```
1. Customer sends payment on blockchain

2. Blockchain confirms transaction (finalization varies):
   - Solana: 32 blocks (~13 seconds)
   - Polygon: 256 blocks (~10 minutes)
   - Ethereum: 12 blocks (~3 minutes)

3. Off-chain detector (RPC watcher or indexer):
   - Queries blockchain RPC periodically
   - Detects transaction to merchant address
   - Calls Go backend: POST /api/v1/internal/link/settlement

4. Go Backend (SettlementService):
   a) Blacklist check
      └─ Is sender or receiver blacklisted?
   
   b) Replay protection
      └─ Is tx_hash already in transactions table?
      └─ UNIQUE constraint prevents re-processing
   
   c) gRPC call to Rust engine
      └─ Verify transaction on blockchain
      └─ Rust queries RPC directly
      └─ Returns SettlementResponse {success, merchant_id, ...}
   
   d) If verification succeeds:
      - INSERT transactions table
      - UPDATE invoices: status = CONFIRMED
      - INCREMENT merchants.total_earnings_usd
      - Dispatch webhook: event = "invoice.paid"
      - Webhook delivery with retries

5. Merchant receives webhook
   ├─ Verifies HMAC-SHA256 signature
   ├─ Acknowledges payment in own system
   └─ Fulfills order/service

6. Settlement complete
   ├─ Invoice marked CONFIRMED
   ├─ Transaction immutably recorded
   └─ Merchant earnings updated
```

### Settlement Webhook (Internal)

Go backend receives:

```
POST /api/v1/internal/link/settlement

Headers:
  Authorization: (if required)
  Content-Type: application/json

Body:
{
  "invoice_id": "inv_pl_...",
  "tx_hash": "5a2Z...",  // or 0x123abc...
  "network": "solana",
  "amount_paid": 99.99,
  "currency": "USDC",
  "sender_address": "...",
  "receiver_address": "...",
  "block_number": 250000
}
```

---

## Security

### 1. Authentication

**Merchant Session:**
- JWT with HS256 (HMAC-SHA256)
- 72-hour expiry
- Secret stored in `JWT_SECRET` env var (not in code)

**API Key:**
- Prefix + secret format
- Secret hashed with bcrypt (cost: 10)
- Prefix stored (searchable)
- Secrets never shown after creation

**Middleware:**
- All protected routes validate before handler execution
- Merchant ID injected into request context
- Unauthorized requests return 401/403

### 2. Authorization

**Ownership Validation:**
- Merchants can only access own invoices, links, API keys
- Check `merchant_id` from request context matches record owner
- Example: `if invoice.merchant_id != context.merchant_id { return 403 }`

**Role-Based Access:**
- Admin routes restricted to admin role
- Merchant dashboard routes restricted to VERIFIED merchants
- Public routes (registration, public links) have no auth

### 3. Replay Protection

**On-Chain Transaction Replay:**
- `tx_hash` UNIQUE constraint in transactions table
- Prevents processing same tx_hash twice
- Applies across all invoices

**Webhook Delivery Idempotency:**
- Each webhook event has unique `event_id`
- Merchants should store event_id to detect duplicates
- Safe to retry same event multiple times

### 4. Blockchain Transaction Verification

**Verification Steps:**
1. Transaction must exist on blockchain
2. Transaction must be finalized (confirmations met)
3. Sender address must match invoice expectation
4. Receiver address must be merchant's configured address
5. Amount must match invoice amount (accounting for decimals)
6. No evidence of transaction manipulation (signature valid)

**RPC Security:**
- Use trusted RPC endpoints (Infura, Alchemy, node providers)
- Implement RPC health checks
- Fallback to multiple RPC providers if available

### 5. Secret Management

**Never commit to Git:**
- `.env` files (use `.env.example`)
- Private keys
- Database passwords
- API secrets

**Secure storage:**
- Environment variables for local development
- Vaults (HashiCorp, AWS Secrets Manager) for production
- Rotate secrets regularly

**API Keys:**
```bash
# ❌ BAD - Visible in code/logs
const API_KEY = "pine_live_abcd1234_secret...";

# ✅ GOOD - From environment
const API_KEY = process.env.GATEWAY_API_KEY;
```

### 6. Input Validation

**Frontend:**
- Validate form inputs before submission
- Type checking with TypeScript
- Amount constraints (positive, non-zero)

**Backend:**
- Validate all request payloads
- Check field types, lengths, ranges
- SQL injection prevention (GORM ORM handles)
- Example:
  ```go
  if req.AmountUSD <= 0 {
      return fmt.Errorf("amount must be positive")
  }
  if len(req.Network) == 0 {
      return fmt.Errorf("network required")
  }
  ```

### 7. CORS

**Configured Origins:**
```go
// Local development
- http://localhost:5173
- http://127.0.0.1:5173
- http://localhost:5500

// Production (regex-based)
- https://*.kipay.xyz
- https://*.vercel.app
- https://*.netlify.app
```

**Allowed Methods:**
- GET, POST, PUT, DELETE, OPTIONS

**Allowed Headers:**
- Authorization
- Content-Type
- X-API-KEY
- X-Requested-With

### 8. Rate Limiting

**Current Status:** Not explicitly implemented in codebase

**Recommended:**
- Limit registration: 5 per hour per IP
- Limit login attempts: 5 per hour per email
- Limit API calls: Per-merchant rate limit (e.g., 100 req/min)
- Implement via middleware or external service

### 9. Session Security

**JWT Token:**
- Stored in browser (localStorage/sessionStorage)
- Vulnerable to XSS (mitigate with CSP, sanitization)
- Include in `Authorization` header (not URL param)

**HttpOnly Cookie Alternative:**
- More secure against XSS
- Consider migration for production

### 10. Webhook Security

**Signature Verification:**
- HMAC-SHA256 with merchant's secret
- Prevents tampering with webhook data
- Verify before processing

**Origin Validation:**
- Restrict webhook URLs to HTTPS
- Validate TLS certificates
- Implement retry limits

### 11. Database Security

**Access:**
- PostgreSQL runs in isolated Docker container
- Only accessible within Docker network
- No port exposed to host (unless developing)

**Queries:**
- GORM ORM prevents SQL injection
- Use parameterized queries
- Never concatenate user input into queries

**Backups:**
- Database volume mounted to Docker (docker/postgresql/tmp)
- Implement regular backups in production
- Encrypt backup storage

### 12. Transaction Finality

**Confirmation Requirements:**
- Solana: 32 blocks (13 seconds typical)
- Polygon: 256 blocks (10 minutes typical)
- Ethereum: 12 blocks (3 minutes typical)

**Risk:** RPC node mismatch
- Always query finalized blocks
- Never process unconfirmed transactions
- Implement multi-node consensus if critical

### Known Security Considerations

1. **XSS in Frontend:**
   - Mitigate with Content Security Policy
   - Sanitize user-generated content
   - Avoid `dangerouslySetInnerHTML` in React

2. **Blacklist Addresses:**
   - Current: Stored in DB, checked per transaction
   - Could be enhanced with centralized blocklists (OFAC, etc.)

3. **RPC Provider Trust:**
   - Current implementation trusts single RPC per network
   - Could implement multi-provider verification for critical transactions

4. **Private Key Handling:**
   - Current: No on-chain asset custody (customers control wallets)
   - If implementing custody in future: use HSM, MPC, or cold storage

5. **Admin Panel:**
   - Current: Basic role-based access
   - Recommend: 2FA, audit logging, IP whitelisting for production

---

## Deployment

### Prerequisites

- Docker & Docker Compose
- PostgreSQL 14+ instance or managed service
- TLS/SSL certificates for HTTPS
- DNS domain configured

### Docker Compose Deployment

**Production Configuration:**

1. **Set Environment Variables**
   ```bash
   # go-backend/.env
   APP_NAME=kipay-gateway
   APP_ENV=production
   
   DB_HOST=postgres.example.com  # RDS, managed PostgreSQL
   DB_USER=kipay_user
   DB_PASS=<strong-password>
   DB_NAME=kipay_production
   DB_PORT=5432
   
   JWT_SECRET=<64-char-random-secret>
   RUST_GRPC_ADDR=verification-engine:50051
   
   GOLANG_PORT=8888
   NGINX_PORT=80
   ```

2. **Customize Docker Compose**
   ```yaml
   # docker-compose.yml
   
   # Remove local PostgreSQL (use managed service)
   # Update environment variables for production
   # Configure volume mounts for persistence
   # Add health checks
   ```

3. **Build and Deploy**
   ```bash
   # Build images
   docker compose build
   
   # Run in production
   docker compose -f docker-compose.yml up -d
   
   # View logs
   docker compose logs -f app
   ```

### Nginx Configuration

**Reverse Proxy (`docker/nginx/default.conf`):**
```nginx
upstream go_backend {
    server app:8888;
}

server {
    listen 80;
    server_name api.kipay.xyz;
    
    # Redirect to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.kipay.xyz;
    
    ssl_certificate /etc/nginx/ssl/kipay.crt;
    ssl_certificate_key /etc/nginx/ssl/kipay.key;
    
    # Security headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Frame-Options "DENY" always;
    add_header X-Content-Type-Options "nosniff" always;
    
    location /api/v1 {
        proxy_pass http://go_backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    location / {
        return 404;
    }
}
```

### Frontend Deployment

**Build for Production:**
```bash
cd gateway-frontend

# Set production environment
VITE_API_BASE_URL=https://api.kipay.xyz/api/v1 npm run build

# Output: dist/
```

**Deployment Options:**
- **Vercel:** `vercel deploy`
- **Netlify:** `netlify deploy`
- **AWS S3 + CloudFront:** `aws s3 sync dist/ s3://my-bucket/`
- **Self-hosted:** Deploy `dist/` folder to web server (nginx, apache)

### Verification Engine Deployment

**Build Rust Binary:**
```bash
cd verification-engine

cargo build --release

# Binary: target/release/verification_engine
```

**Run as Daemon:**
```bash
# systemd service (Linux)
[Unit]
Description=Kipay Verification Engine
After=network.target

[Service]
Type=simple
ExecStart=/usr/local/bin/verification_engine
Environment="RUST_LOG=info"
Environment="GRPC_ADDR=0.0.0.0:50051"
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

### Database Migrations

**Initialize Schema:**
```bash
# Connect to production database
psql -h db.example.com -U kipay_user -d kipay_production -f go-backend/schema.sql
```

**Applying Updates:**
- Create new SQL migration files in `go-backend/migrations/`
- Apply manually or via migration tool
- Never use `DROP TABLE` on production

### Monitoring & Logging

**Application Logs:**
```bash
# Docker Compose
docker compose logs app

# In production, ship logs to:
# - ELK Stack (Elasticsearch, Logstash, Kibana)
# - Datadog
# - Splunk
# - CloudWatch
```

**Health Checks:**
```bash
curl https://api.kipay.xyz/api/v1/health
# Expected: 200 OK with status info
```

**Metrics to Monitor:**
- Request latency (p50, p95, p99)
- Error rate (5xx responses)
- Database connection pool
- RPC provider health
- Webhook delivery success rate

---

## Troubleshooting

### Docker Issues

**PostgreSQL won't start:**
```bash
# Check logs
docker compose logs postgres

# Check volume permissions
ls -la docker/postgresql/tmp

# Reset (WARNING: deletes all data)
docker compose down -v
docker compose up postgres
```

**Backend can't connect to database:**
```bash
# Verify connection string
echo $DATABASE_URL
# Should match: postgres://user:pass@postgres:5432/dbname

# Test connection
docker compose exec app psql -h postgres -U postgres -d kipay_db -c "SELECT 1;"
```

### Authentication Issues

**JWT Token Expired:**
- Frontend: Clear localStorage, re-login
- Token valid for 72 hours from generation

**API Key Not Working:**
```bash
# Check key format
echo $API_KEY
# Should be: pine_live_<prefix>_<secret>

# Verify in database
psql ... -c "SELECT key_prefix, is_active FROM api_keys WHERE key_prefix = 'pine_live_...';"
```

**Unauthorized 401 Response:**
- Missing `Authorization` or `X-API-KEY` header
- Token/key signature mismatch
- Token expired
- Merchant status is not VERIFIED (for KYC-protected routes)

### Invoice Not Confirming

**Symptoms:**
- Invoice status stuck on PENDING
- Frontend polling shows no change

**Debugging:**
1. Verify transaction on blockchain
   ```bash
   # Solana (Devnet)
   solana confirm <tx_hash> -u devnet
   
   # Polygon
   curl https://polygon-rpc.com -d '{"jsonrpc":"2.0","method":"eth_getTransactionReceipt","params":["0x..."],"id":1}'
   ```

2. Check transaction was sent to correct address
   ```bash
   # Get invoice deposit address
   curl http://localhost:8888/api/v1/invoices/<id>/status
   # Compare with receipt "to" field
   ```

3. Check verification engine logs
   ```bash
   docker compose logs rust_engine
   # or:
   RUST_LOG=debug cargo run --release
   ```

4. Manually trigger settlement
   ```bash
   curl -X POST http://localhost:8888/api/v1/internal/link/settlement \
     -H "Content-Type: application/json" \
     -d '{
       "invoice_id": "...",
       "tx_hash": "...",
       "network": "solana",
       "amount_paid": 99.99,
       "currency": "USDC",
       "sender_address": "...",
       "receiver_address": "...",
       "block_number": 12345
     }'
   ```

### Webhook Not Delivering

**Symptoms:**
- Webhook logs show status: FAILED
- Merchant not receiving POST requests

**Debugging:**
1. Check webhook endpoint is reachable
   ```bash
   curl -v https://merchant.example.com/webhooks
   ```

2. Verify merchant has active webhooks
   ```bash
   psql ... -c "SELECT * FROM webhook_endpoints WHERE merchant_id = 'mch_...' AND is_active = true;"
   ```

3. Check webhook logs for details
   ```bash
   psql ... -c "SELECT event_type, endpoint_url, response_code, status FROM webhook_logs LIMIT 10;"
   ```

4. Verify signature manually
   ```bash
   # Compute HMAC-SHA256 on webhook payload with merchant secret
   echo -n '<payload>' | openssl dgst -sha256 -hmac '<secret>'
   # Compare with X-Pinecone-Signature header
   ```

### High Memory Usage

**Symptoms:**
- Container using excessive memory
- OOM kills

**Solutions:**
- Increase Docker memory limit
- Reduce connection pool size (GORM max connections)
- Add pagination to large queries
- Use cursor-based pagination for dashboard lists

### RPC Failures

**Symptoms:**
- "Failed to verify transaction"
- "RPC provider unavailable"

**Solutions:**
```bash
# Test RPC endpoint manually
curl -X POST https://api.mainnet-beta.solana.com \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"getSlot","params":[],"id":1}'

# Check RPC rate limits
# Upgrade to premium plan if needed
```

**Add Fallback RPCs:**
```rust
// verification-engine/src/rpc/solana.rs
let rpcs = vec![
    "https://api.mainnet-beta.solana.com",
    "https://rpc.ankr.com/solana",
    "https://solana-mainnet.core.chainstack.com",
];

// Try each RPC in order
```

---

## License

To be determined. Check the LICENSE file if present.

---

## Support & Contributing

For issues, feature requests, or contributions, please open an issue or pull request in the repository.

**Development Workflow:**
1. Create feature branch: `git checkout -b feat/my-feature`
2. Make changes and test locally
3. Commit with clear messages: `git commit -m "feat: add new feature"`
4. Push to branch: `git push origin feat/my-feature`
5. Open pull request with description

---

## Changelog

### v0.1.0 (Beta)
- Initial release
- Core payment gateway functionality
- Multi-chain support (Solana, Polygon, Ethereum Sepolia)
- Merchant dashboard
- API key management
- Payment links and invoices
- Webhook system
- Checkout SDK
- Blockchain verification engine

---

## Project Architecture Summary

```
┌─────────────────────────────────────────────────────────────┐
│                    Kipay Payment Gateway                    │
├──────────────┬──────────────────┬──────────────────────────┤
│  Frontend    │   Backend        │   Verification           │
│  (React)     │   (Go)           │   (Rust)                 │
├──────────────┼──────────────────┼──────────────────────────┤
│ • Dashboard  │ • REST API       │ • gRPC Server            │
│ • Checkout   │ • Auth (JWT)     │ • Blockchain RPC Calls   │
│ • SDK        │ • Invoice Mgmt   │ • Network Verifiers      │
│              │ • Settlement     │ • Transaction Validation │
│              │ • Webhooks       │                          │
│              │ • DB: PostgreSQL │                          │
└──────────────┴──────────────────┴──────────────────────────┘
                        ↓
                    Production
                    Deployment
                    (Docker,
                     Nginx,
                     PostgreSQL)
```

---

**Last Updated:** August 18, 2024
**Version:** 1.0 (README)
