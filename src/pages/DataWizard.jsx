import React, { useState } from 'react';
import { Upload, Download, FileText, CheckCircle, AlertCircle, RefreshCw, Database, FileUp, ChevronRight, Server, Box, Users, Truck } from 'lucide-react';
import { dataWizardService } from '../services/dataWizardService';
import { useAuth } from '../AuthContext';

const FL = ({ children }) => (
    <label style={{ display: 'block', fontSize: '0.62rem', fontWeight: '800', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '0.5rem' }}>
        {children}
    </label>
);

const selStyle = { width: '100%', padding: '0.875rem 1rem', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', color: '#fff', fontSize: '0.9rem', fontWeight: '600', outline: 'none', fontFamily: 'inherit', appearance: 'auto', outlineFocus: 'none', cursor: 'pointer' };

const ICONS = {
    products: <Box size={16} color="#60a5fa" />,
    customers: <Users size={16} color="#4ade80" />,
    suppliers: <Truck size={16} color="#fbbf24" />,
};

const DataWizard = () => {
    const { businessId } = useAuth();
    const [entityType, setEntityType] = useState('products');
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState([]);
    const [importing, setImporting] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [message, setMessage] = useState(null);

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            setFile(selectedFile);
            setMessage(null);
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const text = event.target.result;
                    const parsed = dataWizardService.parseCSV(text);
                    setPreview(parsed.slice(0, 5));
                } catch (err) {
                    setMessage({ type: 'error', text: 'Invalid CSV format.' });
                }
            };
            reader.readAsText(selectedFile);
        }
    };

    const handleImport = async () => {
        if (!file || !businessId) return;
        setImporting(true);
        setMessage(null);
        try {
            const reader = new FileReader();
            reader.onload = async (event) => {
                try {
                    const text = event.target.result;
                    const allData = dataWizardService.parseCSV(text);

                    let result;
                    if (entityType === 'products') {
                        result = await dataWizardService.importProducts(businessId, allData);
                    } else if (entityType === 'customers') {
                        result = await dataWizardService.importCustomers(businessId, allData);
                    } else if (entityType === 'suppliers') {
                        result = await dataWizardService.importSuppliers(businessId, allData);
                    }

                    setMessage({ type: 'success', text: `Successfully imported ${result.length} records!` });
                    setFile(null);
                    setPreview([]);
                } catch (err) {
                    setMessage({ type: 'error', text: `Import failed: ${err.message}` });
                } finally {
                    setImporting(false);
                }
            };
            reader.readAsText(file);
        } catch (error) {
            console.error("Import failed", error);
            setMessage({ type: 'error', text: `Import failed: ${error.message}` });
            setImporting(false);
        }
    };

    const handleExport = async () => {
        setExporting(true);
        try {
            const data = await dataWizardService.getTableData(entityType, businessId);
            dataWizardService.exportToCSV(data, `${entityType}_export`);
        } catch (error) {
            console.error("Export failed", error);
            alert("Export failed: " + error.message);
        } finally {
            setExporting(false);
        }
    };

    const downloadTemplate = () => {
        let templateData = [];
        if (entityType === 'products') {
            templateData = [{ name: 'Example Product', sku: 'SKU123', category: 'Electronics', buying_price: 100, selling_price: 150, stock_quantity: 10, unit: 'pcs' }];
        } else if (entityType === 'customers') {
            templateData = [{ name: 'John Doe', phone: '03001234567', email: 'john@example.com', address: '123 Street, City' }];
        } else if (entityType === 'suppliers') {
            templateData = [{ name: 'Example Supplier', contact_person: 'Jane Smith', phone: '0213456789', email: 'jane@supplier.com', address: '456 Industrial Area', category: 'General' }];
        }
        dataWizardService.exportToCSV(templateData, `${entityType}_template`);
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '3rem' }}>

            {/* ── Premium Header ── */}
            <div style={{ background: 'linear-gradient(135deg, rgba(59,130,246,0.07), rgba(147,197,253,0.03))', border: '1px solid rgba(59,130,246,0.12)', borderRadius: '20px', padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'linear-gradient(135deg, #3b82f6, #2563eb)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px rgba(59,130,246,0.3)' }}>
                        <Database size={20} color="#fff" strokeWidth={2.5} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '1.15rem', fontWeight: '900', margin: 0, color: '#fff', letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            Data Wizard
                        </h1>
                        <p style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', margin: 0, fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Import & Export Center</p>
                    </div>
                </div>
            </div>

            {/* ── Status Messages ── */}
            {message && (
                <div style={{ padding: '0.8rem 1rem', borderRadius: '14px', display: 'flex', alignItems: 'center', gap: '0.6rem', backgroundColor: message.type === 'success' ? 'rgba(74,222,128,0.08)' : 'rgba(248,113,113,0.08)', border: `1px solid ${message.type === 'success' ? 'rgba(74,222,128,0.2)' : 'rgba(248,113,113,0.2)'}` }}>
                    {message.type === 'success' ? <CheckCircle size={18} color="#4ade80" /> : <AlertCircle size={18} color="#f87171" />}
                    <span style={{ fontWeight: '700', fontSize: '0.82rem', color: message.type === 'success' ? '#4ade80' : '#f87171' }}>{message.text}</span>
                </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem' }}>
                {/* ── Configuration Card ── */}
                <div style={{ background: 'linear-gradient(145deg, rgba(255,255,255,0.03), rgba(255,255,255,0.01))', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '20px', padding: '1.5rem', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
                        <RefreshCw size={18} color="#a3e635" />
                        <h3 style={{ fontSize: '1.05rem', margin: 0, fontWeight: '800', color: '#fff' }}>1. Configure</h3>
                    </div>

                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                        <div>
                            <FL>Target Data Type</FL>
                            <div style={{ position: 'relative' }}>
                                <select value={entityType} onChange={(e) => { setEntityType(e.target.value); setPreview([]); setFile(null); }} style={selStyle}>
                                    <option value="products">Products (Inventory)</option>
                                    <option value="customers">Customers</option>
                                    <option value="suppliers">Suppliers</option>
                                </select>
                            </div>
                        </div>

                        <div style={{ padding: '1.25rem', background: 'rgba(0,0,0,0.3)', borderRadius: '14px', border: '1px dashed rgba(255,255,255,0.1)', marginTop: 'auto' }}>
                            <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)', margin: '0 0 0.8rem 0', fontWeight: '600' }}>First time? Download the CSV template to see the required format.</p>
                            <button onClick={downloadTemplate} style={{ width: '100%', padding: '0.75rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: '#fff', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', transition: 'all 0.2s' }}>
                                <Download size={14} /> Download Template
                            </button>
                        </div>
                    </div>
                </div>

                {/* ── Upload & Import Card ── */}
                <div style={{ background: 'linear-gradient(145deg, rgba(255,255,255,0.03), rgba(255,255,255,0.01))', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '20px', padding: '1.5rem', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
                        <FileUp size={18} color="#60a5fa" />
                        <h3 style={{ fontSize: '1.05rem', margin: 0, fontWeight: '800', color: '#fff' }}>2. Upload & Import</h3>
                    </div>

                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                        <div style={{ border: `2px dashed ${file ? 'rgba(74,222,128,0.4)' : 'rgba(255,255,255,0.15)'}`, borderRadius: '16px', padding: '2.5rem 1.5rem', textAlign: 'center', position: 'relative', transition: 'all 0.3s ease', background: file ? 'rgba(74,222,128,0.04)' : 'transparent', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
                            <input type="file" accept=".csv" onChange={handleFileChange} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', zIndex: 10 }} />

                            {file ? (
                                <>
                                    <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'rgba(74,222,128,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}><CheckCircle size={24} color="#4ade80" /></div>
                                    <p style={{ margin: 0, fontWeight: '700', fontSize: '0.9rem', color: '#4ade80' }}>Ready to import</p>
                                    <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)', wordBreak: 'break-all' }}>{file.name}</p>
                                </>
                            ) : (
                                <>
                                    <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}><FileText size={24} color="rgba(255,255,255,0.3)" /></div>
                                    <p style={{ margin: 0, fontWeight: '700', fontSize: '0.9rem', color: '#fff' }}>Tap to browse file</p>
                                    <p style={{ margin: '0.2rem 0 0', fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)' }}>Only .csv files supported</p>
                                </>
                            )}
                        </div>

                        <button disabled={!file || importing} onClick={handleImport} style={{ width: '100%', padding: '0.875rem', borderRadius: '14px', border: 'none', background: file ? 'linear-gradient(135deg, #3b82f6, #2563eb)' : 'rgba(255,255,255,0.05)', color: file ? '#fff' : 'rgba(255,255,255,0.3)', fontWeight: '800', fontSize: '0.9rem', cursor: (!file || importing) ? 'not-allowed' : 'pointer', transition: 'all 0.3s ease', boxShadow: file ? '0 6px 20px rgba(59,130,246,0.3)' : 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}>
                            {importing ? 'Processing...' : 'Run Import'} {file && !importing && <ChevronRight size={16} />}
                        </button>
                    </div>
                </div>
            </div>

            {/* ── Preview Section ── */}
            {preview.length > 0 && (
                <div style={{ background: 'linear-gradient(145deg, rgba(255,255,255,0.02), rgba(255,255,255,0.005))', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '20px', overflow: 'hidden' }}>
                    <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid rgba(255,255,255,0.04)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#a3e635' }}></div>
                        <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: '800', color: '#fff' }}>Data Preview (Top 5 Rows)</h3>
                    </div>
                    <div style={{ overflowX: 'auto', padding: '0.5rem' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '600px' }}>
                            <thead>
                                <tr>
                                    {Object.keys(preview[0]).map(h => (
                                        <th key={h} style={{ padding: '0.75rem 1rem', fontSize: '0.65rem', fontWeight: '800', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.6px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px' }}>{h.replace('_', ' ')}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {preview.map((row, i) => (
                                    <tr key={i}>
                                        {Object.values(row).map((v, j) => (
                                            <td key={j} style={{ padding: '0.75rem 1rem', fontSize: '0.8rem', color: 'rgba(255,255,255,0.7)', borderBottom: '1px solid rgba(255,255,255,0.02)' }}>{v}</td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* ── Export Section ── */}
            <div style={{ background: 'linear-gradient(135deg, rgba(251,191,36,0.05), rgba(245,158,11,0.02))', border: '1px solid rgba(251,191,36,0.1)', borderRadius: '20px', padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                    <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '800', color: '#fff', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Server size={18} color="#fbbf24" /> Local Backup
                    </h3>
                    <p style={{ margin: '0.3rem 0 0 0', fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)', fontWeight: '500' }}>Download your entire {entityType} database as a CSV archive.</p>
                </div>
                <button onClick={handleExport} disabled={exporting} style={{ padding: '0.65rem 1.25rem', borderRadius: '12px', background: 'rgba(251,191,36,0.15)', color: '#fbbf24', fontWeight: '800', fontSize: '0.8rem', cursor: exporting ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', border: '1px solid rgba(251,191,36,0.25)', transition: 'all 0.2s', opacity: exporting ? 0.7 : 1 }}>
                    <Download size={15} strokeWidth={2.5} /> {exporting ? 'Exporting...' : `Export ${entityType}`}
                </button>
            </div>
        </div>
    );
};

export default DataWizard;
