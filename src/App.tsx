import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/Toast';
import { Dashboard } from './pages/Dashboard';
import { InvoiceList } from './pages/InvoiceList';
import { InvoiceDetail } from './pages/InvoiceDetail';
import { InvoiceForm } from './pages/InvoiceForm';
import { Customers } from './pages/Customers';
import { Settings } from './pages/Settings';

function App() {
  return (
    <Router>
      <div className="flex min-h-screen bg-ledger-paper text-ledger-ink font-sans antialiased">
        {/* Main navigation sidebar */}
        <Sidebar />
        
        {/* Main printable and scrollable workspace */}
        <main className="flex-1 overflow-y-auto max-h-screen w-full relative">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/invoices" element={<InvoiceList />} />
            <Route path="/invoices/new" element={<InvoiceForm />} />
            <Route path="/invoices/:id" element={<InvoiceDetail />} />
            <Route path="/invoices/:id/edit" element={<InvoiceForm />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
        
        {/* Global user notifications container */}
        <ToastContainer />
      </div>
    </Router>
  );
}

export default App;
export { App };
