import { Document, Page, Text, View, StyleSheet, PDFDownloadLink, Image } from '@react-pdf/renderer';
import type { Invoice, BusinessProfile } from '../store/useAppStore';
import { calculateInvoiceTotals } from '../utils/calculateInvoiceTotals';

// Helper for formatting currencies
const formatCurrency = (cents: number, currency: string = 'USD') => {
  const symbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : `${currency} `;
  const amount = (cents / 100).toFixed(2);
  // Add commas
  const parts = amount.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${symbol}${parts.join('.')}`;
};

// Stylesheet for @react-pdf/renderer
// Uses built-in PDF fonts: Times-Roman (Serif), Helvetica (Sans-serif), Courier (Monospace)
const styles = StyleSheet.create({
  page: {
    fontFamily: 'Helvetica',
    fontSize: 9,
    lineHeight: 1.4,
    padding: 40,
    backgroundColor: '#FAF7EF', // warm paper ivory
    color: '#21281F', // deep ink
  },
  logo: {
    width: 60,
    height: 60,
    objectFit: 'contain',
    marginBottom: 8,
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#DAD3BF',
    paddingBottom: 15,
    marginBottom: 20,
  },
  businessSection: {
    flexDirection: 'column',
    maxWidth: 260,
  },
  businessName: {
    fontFamily: 'Times-Roman',
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2F6F5E', // primary teal
    marginBottom: 4,
  },
  invoiceTitleSection: {
    alignItems: 'flex-end',
  },
  invoiceHeading: {
    fontFamily: 'Times-Roman',
    fontSize: 24,
    fontWeight: 'bold',
    color: '#B8863B', // brass
  },
  invoiceNumber: {
    fontFamily: 'Courier',
    fontSize: 12,
    marginTop: 4,
  },
  metaGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 25,
  },
  metaColumn: {
    flexDirection: 'column',
    width: '48%',
  },
  sectionTitle: {
    fontFamily: 'Times-Roman',
    fontSize: 10,
    fontWeight: 'bold',
    color: '#2F6F5E',
    borderBottomWidth: 1,
    borderBottomColor: '#DAD3BF',
    paddingBottom: 2,
    marginBottom: 5,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  textRegular: {
    marginBottom: 2,
  },
  textBold: {
    fontWeight: 'bold',
    marginBottom: 2,
  },
  textMono: {
    fontFamily: 'Courier',
  },
  // Table styles
  table: {
    marginTop: 10,
    marginBottom: 20,
  },
  tableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#21281F',
    paddingBottom: 4,
    marginBottom: 4,
    fontWeight: 'bold',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#DAD3BF',
    paddingVertical: 5,
    alignItems: 'center',
  },
  colDesc: { width: '50%', textAlign: 'left' },
  colQty: { width: '10%', textAlign: 'center' },
  colPrice: { width: '15%', textAlign: 'right', fontFamily: 'Courier' },
  colTax: { width: '10%', textAlign: 'center' },
  colTotal: { width: '15%', textAlign: 'right', fontFamily: 'Courier' },
  // Summary section
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  notesBlock: {
    width: '55%',
  },
  totalsBlock: {
    width: '40%',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
    borderBottomWidth: 1,
    borderBottomColor: '#DAD3BF',
  },
  grandTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    marginTop: 3,
    borderBottomWidth: 2,
    borderBottomColor: '#B8863B',
    fontWeight: 'bold',
  },
  totalLabel: {
    fontFamily: 'Helvetica',
  },
  totalValue: {
    fontFamily: 'Courier',
  },
  stampContainer: {
    position: 'absolute',
    top: 150,
    right: 60,
    borderWidth: 3,
    borderColor: '#B8863B',
    borderRadius: 50,
    padding: 10,
    transform: 'rotate(-15deg)',
    opacity: 0.75,
  },
  stampText: {
    fontFamily: 'Times-Roman',
    fontSize: 14,
    fontWeight: 'bold',
    color: '#B8863B',
    textAlign: 'center',
    textTransform: 'uppercase',
  },
});

interface InvoicePDFProps {
  invoice: Invoice;
  profile: BusinessProfile;
}

export const InvoicePDFDocument = ({ invoice, profile }: InvoicePDFProps) => {
  const totals = calculateInvoiceTotals(invoice);
  
  // Choose stamp styling depending on status
  let stampColor = '#B8863B'; // Paid = brass
  if (invoice.status === 'overdue') stampColor = '#A23B2E'; // Overdue = red
  if (invoice.status === 'draft') stampColor = '#21281F'; // Draft = ink
  if (invoice.status === 'sent') stampColor = '#2F6F5E'; // Sent = teal
  if (invoice.status === 'void') stampColor = '#9CA3AF'; // Void = gray

  const customer = invoice.customerSnapshot || {
    name: 'Unknown Customer',
    billingAddress: '',
    email: '',
    phone: '',
    company: '',
    taxId: ''
  };

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Status Rubber Stamp Watermark */}
        <View style={[styles.stampContainer, { borderColor: stampColor, transform: 'rotate(-12deg)' }]}>
          <Text style={[styles.stampText, { color: stampColor }]}>
            {invoice.status === 'draft' ? 'DRAFT COPY' : invoice.status.toUpperCase()}
          </Text>
        </View>

        {/* Invoice Header */}
        <View style={styles.headerContainer}>
          <View style={styles.businessSection}>
            {profile.logoUrl ? (
              <Image src={profile.logoUrl} style={styles.logo} />
            ) : null}
            <Text style={styles.businessName}>{profile.name || 'Business Profile'}</Text>
            {profile.address ? <Text style={styles.textRegular}>{profile.address}</Text> : null}
            {profile.email ? <Text style={styles.textRegular}>Email: {profile.email}</Text> : null}
            {profile.phone ? <Text style={styles.textRegular}>Phone: {profile.phone}</Text> : null}
            {profile.taxId ? <Text style={styles.textRegular}>Tax ID: {profile.taxId}</Text> : null}
          </View>

          <View style={styles.invoiceTitleSection}>
            <Text style={styles.invoiceHeading}>INVOICE</Text>
            <Text style={styles.invoiceNumber}>No. {invoice.invoiceNumber}</Text>
            <Text style={{ marginTop: 5 }}>Date: {invoice.issueDate}</Text>
            <Text>Due Date: {invoice.dueDate}</Text>
          </View>
        </View>

        {/* Customer Info / Bill To */}
        <View style={styles.metaGrid}>
          <View style={styles.metaColumn}>
            <Text style={styles.sectionTitle}>Bill To:</Text>
            <Text style={styles.textBold}>{customer.name}</Text>
            {customer.company ? <Text style={styles.textRegular}>{customer.company}</Text> : null}
            {customer.billingAddress ? <Text style={styles.textRegular}>{customer.billingAddress}</Text> : null}
            {customer.email ? <Text style={styles.textRegular}>{customer.email}</Text> : null}
            {customer.phone ? <Text style={styles.textRegular}>{customer.phone}</Text> : null}
            {customer.taxId ? <Text style={styles.textRegular}>Tax ID: {customer.taxId}</Text> : null}
          </View>
          
          <View style={styles.metaColumn}>
            {/* If shipping address is set, display it */}
            {invoice.customerSnapshot?.shippingAddress ? (
              <>
                <Text style={styles.sectionTitle}>Ship To:</Text>
                <Text style={styles.textRegular}>{invoice.customerSnapshot.shippingAddress}</Text>
              </>
            ) : null}
          </View>
        </View>

        {/* Line Items Table */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={styles.colDesc}>Description</Text>
            <Text style={styles.colQty}>Qty</Text>
            <Text style={styles.colPrice}>Unit Price</Text>
            <Text style={styles.colTax}>Tax</Text>
            <Text style={styles.colTotal}>Total</Text>
          </View>

          {invoice.lineItems.map((item) => {
            const lineSub = Math.round((item.quantity || 0) * (item.unitPrice || 0));
            const lineDisc = item.discountPercent ? Math.round(lineSub * (item.discountPercent / 100)) : 0;
            const lineTot = lineSub - lineDisc;

            return (
              <View key={item.id} style={styles.tableRow}>
                <View style={styles.colDesc}>
                  <Text>{item.description}</Text>
                  {item.discountPercent ? (
                    <Text style={{ fontSize: 7, color: '#B8863B' }}>
                      ({item.discountPercent}% line discount applied)
                    </Text>
                  ) : null}
                </View>
                <Text style={styles.colQty}>{item.quantity}</Text>
                <Text style={styles.colPrice}>{formatCurrency(item.unitPrice, invoice.currency)}</Text>
                <Text style={styles.colTax}>{item.taxable ? 'Yes' : 'No'}</Text>
                <Text style={styles.colTotal}>{formatCurrency(lineTot, invoice.currency)}</Text>
              </View>
            );
          })}
        </View>

        {/* Notes & Totals block */}
        <View style={styles.summaryContainer}>
          <View style={styles.notesBlock}>
            {invoice.notes ? (
              <View style={{ marginBottom: 10 }}>
                <Text style={[styles.sectionTitle, { fontSize: 8 }]}>Notes / Terms</Text>
                <Text style={{ fontSize: 8 }}>{invoice.notes}</Text>
              </View>
            ) : null}
            
            {invoice.terms ? (
              <View style={{ marginBottom: 10 }}>
                <Text style={[styles.sectionTitle, { fontSize: 8 }]}>Terms of Payment</Text>
                <Text style={{ fontSize: 8 }}>{invoice.terms}</Text>
              </View>
            ) : null}

            {invoice.paymentInstructions ? (
              <View>
                <Text style={[styles.sectionTitle, { fontSize: 8 }]}>Bank Transfer Instructions</Text>
                <Text style={{ fontSize: 8, fontFamily: 'Courier' }}>{invoice.paymentInstructions}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.totalsBlock}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal</Text>
              <Text style={styles.totalValue}>{formatCurrency(totals.subtotal, invoice.currency)}</Text>
            </View>

            {totals.lineDiscountTotal > 0 ? (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Line Discounts</Text>
                <Text style={[styles.totalValue, { color: '#B8863B' }]}>
                  -{formatCurrency(totals.lineDiscountTotal, invoice.currency)}
                </Text>
              </View>
            ) : null}

            {totals.invoiceDiscountAmount > 0 ? (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Invoice Discount ({invoice.discountPercent}%)</Text>
                <Text style={[styles.totalValue, { color: '#B8863B' }]}>
                  -{formatCurrency(totals.invoiceDiscountAmount, invoice.currency)}
                </Text>
              </View>
            ) : null}

            {totals.taxAmount > 0 ? (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Tax ({invoice.taxRate}%)</Text>
                <Text style={styles.totalValue}>{formatCurrency(totals.taxAmount, invoice.currency)}</Text>
              </View>
            ) : null}

            {totals.shippingFee > 0 ? (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Shipping Fee</Text>
                <Text style={styles.totalValue}>{formatCurrency(totals.shippingFee, invoice.currency)}</Text>
              </View>
            ) : null}

            <View style={styles.grandTotalRow}>
              <Text style={{ fontFamily: 'Times-Roman', color: '#B8863B' }}>Total</Text>
              <Text style={[styles.totalValue, { color: '#B8863B', fontWeight: 'bold' }]}>
                {formatCurrency(totals.total, invoice.currency)}
              </Text>
            </View>

            <View style={[styles.totalRow, { borderBottomWidth: 0, marginTop: 2 }]}>
              <Text style={{ fontWeight: 'bold' }}>Amount Due</Text>
              <Text style={[styles.totalValue, { fontWeight: 'bold' }]}>
                {formatCurrency(totals.amountDue, invoice.currency)}
              </Text>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
};

interface PDFDownloadButtonProps {
  invoice: Invoice;
  profile: BusinessProfile;
  className?: string;
}

export const PDFDownloadButton = ({ invoice, profile, className = '' }: PDFDownloadButtonProps) => {
  const customerName = invoice.customerSnapshot?.name || 'Customer';
  const sanitizedCustomer = customerName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  const filename = `${invoice.invoiceNumber}-${sanitizedCustomer}.pdf`;

  return (
    <PDFDownloadLink
      document={<InvoicePDFDocument invoice={invoice} profile={profile} />}
      fileName={filename}
      className={`inline-flex items-center justify-center font-serif text-sm border-2 border-ledger-teal text-ledger-teal bg-transparent hover:bg-ledger-teal hover:text-ledger-paper transition-all px-4 py-2 rounded focus-visible:ring-2 focus-visible:ring-ledger-teal focus-visible:ring-offset-2 ${className}`}
      children={(({ loading }: any) => loading ? 'Preparing Document...' : 'Download PDF Document') as any}
    />
  );
};
