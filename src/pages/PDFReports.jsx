import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Printer, Download, ArrowLeft, FileText } from 'lucide-react';
import { useSettings } from '../SettingsContext';
import html2pdf from 'html2pdf.js';
import converter from 'number-to-words';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core';

const formatCurrencyWords = (amount, currencySymbol) => {
    if (amount === undefined || amount === null) return '';
    const numStr = Number(amount).toFixed(2);
    const [intPart, decPart] = numStr.split('.');

    const intNum = parseInt(intPart, 10);
    const decNum = parseInt(decPart, 10);

    const formatWords = (num) => {
        if (num === 0) return 'Zero';
        let words = converter.toWords(num);
        words = words.replace(/hundred /g, 'hundred and ');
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
    const [saving, setSaving] = useState(false);
    const [printing, setPrinting] = useState(false);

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

    const handleSavePDF = async () => {
        setSaving(true);
        const element = document.getElementById('invoice-print-area');
        if (!element) { setSaving(false); return; }

        const fileName = `${invoiceData.id || 'Invoice'}.pdf`;
        const opt = {
            margin: [0, 0, 0, 0],
            filename: fileName,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true, windowWidth: 794 },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        try {
            if (Capacitor.isNativePlatform()) {
                console.log("Generating Native PDF for:", fileName);
                // Standard html2pdf worker chain to get base64
                const pdfBase64 = await html2pdf()
                    .from(element)
                    .set(opt)
                    .output('datauristring')
                    .then(res => res.split(',')[1]);

                if (!pdfBase64) throw new Error("PDF generation returned empty data");

                const saveRes = await Filesystem.writeFile({
                    path: fileName,
                    data: pdfBase64,
                    directory: Directory.Documents,
                    recursive: true
                });

                console.log("PDF saved to:", saveRes.uri);

                await Share.share({
                    title: 'Share PDF',
                    text: `Download ${fileName}`,
                    url: saveRes.uri,
                    dialogTitle: 'Save or Share PDF'
                });
            } else {
                await html2pdf().from(element).set(opt).save();
            }
        } catch (error) {
            console.error("PDF generation failed:", error);
            alert(`Save failed: ${error.message || 'Unknown error'}`);
        }

        setSaving(false);
    };

    const handlePrintA4 = async () => {
        setPrinting(true);
        const element = document.getElementById('invoice-print-area');
        if (!element) { setPrinting(false); return; }

        const opt = {
            margin: [0, 0, 0, 0],
            filename: `${invoiceData.id || 'Invoice'}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true, windowWidth: 794 },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };
        await html2pdf().set(opt).from(element).toPdf().get('pdf').then((pdf) => {
            pdf.autoPrint();
            window.open(pdf.output('bloburl'), '_blank');
        });

        setPrinting(false);
    };

    // Helper for mobile layout texts
    const MLab = ({ children }) => <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '0.2rem', fontWeight: '800' }}>{children}</div>;
    const MVal = ({ children, color = '#fff' }) => <div style={{ fontWeight: '800', fontSize: '1.05rem', color }}>{children}</div>;

    const bName = settings?.businessName || 'New Bus Name';
    const bInitial = bName.charAt(0).toUpperCase();

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '3rem', alignItems: 'center', width: '100%', overflowX: 'hidden' }}>

            {/* ── Premium Action Bar ── */}
            <div className="no-print" style={{
                width: '100%',
                maxWidth: '800px',
                padding: '1.25rem',
                background: 'linear-gradient(145deg, rgba(255,255,255,0.03), rgba(255,255,255,0.01))',
                border: '1px solid rgba(255,255,255,0.05)',
                borderRadius: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.25rem'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button onClick={() => navigate(-1)} style={{ padding: '0.6rem', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', color: '#fff', cursor: 'pointer', display: 'flex' }}>
                        <ArrowLeft size={18} />
                    </button>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ width: '38px', height: '38px', borderRadius: '12px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <FileText size={18} color="#a3e635" />
                        </div>
                        <div>
                            <div style={{ fontSize: '1rem', fontWeight: '900', color: '#fff', letterSpacing: '0.5px' }}>{invoiceData.id}</div>
                            <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.5)', fontWeight: '500' }}>{invoiceData.date} · {invoiceData.paymentMethod}</div>
                        </div>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button
                        onClick={handlePrintA4}
                        disabled={printing}
                        style={{ flex: 1, padding: '0.8rem', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', color: '#fff', fontWeight: '700', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', cursor: printing ? 'not-allowed' : 'pointer' }}
                    >
                        <Printer size={16} />
                        {printing ? 'Opening...' : 'Print A4'}
                    </button>
                    <button
                        onClick={handleSavePDF}
                        disabled={saving}
                        style={{ flex: 1, padding: '0.8rem', borderRadius: '14px', border: 'none', background: 'linear-gradient(135deg, #a3e635, #4ade80)', color: '#000', fontWeight: '800', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', cursor: saving ? 'not-allowed' : 'pointer', boxShadow: '0 4px 14px rgba(163,230,53,0.3)' }}
                    >
                        <Download size={16} />
                        {saving ? 'Saving...' : 'Save PDF'}
                    </button>
                </div>
            </div>

            {/* ── Invoice Summary Card (Mobile Friendly) ── */}
            <div className="no-print" style={{
                width: '100%',
                maxWidth: '800px',
                background: 'linear-gradient(145deg, rgba(255,255,255,0.02), rgba(255,255,255,0.005))',
                border: '1px solid rgba(255,255,255,0.04)',
                borderRadius: '20px',
                padding: '1.5rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.25rem'
            }}>
                <div>
                    <MLab>Customer</MLab>
                    <MVal>{invoiceData.customerName}</MVal>
                </div>
                <div>
                    <MLab>Items</MLab>
                    <MVal>{invoiceData.items.length} products</MVal>
                </div>
                <div>
                    <MLab>Subtotal</MLab>
                    <MVal>Rs {Number(invoiceData.subtotal).toLocaleString()}</MVal>
                </div>
                <div>
                    <MLab>Grand Total</MLab>
                    <MVal color="#a3e635">Rs {Number(invoiceData.grandTotal).toLocaleString()}</MVal>
                </div>
            </div>

            {/* ── Clean White Paper A4 Preview ── */}
            <div style={{ width: '100%', overflowX: 'auto', padding: '10px 0', WebkitOverflowScrolling: 'touch' }}>
                <div
                    id="invoice-print-area"
                    className="print-area"
                    style={{
                        width: '210mm',
                        minHeight: '297mm',
                        backgroundColor: '#ffffff',
                        color: '#0f172a',
                        fontFamily: "'Inter', 'Segoe UI', -apple-system, sans-serif",
                        position: 'relative',
                        overflow: 'hidden',
                        margin: '0 auto',
                        borderRadius: '8px',
                        boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
                    }}
                >
                    {/* Clean layout, removing top gradient bar for a purer paper look */}
                    <div style={{ padding: '20mm 20mm 20mm 20mm' }}>

                        {/* Header: Business + Invoice Title */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10mm', paddingBottom: '8mm', borderBottom: '1px solid #e2e8f0' }}>
                            {/* Business Info */}
                            <div>
                                {settings.logo ? (
                                    <img src={settings.logo} alt="Business Logo" style={{ maxWidth: '140px', maxHeight: '56px', objectFit: 'contain', marginBottom: '8px' }} />
                                ) : (
                                    <div style={{
                                        width: '48px', height: '48px', background: 'linear-gradient(135deg, #22c55e, #16a34a)',
                                        color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        fontWeight: '900', fontSize: '1.4rem', borderRadius: '12px', marginBottom: '10px',
                                        boxShadow: '0 8px 16px rgba(34,197,94,0.3)'
                                    }}>{bInitial}</div>
                                )}
                                <h1 style={{ fontSize: '1.5rem', margin: '0 0 4px 0', fontWeight: '800', color: '#0f172a', letterSpacing: '-0.5px' }}>{bName}</h1>
                                <p style={{ margin: '0 0 2px 0', fontSize: '0.85rem', color: '#64748b' }}>{settings.address || 'Mian House Ghang Road Street No.05 Lahore'}</p>
                                <p style={{ margin: '0 0 2px 0', fontSize: '0.85rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                    <span style={{ color: '#dc2626' }}>📞</span> {settings.phone || '03259878935'} <span style={{ color: '#cbd5e1' }}>|</span> NTN: {settings.ntn || '4321987-6'}
                                </p>
                            </div>

                            {/* Invoice Badge */}
                            <div style={{ textAlign: 'right' }}>
                                <div style={{
                                    display: 'inline-block',
                                    background: '#0f172a',
                                    color: '#a3e635',
                                    padding: '10px 24px',
                                    borderRadius: '12px',
                                    fontSize: '1.5rem',
                                    fontWeight: '900',
                                    letterSpacing: '4px',
                                    marginBottom: '12px',
                                    boxShadow: '0 8px 24px rgba(15,23,42,0.1)'
                                }}>INVOICE</div>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                                    <div style={{ fontSize: '1rem', fontWeight: '800', color: '#0f172a' }}>{invoiceData.id}</div>
                                    <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Date: <strong style={{ color: '#0f172a' }}>{invoiceData.date}</strong></div>
                                    <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Method: <strong style={{ color: '#0f172a' }}>{invoiceData.paymentMethod}</strong></div>
                                </div>
                            </div>
                        </div>

                        {/* Bill To Section */}
                        <div style={{ marginBottom: '10mm', background: '#f8fafc', borderRadius: '12px', padding: '16px 20px', borderLeft: '6px solid #a3e635' }}>
                            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1.5px', color: '#94a3b8', marginBottom: '8px', fontWeight: '800' }}>Bill To</div>
                            <div style={{ fontWeight: '800', fontSize: '1.25rem', color: '#0f172a' }}>{invoiceData.customerName}</div>
                            {invoiceData.address && <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '4px' }}>{invoiceData.address}</div>}
                            {invoiceData.phone && <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                <span style={{ color: '#dc2626' }}>📞</span> {invoiceData.phone}
                            </div>}
                        </div>

                        {/* Products Table */}
                        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '10mm', fontSize: '0.9rem' }}>
                            <thead>
                                <tr style={{ background: '#0f172a', color: '#a3e635' }}>
                                    <th style={{ padding: '12px 16px', textAlign: 'left', borderRadius: '12px 0 0 12px', fontWeight: '800', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Product</th>
                                    <th style={{ padding: '12px 16px', textAlign: 'center', fontWeight: '800', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Qty</th>
                                    <th style={{ padding: '12px 16px', textAlign: 'center', fontWeight: '800', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Price</th>
                                    <th style={{ padding: '12px 16px', textAlign: 'center', fontWeight: '800', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Tax</th>
                                    <th style={{ padding: '12px 16px', textAlign: 'right', borderRadius: '0 12px 12px 0', fontWeight: '800', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                {invoiceData.items.map((item, idx) => (
                                    <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                                        <td style={{ padding: '14px 16px' }}>
                                            <div style={{ fontWeight: '700', color: '#0f172a', fontSize: '0.95rem' }}>{item.name}</div>
                                            <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '2px' }}>SKU: {item.sku || 'N/A'}</div>
                                        </td>
                                        <td style={{ padding: '14px 16px', textAlign: 'center', color: '#475569', fontWeight: '500' }}>{item.qty}</td>
                                        <td style={{ padding: '14px 16px', textAlign: 'center', color: '#475569', fontWeight: '500' }}>{Number(item.price).toLocaleString()}</td>
                                        <td style={{ padding: '14px 16px', textAlign: 'center', color: '#475569', fontWeight: '500' }}>{Number(item.tax || 0).toLocaleString()}</td>
                                        <td style={{ padding: '14px 16px', textAlign: 'right', fontWeight: '800', color: '#0f172a', fontSize: '1rem' }}>{((Number(item.price) * Number(item.qty)) + Number(item.tax || 0) - Number(item.discount || 0)).toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {/* Summary: Words + Totals */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10mm', alignItems: 'flex-start', gap: '20mm' }}>
                            {/* Amount in Words */}
                            <div style={{ flex: 1, background: '#f8fafc', borderRadius: '12px', padding: '16px 20px' }}>
                                <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1.5px', color: '#94a3b8', marginBottom: '6px', fontWeight: '800' }}>Amount in Words</div>
                                <div style={{ fontWeight: '700', fontSize: '0.95rem', color: '#0f172a', lineHeight: '1.5' }}>
                                    {formatCurrencyWords(invoiceData.grandTotal, (settings.currency || 'Rs').split(' ')[0])}
                                </div>
                            </div>

                            {/* Totals Box */}
                            <div style={{ width: '220px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 4px', borderBottom: '1px solid #f1f5f9', fontSize: '0.9rem' }}>
                                    <span style={{ color: '#64748b' }}>Subtotal</span>
                                    <span style={{ fontWeight: '800', color: '#0f172a' }}>{Number(invoiceData.subtotal).toLocaleString()}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 4px', borderBottom: '1px solid #f1f5f9', fontSize: '0.9rem' }}>
                                    <span style={{ color: '#64748b' }}>Discount</span>
                                    <span style={{ fontWeight: '800', color: '#dc2626' }}>- {Number(invoiceData.discount).toLocaleString()}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 4px', borderBottom: '1px solid #e2e8f0', fontSize: '0.9rem' }}>
                                    <span style={{ color: '#64748b' }}>Tax</span>
                                    <span style={{ fontWeight: '800', color: '#0f172a' }}>{Number(invoiceData.tax || 0).toLocaleString()}</span>
                                </div>
                                <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '12px 16px', marginTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ color: '#64748b', fontSize: '0.85rem', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '1px' }}>Total</span>
                                    <span style={{ color: '#0f172a', fontWeight: '900', fontSize: '1.25rem' }}>{(settings.currency || 'Rs').split(' ')[0]} {Number(invoiceData.grandTotal).toLocaleString()}</span>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div style={{ paddingTop: '8mm', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', position: 'absolute', bottom: '20mm', left: '20mm', right: '20mm' }}>
                            <div style={{ width: '60%' }}>
                                <div style={{ width: '40px', height: '4px', background: '#a3e635', marginBottom: '12px', borderRadius: '2px' }}></div>
                                <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1.5px', color: '#94a3b8', marginBottom: '8px', fontWeight: '800' }}>Terms & Conditions</div>
                                <p style={{ margin: '0 0 4px 0', fontSize: '0.8rem', color: '#64748b', fontWeight: '500' }}>1. Payment is due within 15 days of invoice date.</p>
                                <p style={{ margin: '0 0 12px 0', fontSize: '0.8rem', color: '#64748b', fontWeight: '500' }}>2. Goods once sold will not be returned without prior authorization.</p>
                                <p style={{ margin: 0, fontWeight: '800', fontSize: '0.9rem', color: '#0f172a', whiteSpace: 'pre-line' }}>{settings.pdfFooterMessage || 'Thank you for your business!'}</p>
                            </div>
                            <div style={{ width: '160px', textAlign: 'center' }}>
                                <div style={{ borderBottom: '2px solid #e2e8f0', height: '48px', marginBottom: '8px' }}></div>
                                <div style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px' }}>Authorized Sign</div>
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
};

export default PDFReports;
