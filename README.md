<div align="center">

<img src="https://readme-typing-svg.demolab.com?font=Lora&size=30&pause=1000&color=2F6F5E&center=true&vCenter=true&width=500&lines=Ledger+Invoice+Generator;Beautifully+Crafted+Invoices" alt="Typing SVG" />

<br/>

<p>
  <img src="https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=white&style=for-the-badge" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white&style=for-the-badge" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-8.1-646CFF?logo=vite&logoColor=white&style=for-the-badge" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?logo=tailwind-css&logoColor=white&style=for-the-badge" alt="TailwindCSS" />
  <img src="https://img.shields.io/badge/Zustand-4.5-FF6B35?style=for-the-badge" alt="Zustand" />
</p>

<p>
  <img src="https://img.shields.io/badge/Offline--First-✓-2F6F5E?style=flat-square" />
  <img src="https://img.shields.io/badge/No_Backend-✓-2F6F5E?style=flat-square" />
  <img src="https://img.shields.io/badge/PDF_Export-✓-2F6F5E?style=flat-square" />
  <img src="https://img.shields.io/badge/Banker's_Rounding-✓-2F6F5E?style=flat-square" />
  <img src="https://img.shields.io/badge/License-MIT-yellow?style=flat-square" />
</p>

<br/>

> **A complete, offline-first invoice management app** styled with a gorgeous **vintage paper ledger-book aesthetic** — built entirely client-side with React 18, TypeScript, and Vite. No servers, no accounts, no internet required.

</div>

---

## ✨ Overview

**Ledger Invoice Generator** is a polished, full-featured invoice management application that runs entirely in your browser. Inspired by the timeless elegance of hand-kept accounting ledgers, it combines a rich vintage aesthetic with modern web technologies to deliver a premium professional tool.

All your data lives in your browser's `localStorage` — private, instant, and always accessible offline.

---

## 🎨 Design System & Aesthetic

The UI faithfully replicates a traditional **hand-kept accounting ledger**, using a carefully curated design system:

| Token | Color | Usage |
|-------|-------|-------|
| **Ivory Paper** | `#FAF7EF` | Base background — emulates aged paper |
| **Deep Ink** | `#21281F` | Primary text — emulates green-black ink |
| **Teal Primary** | `#2F6F5E` | Branding, section titles, CTAs |
| **Brass/Copper** | `#B8863B` | Totals, stamps, success states |
| **Brick Red** | `#A23B2E` | Alerts, overdue stamps, destructive actions |
| **Ledger Spine** | `#1F2A24` | Sidebar — simulates a hardbound book spine |

**Typography:**
- 🖋️ **Lora** — Serif headings & invoice document text
- 🔤 **Inter** — Clean sans-serif UI labels & controls
- 💻 **JetBrains Mono** — Monospaced numerals for precise column alignment

**Status Stamps:**
Invoices display a rotated, textured circular rubber-ink stamp — `PAID`, `DRAFT`, `SENT`, `OVERDUE`, `VOID` — rendered in both the UI preview and exported PDF.

---

## 🚀 Features

<details>
<summary><strong>📊 Dashboard</strong></summary>

- At-a-glance summary tiles (total revenue, outstanding, overdue, draft)
- Recent invoice list with status indicators
- 6-month revenue bar chart
- One-click demo data loader (3 customers + 7 invoices across all statuses)

</details>

<details>
<summary><strong>🧾 Invoice Management</strong></summary>

- Create, edit, duplicate, and delete invoices
- Auto-generated invoice numbers with configurable prefix (e.g. `INV-1001`)
- Manually override invoice numbers when needed
- Line items with per-row quantity, unit price, tax toggle, and discount %
- Invoice-level discount percentage
- Optional shipping fee
- Status workflow: `Draft → Sent → Paid` (or `Overdue` / `Void`)
- One-click **Mark as Paid** action with timestamp recording
- Automatic overdue detection based on due date (no data mutation)

</details>

<details>
<summary><strong>👥 Customer Directory</strong></summary>

