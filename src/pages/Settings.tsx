import { useState, useEffect } from 'react';
import type { FormEvent, ChangeEvent } from 'react';

import { useAppStore } from '../store/useAppStore';
import { Save, Download, Upload, Trash2, ShieldAlert } from 'lucide-react';
import { toast } from '../store/useToastStore';

export const Settings = () => {
  const { 
    businessProfile, 
    updateBusinessProfile, 
    clearAllData,
    customers,
    invoices
  } = useAppStore();

  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [taxId, setTaxId] = useState('');
  const [defaultCurrency, setDefaultCurrency] = useState('USD');
  const [defaultTaxRate, setDefaultTaxRate] = useState('8.5');
  const [invoiceNumberPrefix, setInvoiceNumberPrefix] = useState('INV-');
  const [nextInvoiceNumber, setNextInvoiceNumber] = useState('1001');
  const [bankDetails, setBankDetails] = useState('');
  const [invoiceNotesDefault, setInvoiceNotesDefault] = useState('');

  // Sync form state when store loads/changes
  useEffect(() => {
    setName(businessProfile.name || '');
    setEmail(businessProfile.email || '');
    setPhone(businessProfile.phone || '');
    setAddress(businessProfile.address || '');
    setLogoUrl(businessProfile.logoUrl || '');
    setTaxId(businessProfile.taxId || '');
    setDefaultCurrency(businessProfile.defaultCurrency || 'USD');
    setDefaultTaxRate(String(businessProfile.defaultTaxRate || 8.5));
    setInvoiceNumberPrefix(businessProfile.invoiceNumberPrefix || 'INV-');
    setNextInvoiceNumber(String(businessProfile.nextInvoiceNumber || 1001));
    setBankDetails(businessProfile.bankDetails || '');
    setInvoiceNotesDefault(businessProfile.invoiceNotesDefault || '');
  }, [businessProfile]);

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Business name is required');
      return;
    }

    const parsedTaxRate = parseFloat(defaultTaxRate);
    const parsedNextNum = parseInt(nextInvoiceNumber, 10);

    if (isNaN(parsedTaxRate) || parsedTaxRate < 0) {
      toast.error('Default tax rate must be a positive number');
      return;
    }

    if (isNaN(parsedNextNum) || parsedNextNum <= 0) {
      toast.error('Next invoice number must be a valid positive integer');
      return;
    }

    updateBusinessProfile({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim() || undefined,
      address: address.trim(),
      logoUrl: logoUrl.trim() || undefined,
      taxId: taxId.trim() || undefined,
      defaultCurrency,
      defaultTaxRate: parsedTaxRate,
      invoiceNumberPrefix: invoiceNumberPrefix.trim(),
      nextInvoiceNumber: parsedNextNum,
      bankDetails: bankDetails.trim() || undefined,
      invoiceNotesDefault: invoiceNotesDefault.trim() || undefined
    });

    toast.success('Business profile updated');
  };

  // 1. JSON Export
  const handleExportBackup = () => {
    try {
      const backupData = {
        version: '1.0.0',
        exportedAt: new Date().toISOString(),
        businessProfile,
        customers,
        invoices
      };

      const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
        JSON.stringify(backupData, null, 2)
      )}`;
      
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', jsonString);
      downloadAnchor.setAttribute('download', `ledger_backup_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      toast.success('Backup export completed successfully');
    } catch {
      toast.error('Failed to export ledger data');
    }
  };

  // 2. JSON Import
  const handleImportBackup = (e: ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    const files = e.target.files;
    
    if (!files || files.length === 0) return;

    fileReader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        
        // Basic schema verification
        if (!parsed.businessProfile || !Array.isArray(parsed.customers) || !Array.isArray(parsed.invoices)) {
          throw new Error('Missing core keys. File is not a valid Ledger Book backup.');
        }

        const confirmRestore = window.confirm(
          'Are you sure you want to restore this backup? This will completely overwrite all current profiles, client lists, and invoice histories with the backup file data.'
        );

        if (!confirmRestore) return;

        // Save directly to the Zustand store
        useAppStore.setState({
          businessProfile: parsed.businessProfile,
          customers: parsed.customers,
          invoices: parsed.invoices
        });

        toast.success('Ledger database restored successfully');
      } catch (err) {
        toast.error(`Import failed: ${err instanceof Error ? err.message : 'Invalid JSON file format'}`);
      }
    };

    fileReader.readAsText(files[0]);
    // reset input
    e.target.value = '';
  };

  // 3. Clear Database
  const handleClearDatabase = () => {
    const doubleCheck = window.confirm(
      'DANGER: You are about to wipe the entire ledger system clean! All profile, customer, and invoice records will be permanently deleted. Are you absolutely certain?'
    );

    if (doubleCheck) {
      clearAllData();
      toast.success('Ledger database cleared completely');
    }
  };

  return (
    <div className="p-8 max-w-4xl w-full mx-auto space-y-8 animate-fade-in no-print">
      {/* Header */}
      <div className="border-b border-ledger-line pb-6">
        <h2 className="font-serif text-3xl font-bold text-ledger-ink">Profile & Settings</h2>
        <p className="text-xs text-ledger-ink/60 mt-1 font-sans">
          Configure business metadata, set default invoice properties, and manage backups.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* PROFILE FORM - 8 Columns */}
        <form onSubmit={handleSaveProfile} className="lg:col-span-8 bg-ledger-paper border border-ledger-line p-6 rounded space-y-6 text-xs">
          <h3 className="font-serif text-base font-bold text-ledger-ink border-b border-ledger-line pb-2">
            Business Profile Credentials
          </h3>

          {/* Row 1: Name & Email */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                Business Name *
              </label>
              <input
                type="text"
                required
                className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                Public Email
              </label>
              <input
                type="email"
                className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded font-sans"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          {/* Row 2: Phone & Tax ID */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                Phone Number
              </label>
              <input
                type="text"
                className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded font-mono"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                Tax Registration ID (VAT/GST/EIN)
              </label>
              <input
                type="text"
                placeholder="e.g. US-123456789"
                className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded font-mono"
                value={taxId}
                onChange={(e) => setTaxId(e.target.value)}
              />
            </div>
          </div>

          {/* Row 3: Address */}
          <div>
            <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
              Postal/Office Address *
            </label>
            <textarea
              required
              rows={3}
              placeholder="e.g. 100 Paper Road, Ledger District, Boston, MA"
              className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>

          {/* Row 4: Logo Link */}
          <div>
            <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
              Business Logo URL (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. https://domain.com/logo.png"
              className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
            />
          </div>

          <h3 className="font-serif text-base font-bold text-ledger-ink border-b border-ledger-line pb-2 pt-4">
            Invoice Configurations & Defaults
          </h3>

          {/* Row 5: Currency, Tax Rate */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                Default Currency
              </label>
              <select
                value={defaultCurrency}
                onChange={(e) => setDefaultCurrency(e.target.value)}
                className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded font-mono"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="CAD">CAD ($)</option>
                <option value="AUD">AUD ($)</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                Default Tax Rate %
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded font-mono"
                value={defaultTaxRate}
                onChange={(e) => setDefaultTaxRate(e.target.value)}
              />
            </div>
          </div>

          {/* Row 6: Prefix & Next Invoice Number */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                Invoice Number Prefix
              </label>
              <input
                type="text"
                placeholder="INV-"
                className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded font-mono font-bold text-ledger-teal"
                value={invoiceNumberPrefix}
                onChange={(e) => setInvoiceNumberPrefix(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
                Next Invoice Number Sequence
              </label>
              <input
                type="number"
                min="1"
                className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded font-mono font-bold"
                value={nextInvoiceNumber}
                onChange={(e) => setNextInvoiceNumber(e.target.value)}
              />
            </div>
          </div>

          {/* Row 7: Bank Details */}
          <div>
            <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
              Remittance Bank Details (Optional, appends to invoices)
            </label>
            <textarea
              rows={3}
              placeholder="e.g. Bank: Fidelity Trust, Routing: 1234, Account: 5678"
              className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded font-mono"
              value={bankDetails}
              onChange={(e) => setBankDetails(e.target.value)}
            />
          </div>

          {/* Row 8: Default Notes */}
          <div>
            <label className="block text-[10px] uppercase font-bold text-ledger-ink/60 mb-1">
              Default Invoice Notes/Footer
            </label>
            <textarea
              rows={2}
              placeholder="Terms and footer text included on new invoices..."
              className="w-full p-2 border border-ledger-line bg-ledger-paper text-ledger-ink rounded"
              value={invoiceNotesDefault}
              onChange={(e) => setInvoiceNotesDefault(e.target.value)}
            />
          </div>

          <div className="pt-4 border-t border-ledger-line flex justify-end">
            <button
              type="submit"
              className="py-2.5 px-4 bg-ledger-teal text-ledger-paper font-serif font-bold text-xs rounded flex items-center space-x-1.5 hover:bg-ledger-teal/90 transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>Save Profile Record</span>
            </button>
          </div>
        </form>

        {/* DATABASE UTILITIES PANEL - 4 Columns */}
        <div className="lg:col-span-4 bg-ledger-paper border border-ledger-line p-5 rounded space-y-6">
          {/* Backup Block */}
          <div className="space-y-4">
            <h3 className="font-serif text-sm font-bold text-ledger-ink border-b border-ledger-line pb-2 flex items-center">
              <Download className="w-4.5 h-4.5 text-ledger-brass mr-1.5" />
              Backup & Archive
            </h3>
            
            <p className="text-[10px] text-ledger-ink/60 leading-relaxed font-sans">
              Save your complete business history locally. Backup includes all clients, invoice transcripts, and preferences.
            </p>

            <button
              type="button"
              onClick={handleExportBackup}
              className="w-full py-2 border border-ledger-brass text-ledger-brass hover:bg-ledger-brass hover:text-ledger-paper transition-all rounded font-serif font-semibold text-xs flex items-center justify-center space-x-1.5"
            >
              <span>Export Ledger Backup (.json)</span>
            </button>
          </div>

          {/* Restore Block */}
          <div className="space-y-4 border-t border-ledger-line/50 pt-4">
            <h3 className="font-serif text-sm font-bold text-ledger-ink border-b border-ledger-line pb-2 flex items-center">
              <Upload className="w-4.5 h-4.5 text-ledger-teal mr-1.5" />
              Restore Database
            </h3>
            
            <p className="text-[10px] text-ledger-ink/60 leading-relaxed font-sans">
              Select a previously exported JSON backup file to restore records. This will replace the active database.
            </p>

            <div className="relative">
              <input
                type="file"
                accept=".json"
                onChange={handleImportBackup}
                className="hidden"
                id="import-backup-file"
              />
              <label
                htmlFor="import-backup-file"
                className="w-full py-2 border border-ledger-teal text-ledger-teal hover:bg-ledger-teal hover:text-ledger-paper transition-all rounded font-serif font-semibold text-xs flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                <span>Upload JSON Backup File</span>
              </label>
            </div>
          </div>

          {/* Purge block */}
          <div className="space-y-4 border-t border-ledger-line/50 pt-4">
            <h3 className="font-serif text-sm font-bold text-ledger-red border-b border-ledger-line pb-2 flex items-center">
              <ShieldAlert className="w-4.5 h-4.5 text-ledger-red mr-1.5" />
              Danger Zone
            </h3>

            <p className="text-[10px] text-ledger-ink/60 leading-relaxed font-sans">
              Wipe out all local state. This includes all invoices, profile logs, and customer contacts.
            </p>

            <button
              type="button"
              onClick={handleClearDatabase}
              className="w-full py-2 border border-ledger-red/35 text-ledger-red hover:bg-ledger-red/10 transition-all rounded font-serif font-semibold text-xs flex items-center justify-center space-x-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Purge Local Database</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
