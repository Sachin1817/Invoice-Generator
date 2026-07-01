import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface BusinessProfile {
  name: string;
  email: string;
  phone?: string;
  address: string;
  logoUrl?: string;
  taxId?: string;
  defaultCurrency: string; // ISO 4217, e.g. "USD"
  defaultTaxRate: number; // percentage, e.g. 8.5
  invoiceNumberPrefix: string; // e.g. "INV-"
  nextInvoiceNumber: number;
  bankDetails?: string;
  invoiceNotesDefault?: string; // default terms/footer text
}

export interface Customer {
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

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number; // in cents
  taxable: boolean; // whether this line is subject to tax
  discountPercent?: number; // optional per-line discount percentage
}

export type InvoiceStatus = "draft" | "sent" | "paid" | "overdue" | "void";

export interface Invoice {
  id: string;
  invoiceNumber: string; // auto-generated from BusinessProfile, editable
  customerId: string;
  customerSnapshot?: Customer; // Snapshot of the customer's info at time of invoicing
  issueDate: string;
  dueDate: string;
  status: InvoiceStatus;
  lineItems: LineItem[];
  taxRate: number; // percentage applied to taxable subtotal
  discountPercent?: number; // invoice-level discount, applied before tax
  shippingFee?: number; // in cents
  currency: string;
  notes?: string;
  terms?: string;
  paymentInstructions?: string;
  createdAt: string;
  updatedAt: string;
  paidAt?: string;
}

interface AppState {
  businessProfile: BusinessProfile;
  customers: Customer[];
  invoices: Invoice[];
  
  // Profile Actions
  updateBusinessProfile: (profile: Partial<BusinessProfile>) => void;
  incrementInvoiceNumber: () => void;
  
  // Customer Actions
  addCustomer: (customer: Omit<Customer, 'id' | 'createdAt'>) => Customer;
  updateCustomer: (id: string, customer: Partial<Customer>) => void;
  deleteCustomer: (id: string) => void;
  
  // Invoice Actions
  addInvoice: (invoice: Omit<Invoice, 'id' | 'createdAt' | 'updatedAt' | 'invoiceNumber'> & { invoiceNumber?: string }) => Invoice;
  updateInvoice: (id: string, invoice: Partial<Invoice>) => void;
  deleteInvoice: (id: string) => void;
  duplicateInvoice: (id: string) => void;
  markAsPaid: (id: string) => void;
  
  // Demo Data
  loadDemoData: () => void;
  clearAllData: () => void;
}