- Full CRUD customer management
- Billing & shipping address support
- Tax ID, phone, company, and notes fields
- Persistent invoice history per customer
- **Customer Snapshot Preservation** — historical invoices remain intact even if a customer is later edited or deleted

</details>

<details>
<summary><strong>📄 PDF Export & Printing</strong></summary>

- High-fidelity PDF generation using `@react-pdf/renderer` (100% client-side, offline)
- PDF uses standard fonts: `Times-Roman`, `Helvetica`, `Courier` for maximum compatibility
- File naming: `{prefix}{number}-{customerName}.pdf`
- Clean **Print Layout** mode via `window.print()` — hides UI chrome and prints only the invoice sheet
- Full CSS print stylesheet with page break overrides

</details>

<details>
<summary><strong>⚙️ Settings & Data Management</strong></summary>

- Full Business Profile editor (name, email, phone, address, logo URL, tax ID, bank details)
- Default currency (ISO 4217), tax rate, invoice prefix, and next number
- **JSON Backup & Restore** — export/import all data as a JSON file
- **Database Purge** — clear all data and reset to defaults

</details>

---

## 🧮 Financial Precision: Banker's Rounding

To prevent floating-point drift in monetary calculations:

1. **Integer Cents Storage** — All prices are stored as integers in cents (e.g. `$10.50` → `1050`). Decimal strings are only produced at render time.
2. **Banker's Rounding (Round Half to Even)** — The `roundHalfToEven()` helper rounds `.5` cases to the nearest **even** integer, eliminating systemic accumulation errors:
   - `2.5` → `2` ✓
   - `3.5` → `4` ✓
3. **Pure Calculation Engine** — `calculateInvoiceTotals(invoice)` computes: subtotal → line discounts → invoice discount → taxable base → tax → shipping → total → amount due. Verified by **10 automated test cases**.

---

## 🛠️ Tech Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| **React** | 18.3 | UI framework |
| **TypeScript** | ~6.0 | Type safety |
| **Vite** | 8.1 | Dev server & bundler |
| **Tailwind CSS** | 3.4 | Utility-first styling |
| **Zustand** + Persist | 4.5 | Global state + localStorage persistence |
| **React Router DOM** | 6.22 | Client-side routing |
| **@react-pdf/renderer** | 3.4 | Client-side PDF generation |
| **date-fns** | 3.6 | Date formatting & intervals |
| **Lucide React** | 0.378 | Clean vector icon set |
| **Vitest** | 1.6 | Unit testing suite |
| **@testing-library/react** | 14 | Component testing utilities |

---

## 📁 Project Structure

```
invoice-generator/
├── public/                        # Static assets (favicons, etc.)
├── src/
│   ├── assets/                    # Local SVGs and icons
│   ├── components/
│   │   ├── InvoicePDF.tsx         # PDF document builder & download button
│   │   ├── Sidebar.tsx            # Spine-styled navigation sidebar
│   │   ├── StatusStamp.tsx        # Rubber-stamp visual component
│   │   └── Toast.tsx              # Global notification alerts
│   ├── pages/
│   │   ├── Dashboard.tsx          # Summary tiles, chart, recent invoices
│   │   ├── InvoiceList.tsx        # Ledger registry with filters & search
│   │   ├── InvoiceDetail.tsx      # Ruled-paper invoice view & actions
│   │   ├── InvoiceForm.tsx        # Editor with live calculations & reordering
│   │   ├── Customers.tsx          # Directory, stats, history, edit/create
│   │   └── Settings.tsx           # Business profile, JSON backup, purge
│   ├── store/
│   │   └── useAppStore.ts         # Zustand store, actions & demo seed data
│   ├── utils/
│   │   └── calculateInvoiceTotals.ts  # Pure math calculation engine
│   ├── App.tsx                    # Route table & global layout
│   ├── index.css                  # Tailwind layers, print CSS, fonts
│   ├── main.tsx                   # React mount root
│   └── setupTests.ts              # Vitest global setup
├── test/
│   └── calculateInvoiceTotals.test.ts  # 10 math test cases
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

---

## 💾 Data Models

<details>
<summary><strong>BusinessProfile</strong></summary>

```typescript
interface BusinessProfile {
  name: string;
  email: string;
  phone?: string;
  address: string;
  logoUrl?: string;
  taxId?: string;
  defaultCurrency: string;       // ISO 4217, e.g. "USD"
  defaultTaxRate: number;        // percentage, e.g. 8.5
  invoiceNumberPrefix: string;   // e.g. "INV-"
  nextInvoiceNumber: number;
  bankDetails?: string;
  invoiceNotesDefault?: string;  // default footer / terms text
}
```

</details>

<details>
<summary><strong>Customer</strong></summary>

```typescript
interface Customer {
  id: string;
  name: string;
  company?: string;
  email: string;
  phone?: string;
  billingAddress: string;
  shippingAddress?: string;
  taxId?: string;
  notes?: string;
  createdAt: string;
}
```

</details>

<details>
<summary><strong>Invoice & LineItem</strong></summary>

```typescript
interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;         // Stored in cents (integer)
  taxable: boolean;
  discountPercent?: number;  // Per-line discount %
}

