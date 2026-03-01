import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Printer, Download, ArrowLeft } from 'lucide-react';
import { useSettings } from '../SettingsContext';
import html2pdf from 'html2pdf.js';
import converter from 'number-to-words';

const formatCurrencyWords = (amount, currencySymbol) => {
    if (amount === undefined || amount === null) return '';
    const numStr = Number(amount).toFixed(2);
    const [intPart, decPart] = numStr.split('.');

    const intNum = parseInt(intPart, 10);
    const decNum = parseInt(decPart, 10);

    const formatWords = (num) => {
        if (num === 0) return 'Zero';
        let words = converter.toWords(num);
        words = words.replace(/hundred /g, 'hundred and '); // Add 'and' after hundreds
        words = words.replace(/,/g, '');
        words = words.replace(/-/g, ' ');
        return words.split(' ').map(w => w.toLowerCase() === 'and' ? 'and' : w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    };

    let mainCurrency = 'Rupees';
    let subCurrency = 'Paisa';

    const sym = currencySymbol ? currencySymbol.trim() : '';
    if (sym === '$' || sym === 'USD') { mainCurrency = 'Dollars'; subCurrency = 'Cents'; }
    else if (sym === '€' || sym === 'EUR') { mainCurrency = 'Euros'; subCurrency = 'Cents'; }
    else if (sym === '£' || sym === 'GBP') { mainCurrency = 'Pounds'; subCurrency = 'Pence'; }

    let result = '';

    if (intNum > 0) {
        result += `${formatWords(intNum)} ${mainCurrency}`;
    } else if (intNum === 0 && decNum === 0) {
        return `Zero ${mainCurrency} only`;
    }

    if (decNum > 0) {
        if (result) result += ' and ';
        result += `${formatWords(decNum)} ${subCurrency}`;
    }

    return result + ' only';
};

const PDFReports = () => {
    const { settings } = useSettings();
    const location = useLocation();
    const navigate = useNavigate();

    // Accept state from Sales POS, or fallback to dummy data for preview
    const invoiceData = location.state?.invoiceData || {
        id: '#INV-2026-1042',
        date: '2026-02-27',
        customerName: 'Ali Raza',
        address: 'DEF Phase 5, Lahore, Pakistan',
        phone: '+92 321 7654321',
        paymentMethod: 'Cash',
        items: [
            { id: 1, name: 'Logitech G Pro Wireless', sku: 'MS-001', qty: 1, price: 15500, tax: 0, discount: 0 },
            { id: 2, name: 'USB-C Hub Anker', sku: 'AC-034', qty: 2, price: 4500, tax: 0, discount: 0 }
        ],
        subtotal: 24500,
        discount: 0,
        tax: 0,
        grandTotal: 24500
    };

    const handleSavePDF = () => {
        const element = document.getElementById('invoice-print-area');
        if (!element) return;

        const opt = {
            margin: 0,
            filename: `${invoiceData.id || 'Invoice'}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        html2pdf().from(element).set(opt).save();
    };

    const handlePrintA4 = () => {
        const element = document.getElementById('invoice-print-area');
        if (!element) return;

        const opt = {
            margin: 0,
            filename: `${invoiceData.id || 'Invoice'}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        html2pdf().set(opt).from(element).toPdf().get('pdf').then((pdf) => {
            pdf.autoPrint();
            window.open(pdf.output('bloburl'), '_blank');
        });
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '2rem', alignItems: 'center' }}>

            {/* Top Actions */}
            <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', width: '100%', maxWidth: '800px', alignItems: 'center' }}>
                <button className="btn btn-secondary" onClick={() => navigate('/sales')}>
                    <ArrowLeft size={18} /> Back to Sales
                </button>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <button className="btn btn-secondary" onClick={handlePrintA4}>
                        <Printer size={18} /> Print A4
                    </button>
                    <button className="btn btn-primary" onClick={handleSavePDF}>
                        <Download size={18} /> Save as PDF
                    </button>
                </div>
            </div>

            {/* A4 Preview Container */}
            <div
                id="invoice-print-area"
                className="print-area"
                style={{
                    width: '210mm',         // A4 width
                    minHeight: '297mm',     // A4 height
                    backgroundColor: 'white',
                    boxShadow: '0 0 10px rgba(0,0,0,0.1)',
                    padding: '20mm',        // Standard A4 margin
                    color: '#000',          // Print should use black text
                    fontFamily: "'Inter', sans-serif"
                }}
            >

                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #e5e7eb', paddingBottom: '1.5rem', marginBottom: '2rem' }}>
                    <div>
                        {settings.logo ? (
                            <img src={settings.logo} alt="Business Logo" style={{ maxWidth: '150px', maxHeight: '60px', objectFit: 'contain', marginBottom: '1rem' }} />
                        ) : (
                            <div style={{
                                width: '50px',
                                height: '50px',
                                backgroundColor: 'var(--color-primary)',
                                color: 'white',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 'bold',
                                fontSize: '1.5rem',
                                borderRadius: '8px',
                                marginBottom: '1rem'
                            }}>{settings.businessName.charAt(0)}</div>
                        )}
                        <h1 style={{ fontSize: '1.5rem', margin: '0 0 0.25rem 0', color: '#111827' }}>{settings.businessName}</h1>
                        <p style={{ margin: 0, fontSize: '0.875rem', color: '#4b5563' }}>{settings.address}</p>
                        <p style={{ margin: 0, fontSize: '0.875rem', color: '#4b5563' }}>Phone: {settings.phone} | NTN: {settings.ntn}</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                        <h2 style={{ fontSize: '2rem', margin: '0 0 0.5rem 0', color: '#111827', textTransform: 'uppercase', letterSpacing: '1px' }}>INVOICE</h2>
                        <p style={{ margin: 0, fontSize: '1rem', fontWeight: '600' }}>#{invoiceData.id}</p>
                        <p style={{ margin: 0, fontSize: '0.875rem', color: '#4b5563' }}>Date: {invoiceData.date}</p>
                        <p style={{ margin: 0, fontSize: '0.875rem', color: '#4b5563', marginTop: '0.25rem' }}>Payment: {invoiceData.paymentMethod}</p>
                    </div>
                </div>

                {/* Customer Info */}
                <div style={{ marginBottom: '2rem' }}>
                    <h3 style={{ fontSize: '1rem', borderBottom: '1px solid #e5e7eb', paddingBottom: '0.5rem', marginBottom: '0.75rem', color: '#111827' }}>BILL TO:</h3>
                    <p style={{ margin: 0, fontWeight: '600', fontSize: '1.125rem' }}>{invoiceData.customerName}</p>
                    {invoiceData.address && <p style={{ margin: 0, fontSize: '0.875rem', color: '#4b5563' }}>{invoiceData.address}</p>}
                    {invoiceData.phone && <p style={{ margin: 0, fontSize: '0.875rem', color: '#4b5563' }}>{invoiceData.phone}</p>}
                </div>

                {/* Products Table */}
                <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '2rem', fontSize: '0.875rem' }}>
                    <thead>
                        <tr style={{ backgroundColor: '#f9fafb', borderBottom: '2px solid #d1d5db' }}>
                            <th style={{ padding: '0.75rem', textAlign: 'left', width: '40%' }}>Product</th>
                            <th style={{ padding: '0.75rem', textAlign: 'center' }}>Qty</th>
                            <th style={{ padding: '0.75rem', textAlign: 'right' }}>Price (Rs)</th>
                            <th style={{ padding: '0.75rem', textAlign: 'right' }}>Tax (Rs)</th>
                            <th style={{ padding: '0.75rem', textAlign: 'right' }}>Amount (Rs)</th>
                        </tr>
                    </thead>
                    <tbody>
                        {invoiceData.items.map((item, idx) => (
                            <tr key={idx} style={{ borderBottom: '1px solid #e5e7eb' }}>
                                <td style={{ padding: '0.75rem' }}>
                                    <p style={{ margin: 0, fontWeight: '600' }}>{item.name}</p>
                                    <p style={{ margin: 0, fontSize: '0.75rem', color: '#6b7280' }}>SKU: {item.sku || 'N/A'}</p>
                                </td>
                                <td style={{ padding: '0.75rem', textAlign: 'center' }}>{item.qty}</td>
                                <td style={{ padding: '0.75rem', textAlign: 'right' }}>{Number(item.price).toLocaleString()}</td>
                                <td style={{ padding: '0.75rem', textAlign: 'right' }}>{Number(item.tax || 0).toLocaleString()}</td>
                                <td style={{ padding: '0.75rem', textAlign: 'right', fontWeight: '500' }}>{((Number(item.price) * Number(item.qty)) + Number(item.tax || 0) - Number(item.discount || 0)).toLocaleString()}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {/* Summary Area */}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3rem', alignItems: 'flex-start' }}>

                    {/* Amount in Words */}
                    <div style={{ width: '45%', paddingTop: '0.5rem' }}>
                        <p style={{ margin: 0, color: '#4b5563', fontSize: '0.875rem', marginBottom: '0.25rem' }}>Amount in Words:</p>
                        <p style={{ margin: 0, fontWeight: '600', fontSize: '0.875rem', color: '#111827' }}>
                            {formatCurrencyWords(invoiceData.grandTotal, settings.currency.split(' ')[0])}
                        </p>
                    </div>

                    <div style={{ width: '45%' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem' }}>
                            <span style={{ color: '#4b5563' }}>Subtotal</span>
                            <span>{Number(invoiceData.subtotal).toLocaleString()}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem' }}>
                            <span style={{ color: '#4b5563' }}>Discount</span>
                            <span>{Number(invoiceData.discount).toLocaleString()}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem' }}>
                            <span style={{ color: '#4b5563' }}>Tax</span>
                            <span>{Number(invoiceData.tax || 0).toLocaleString()}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 0.5rem', backgroundColor: '#f9fafb', marginTop: '0.5rem', fontWeight: '700', fontSize: '1.25rem' }}>
                            <span>Net Total</span>
                            <span>{settings.currency.split(' ')[0]} {Number(invoiceData.grandTotal).toLocaleString()}</span>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div style={{ marginTop: 'auto', paddingTop: '2rem', borderTop: '1px solid #e5e7eb', fontSize: '0.875rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                        <div style={{ width: '60%', color: '#6b7280' }}>
                            <p style={{ margin: '0 0 0.5rem 0', fontWeight: '600', color: '#111827' }}>Terms & Conditions</p>
                            <p style={{ margin: 0 }}>1. Payment is due within 15 days.</p>
                            <p style={{ margin: 0 }}>2. Goods once sold will not be returned.</p>
                            <p style={{ margin: '1rem 0 0 0', fontWeight: '700', fontSize: '1rem', color: '#111827' }}>Thank you for your business!</p>
                        </div>
                        <div style={{ width: '200px', textAlign: 'center' }}>
                            <div style={{ borderBottom: '1px solid #111827', height: '40px', marginBottom: '0.5rem' }}></div>
                            <p style={{ margin: 0, color: '#4b5563', fontWeight: '600' }}>Authorized Signature</p>
                        </div>
                    </div>
                </div>

            </div>

        </div>
    );
};

export default PDFReports;