const initialProfile: BusinessProfile = {
  name: '',
  email: '',
  phone: '',
  address: '',
  logoUrl: '',
  taxId: '',
  defaultCurrency: 'USD',
  defaultTaxRate: 8.5,
  invoiceNumberPrefix: 'INV-',
  nextInvoiceNumber: 1001,
  bankDetails: '',
  invoiceNotesDefault: 'Thank you for your business. Terms: Net 30 days.'
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      businessProfile: initialProfile,
      customers: [],
      invoices: [],
      
      updateBusinessProfile: (profile) => set((state) => ({
        businessProfile: { ...state.businessProfile, ...profile }
      })),
      
      incrementInvoiceNumber: () => set((state) => ({
        businessProfile: { 
          ...state.businessProfile, 
          nextInvoiceNumber: state.businessProfile.nextInvoiceNumber + 1 
        }
      })),
      
      addCustomer: (customerData) => {
        const newCustomer: Customer = {
          ...customerData,
          id: Math.random().toString(36).substring(2, 9),
          createdAt: new Date().toISOString()
        };
        set((state) => ({
          customers: [...state.customers, newCustomer]
        }));
        return newCustomer;
      },
      
      updateCustomer: (id, customerData) => set((state) => {
        const updatedCustomers = state.customers.map((c) => 
          c.id === id ? { ...c, ...customerData } : c
        );
        // Also update snapshots in non-finalized invoices if they refer to this customer
        const updatedInvoices = state.invoices.map((inv) => {
          if (inv.customerId === id && inv.status === 'draft') {
            const customerObj = updatedCustomers.find(c => c.id === id);
            return {
              ...inv,
              customerSnapshot: customerObj
            };
          }
          return inv;
        });
        return {
          customers: updatedCustomers,
          invoices: updatedInvoices
        };
      }),
      
      deleteCustomer: (id) => set((state) => {
        // Remove customer from list. Invoices will rely on their customerSnapshot
        return {
          customers: state.customers.filter((c) => c.id !== id)
        };
      }),
      
      addInvoice: (invoiceData) => {
        const profile = get().businessProfile;
        const autoNum = `${profile.invoiceNumberPrefix}${String(profile.nextInvoiceNumber).padStart(4, '0')}`;
        
        // Find customer for snapshot
        const customer = get().customers.find(c => c.id === invoiceData.customerId);
        
        const newInvoice: Invoice = {
          ...invoiceData,
          id: Math.random().toString(36).substring(2, 9),
          invoiceNumber: invoiceData.invoiceNumber || autoNum,
          customerSnapshot: customer,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        
        set((state) => ({
          invoices: [...state.invoices, newInvoice]
        }));
        
        // If we used the auto-generated number, increment it
        if (!invoiceData.invoiceNumber) {
          get().incrementInvoiceNumber();
        }
        
        return newInvoice;
      },
      
      updateInvoice: (id, invoiceData) => set((state) => {
        // If customerId is changing, update snapshot
        let updatedData = { ...invoiceData, updatedAt: new Date().toISOString() };
        if (invoiceData.customerId) {
          const customer = state.customers.find(c => c.id === invoiceData.customerId);
          updatedData = {
            ...updatedData,
            customerSnapshot: customer
          };
        }
        
        return {
          invoices: state.invoices.map((inv) => 
            inv.id === id ? { ...inv, ...updatedData } : inv
          )
        };
      }),
      
      deleteInvoice: (id) => set((state) => ({
        invoices: state.invoices.filter((inv) => inv.id !== id)
      })),
      
      duplicateInvoice: (id) => {
        const source = get().invoices.find(inv => inv.id === id);
        if (!source) return;
        
        const profile = get().businessProfile;
        const autoNum = `${profile.invoiceNumberPrefix}${String(profile.nextInvoiceNumber).padStart(4, '0')}`;
        
        const duplicate: Invoice = {
          ...source,
          id: Math.random().toString(36).substring(2, 9),
          invoiceNumber: autoNum,
          status: 'draft',
          issueDate: new Date().toISOString().split('T')[0],
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          paidAt: undefined
        };
        
        set((state) => ({
          invoices: [...state.invoices, duplicate]
        }));
        
        get().incrementInvoiceNumber();
      },
      
      markAsPaid: (id) => set((state) => ({
        invoices: state.invoices.map((inv) => 
          inv.id === id ? { ...inv, status: 'paid' as const, paidAt: new Date().toISOString(), updatedAt: new Date().toISOString() } : inv
        )
      })),
      
      clearAllData: () => set({
        businessProfile: initialProfile,
        customers: [],
        invoices: []
      }),
      
      loadDemoData: () => {
        const demoCustomers: Customer[] = [
          {
            id: 'cust-1',
            name: 'John Doe',
            company: 'Doe Enterprises Ltd',
            email: 'john@doeenterprises.com',
            phone: '+1 (555) 019-2834',
            billingAddress: '123 Pine St, Suite 400\nSeattle, WA 98101',
            shippingAddress: '123 Pine St, Suite 400\nSeattle, WA 98101',
            taxId: 'US-9988221',
            notes: 'Long-term client. Prefers Net 15 terms.',
            createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: 'cust-2',
            name: 'Sarah Jenkins',
            company: 'Greenway Design Co',
            email: 'sarah@greenwaydesign.io',
            phone: '+1 (555) 021-9988',
            billingAddress: '88 Oak Ave\nPortland, OR 97205',
            shippingAddress: '88 Oak Ave\nPortland, OR 97205',
            taxId: 'US-5544112',
            notes: 'Requires tax breakdown on every line.',
            createdAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: 'cust-3',
            name: 'Alistair Vance',
            company: 'Vance Advisory Group',
            email: 'alistair@vanceadvisory.com',
            phone: '+44 20 7946 0958',
            billingAddress: '45 Pall Mall\nLondon, SW1Y 5JG\nUnited Kingdom',
            taxId: 'GB-8827364',
            notes: 'UK-based. Billed in GBP or USD.',
            createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
          }
        ];
        
        const demoProfile: BusinessProfile = {
          name: 'Ink & Quill Consulting',
          email: 'hello@inkandquill.com',
          phone: '+1 (555) 123-4567',
          address: '77 Paper Mill Road, Ledger District\nBoston, MA 02108',
          logoUrl: '',
          taxId: 'US-123456789',
          defaultCurrency: 'USD',
          defaultTaxRate: 8.5,
          invoiceNumberPrefix: 'IQ-',
          nextInvoiceNumber: 1008,
          bankDetails: 'Fidelity Trust Bank\nRouting: 021000021\nAccount: 9988-7766-5544',
          invoiceNotesDefault: 'Please transfer payments to the listed bank account. Net 30 days. Late payments incur 1.5% interest per month.'
        };

        const today = new Date();
        const formatDate = (daysOffset: number) => {
          const d = new Date(today);
          d.setDate(today.getDate() + daysOffset);
          return d.toISOString().split('T')[0];
        };

        const demoInvoices: Invoice[] = [
          {
            id: 'inv-1',
            invoiceNumber: 'IQ-1001',
            customerId: 'cust-1',
            customerSnapshot: demoCustomers[0],
            issueDate: formatDate(-45),
            dueDate: formatDate(-15),
            status: 'paid',
            currency: 'USD',
            taxRate: 8.5,
            discountPercent: 10,
            shippingFee: 2500, // $25.00
            lineItems: [
              { id: 'li-1', description: 'Strategy Consulting (Hours)', quantity: 20, unitPrice: 15000, taxable: true }, // 20 * $150 = $3000
              { id: 'li-2', description: 'Brand Identity Design Draft', quantity: 1, unitPrice: 120000, taxable: true },  // $1200
              { id: 'li-3', description: 'Out-of-pocket Travel Expenses', quantity: 1, unitPrice: 34250, taxable: false } // $342.50
            ],
            notes: 'Q2 Kickoff and strategy deliverables.',
            terms: 'Net 30 days',
            paymentInstructions: demoProfile.bankDetails,
            createdAt: new Date(today.getTime() - 45 * 24 * 60 * 60 * 1000).toISOString(),
            updatedAt: new Date(today.getTime() - 15 * 24 * 60 * 60 * 1000).toISOString(),
            paidAt: new Date(today.getTime() - 16 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: 'inv-2',
            invoiceNumber: 'IQ-1002',
            customerId: 'cust-2',
            customerSnapshot: demoCustomers[1],
            issueDate: formatDate(-35),
            dueDate: formatDate(-5),
            status: 'paid',
            currency: 'USD',
            taxRate: 8.5,
            discountPercent: 0,
            shippingFee: 0,
            lineItems: [
              { id: 'li-4', description: 'Web UI Component Development', quantity: 35, unitPrice: 9500, taxable: true }, // 35 * $95 = $3325
              { id: 'li-5', description: 'Server Setup and SSL configuration', quantity: 1, unitPrice: 45000, taxable: true } // $450
            ],
            notes: 'Milestone 2 payment.',
            terms: 'Net 30 days',
            createdAt: new Date(today.getTime() - 35 * 24 * 60 * 60 * 1000).toISOString(),
            updatedAt: new Date(today.getTime() - 6 * 24 * 60 * 60 * 1000).toISOString(),
            paidAt: new Date(today.getTime() - 6 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: 'inv-3',
            invoiceNumber: 'IQ-1003',
            customerId: 'cust-1',
            customerSnapshot: demoCustomers[0],
            issueDate: formatDate(-25),
            dueDate: formatDate(-10),
            status: 'overdue', // overdue status (dueDate passed, not paid)
            currency: 'USD',
            taxRate: 8.5,
            discountPercent: 0,
            shippingFee: 1500, // $15.00
            lineItems: [
              { id: 'li-6', description: 'Ongoing Monthly Copywriting Retainer', quantity: 1, unitPrice: 150000, taxable: true } // $1500
            ],
            notes: 'June copywriting deliverables.',
            terms: 'Net 15 days',
            createdAt: new Date(today.getTime() - 25 * 24 * 60 * 60 * 1000).toISOString(),
            updatedAt: new Date(today.getTime() - 25 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: 'inv-4',
            invoiceNumber: 'IQ-1004',
            customerId: 'cust-3',
            customerSnapshot: demoCustomers[2],
            issueDate: formatDate(-15),
            dueDate: formatDate(15),
            status: 'sent',
            currency: 'USD',
            taxRate: 0, // VAT exempt
            discountPercent: 5,
            shippingFee: 0,
            lineItems: [
              { id: 'li-7', description: 'Financial Modeling Review', quantity: 8, unitPrice: 20000, taxable: false }, // 8 * $200 = $1600
              { id: 'li-8', description: 'Market Entry Research PDF Report', quantity: 1, unitPrice: 300000, taxable: false } // $3000
            ],
            notes: 'Advisory deliverables for Europe entry.',
            terms: 'Net 30 days',
            createdAt: new Date(today.getTime() - 15 * 24 * 60 * 60 * 1000).toISOString(),
            updatedAt: new Date(today.getTime() - 15 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: 'inv-5',
            invoiceNumber: 'IQ-1005',
            customerId: 'cust-2',
            customerSnapshot: demoCustomers[1],
            issueDate: formatDate(-5),
            dueDate: formatDate(25),
            status: 'draft',
            currency: 'USD',
            taxRate: 8.5,
            discountPercent: 0,
            shippingFee: 0,
            lineItems: [
              { id: 'li-9', description: 'Front-end Architecture Consultation', quantity: 10, unitPrice: 12500, taxable: true }, // 10 * $125 = $1250
              { id: 'li-10', description: 'Custom Component Library Setup', quantity: 1, unitPrice: 75000, taxable: true } // $750
            ],
            notes: 'Drafting initial phase proposal.',
            terms: 'Net 30 days',
            createdAt: new Date(today.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString(),
            updatedAt: new Date(today.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: 'inv-6',
            invoiceNumber: 'IQ-1006',
            customerId: 'cust-3',
            customerSnapshot: demoCustomers[2],
            issueDate: formatDate(-30),
            dueDate: formatDate(0),
            status: 'void',
            currency: 'USD',
            taxRate: 8.5,
            discountPercent: 0,
            shippingFee: 0,
            lineItems: [
              { id: 'li-11', description: 'Incorrectly catalogued audit services', quantity: 1, unitPrice: 250000, taxable: true }
            ],
            notes: 'Voided due to incorrect billing currency. Reissued under INV-1007.',
            createdAt: new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString(),
            updatedAt: new Date(today.getTime() - 28 * 24 * 60 * 60 * 1000).toISOString()
          },
          {
            id: 'inv-7',
            invoiceNumber: 'IQ-1007',
            customerId: 'cust-3',
            customerSnapshot: demoCustomers[2],
            issueDate: formatDate(-28),
            dueDate: formatDate(2),
            status: 'sent',
            currency: 'USD',
            taxRate: 0,
            discountPercent: 0,
            shippingFee: 0,
            lineItems: [
              { id: 'li-12', description: 'External Corporate Audit Services', quantity: 1, unitPrice: 250000, taxable: false } // $2500
            ],
            notes: 'Replacement invoice for voided IQ-1006.',
            terms: 'Net 30 days',
            createdAt: new Date(today.getTime() - 28 * 24 * 60 * 60 * 1000).toISOString(),
            updatedAt: new Date(today.getTime() - 28 * 24 * 60 * 60 * 1000).toISOString()
          }
        ];

        set({
          businessProfile: demoProfile,
          customers: demoCustomers,
          invoices: demoInvoices
        });
      }
    }),
    {
      name: 'ledger-invoice-generator-storage'
    }
  )
);