type InvoiceStatus = "draft" | "sent" | "paid" | "overdue" | "void";

interface Invoice {
  id: string;
  invoiceNumber: string;         // Auto-generated, editable
  customerId: string;
  customerSnapshot?: Customer;   // Preserved copy at invoicing time
  issueDate: string;
  dueDate: string;
  status: InvoiceStatus;
  lineItems: LineItem[];
  taxRate: number;               // % applied to taxable subtotal
  discountPercent?: number;      // Invoice-level discount %
  shippingFee?: number;          // Stored in cents (integer)
  currency: string;
  notes?: string;
  terms?: string;
  paymentInstructions?: string;
  createdAt: string;
  updatedAt: string;
  paidAt?: string;
}
```

</details>

---

## ⚡ Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18+
- npm v9+

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/Sachin1817/Invoice-Generator.git
cd Invoice-Generator

# 2. Install dependencies
npm install --legacy-peer-deps

# 3. Start the development server (http://localhost:5173)
npm run dev
```

### Other Commands

```bash
# Run unit tests (Vitest)
npm run test

# Lint the codebase (ESLint)
npm run lint

# Build production bundle → dist/
npm run build

# Preview the production build locally
npm run preview
```

---

## 🗺️ Routes

| Route | Page | Description |
|-------|------|-------------|
| `/` | Dashboard | Summary metrics, chart, recent invoices |
| `/invoices` | Invoice List | Searchable, filterable invoice ledger |
| `/invoices/new` | Invoice Form | Create a new invoice |
| `/invoices/:id` | Invoice Detail | View invoice with stamp, PDF & print actions |
| `/invoices/:id/edit` | Invoice Form | Edit an existing invoice |
| `/customers` | Customers | Customer directory & invoice history |
| `/settings` | Settings | Business profile, backup & data management |

---

## 🔑 Key Implementation Notes

1. **No Backend Required** — 100% client-side. All data is persisted in `localStorage` via Zustand's persist middleware.
2. **Customer Snapshot Preservation** — When an invoice is created or saved, a copy of the customer's profile is stored in `customerSnapshot`. Editing or deleting a customer later does not alter historical invoices.
3. **Automatic Overdue Detection** — Invoices with status `sent` and a past due date are flagged as overdue in the UI dynamically, without mutating the stored status.
4. **Editable Invoice Numbers** — Numbers auto-increment based on your prefix and seed number, but can be freely overridden per invoice.
5. **Demo Seed Data** — On the Dashboard, click **"Load Sample Demo Data"** to instantly populate 3 demo customers and 7 invoices across all status states for testing and exploration.

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the project
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📜 License

Distributed under the **MIT License**. See `LICENSE` for more information.

---

<div align="center">

Made with ❤️ by [Sachin](https://github.com/Sachin1817) &nbsp;•&nbsp; Part of the **30 Days 30 Projects** challenge

⭐ **Star this repo if you found it useful!**

</div>
