# Toolsbar CRM & Membership CMS

A production-ready **aMember Pro alternative** with an integrated **Customer 360° CRM**, **Clerk Authentication**, **MongoDB Atlas**, and a modern **Cloud Dock-inspired SaaS UI**.

---

## 📁 Repository Structure

```text
toolsbar-cms/
├── api/
│   └── index.js                   # Vercel Serverless API entrypoint
├── backend/
│   ├── src/
│   │   ├── config/db.js           # MongoDB Atlas Mongoose connection
│   │   ├── controllers/           # Dashboard, CRM, Catalog, Ops & Client Portal
│   │   ├── middleware/            # Clerk JWT verification & Admin RBAC guards
│   │   ├── models/                # Mongoose schemas (User, Product, Subscription, Order, Coupon, Ticket, Affiliate)
│   │   ├── routes/                # Express REST API routes
│   │   ├── utils/
│   │   │   ├── crypto.js          # AES-256-GCM vault encryption & bcrypt (cost 12)
│   │   │   └── logger.js          # Audit activity logging & invoice generator
│   │   ├── seed.js                # Database seeder
│   │   └── server.js              # Express app (Helmet, Rate Limiting, CORS)
│   ├── .env.example               # Safe environment template
│   ├── .gitignore
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/client.js          # Axios client with Clerk token injection
│   │   ├── components/            # Cloud Dock SaaS Shell (Icon Rail + Midnight Sidebar + ⌘K Search)
│   │   ├── context/AuthContext.jsx# Clerk Auth + MongoDB auto-sync
│   │   └── pages/
│   │       ├── admin/             # Overview, Users & CRM, Kanban Pipeline, Products, Coupons, Vault, Orders, Tickets, Affiliates, Settings, Logs
│   │       ├── AuthPages.jsx      # Clerk SignIn / SignUp
│   │       ├── ClientPortal.jsx   # Member Vault, Billing, Helpdesk, Affiliate Portal
│   │       └── Storefront.jsx     # Public Pricing & Coupon Checkout
│   ├── .env.example
│   ├── .gitignore
│   └── package.json
├── .gitignore                     # Protects all .env*, keys, node_modules, dist
├── package.json
└── vercel.json                    # Unified Vercel Full-Stack routing
```

---

## 🔐 Security Architecture

- **Environment Isolation:** All `.env` and `.env.*` files are excluded via `.gitignore`. Only `.env.example` templates are tracked.
- **Vault Encryption at Rest:** Protected resource payloads are encrypted with **AES-256-GCM** (`ENCRYPTION_KEY`) before saving to MongoDB and decrypted only after verifying active subscription entitlement.
- **Authentication & Hashing:** Powered by **Clerk** (`@clerk/clerk-react` + `@clerk/express`) with Svix webhook verification, plus **bcrypt (12 rounds)** and `select: false` on `passwordHash`.
- **API Hardening:** `helmet` security headers, `express-rate-limit` on auth routes, and strict CORS.

---

## 🚀 Local Setup

1. Copy `.env.example` to `.env` in both `backend/` and `frontend/` and fill in your credentials.
2. Install & seed:
   ```bash
   cd backend && npm install && npm run seed && npm run dev
   ```
3. Run the frontend:
   ```bash
   cd frontend && npm install && npm run dev
   ```
