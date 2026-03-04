import React, { useState, useEffect } from 'react';
import {
    Building, Paintbrush, Save, Upload, User, CreditCard, Bell,
    Check, Settings2, Zap, Globe, Palette, FileText, Shield, ChevronRight
} from 'lucide-react';
import { useSettings } from '../SettingsContext';
import { notificationService } from '../services/notificationService';

/* ── Premium section card ── */
const Section = ({ icon, title, accent = '#bdf44a', children }) => (
    <div style={{
        background: 'rgba(255,255,255,0.02)',
        border: `1px solid rgba(255,255,255,0.06)`,
        borderRadius: '20px',
        overflow: 'hidden'
    }}>
        {/* Section header bar */}
        <div style={{
            padding: '0.875rem 1.25rem',
            borderBottom: '1px solid rgba(255,255,255,0.05)',
            display: 'flex', alignItems: 'center', gap: '0.75rem',
            background: `linear-gradient(90deg, ${accent}08, transparent)`
        }}>
            <div style={{ width: '30px', height: '30px', borderRadius: '9px', background: `linear-gradient(135deg, ${accent}30, ${accent}10)`, border: `1px solid ${accent}25`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: accent, flexShrink: 0 }}>
                {icon}
            </div>
            <h2 style={{ margin: 0, fontSize: '0.9rem', fontWeight: '800', color: '#fff', letterSpacing: '-0.01em' }}>{title}</h2>
        </div>
        <div style={{ padding: '1.25rem' }}>{children}</div>
    </div>
);

/* ── Premium label + field ── */
const Field = ({ label, hint, children }) => (
    <div>
        <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: '800', color: 'rgba(255,255,255,0.45)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '0.45rem' }}>{label}</label>
        {children}
        {hint && <p style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.25)', margin: '0.3rem 0 0', fontWeight: '600' }}>{hint}</p>}
    </div>
);

/* ── Premium toggle switch ── */
const Toggle = ({ checked, onChange, label }) => (
    <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', padding: '0.65rem 0', borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer' }}>
        <span style={{ fontSize: '0.82rem', fontWeight: '600', color: 'rgba(255,255,255,0.7)' }}>{label}</span>
        <div onClick={onChange} style={{
            width: '44px', height: '24px', borderRadius: '12px', flexShrink: 0,
            background: checked ? 'linear-gradient(135deg, #bdf44a, #4ade80)' : 'rgba(255,255,255,0.08)',
            border: checked ? '1px solid rgba(163,230,53,0.3)' : '1px solid rgba(255,255,255,0.08)',
            position: 'relative', transition: 'all 0.2s ease',
            boxShadow: checked ? '0 0 10px rgba(163,230,53,0.3)' : 'none'
        }}>
            <div style={{
                position: 'absolute', top: '2px',
                left: checked ? '22px' : '2px',
                width: '18px', height: '18px', borderRadius: '50%',
                background: checked ? '#000' : 'rgba(255,255,255,0.4)',
                transition: 'left 0.2s ease',
                boxShadow: '0 1px 4px rgba(0,0,0,0.3)'
            }} />
        </div>
    </label>
);

const inputStyle = {
    width: '100%', padding: '0.65rem 0.875rem',
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: '12px', color: '#fff', fontSize: '0.85rem',
    outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box',
    appearance: 'auto'
};

const tabs = [
    { id: 'profile', icon: <User size={15} />, label: 'Profile' },
    { id: 'business', icon: <Building size={15} />, label: 'Business' },
    { id: 'billing', icon: <CreditCard size={15} />, label: 'Billing' },
];

const Settings = () => {
    const { settings, updateSettings, loadingSettings } = useSettings();
    const [formData, setFormData] = useState(settings);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [activeTab, setActiveTab] = useState('profile');
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

    useEffect(() => {
        setFormData(settings);
    }, [settings]);

    useEffect(() => {
        const onResize = () => setIsMobile(window.innerWidth < 768);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    };

    const handleToggle = (name) => {
        setFormData(prev => ({ ...prev, [name]: !prev[name] }));
    };

    const handleLogoUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) { alert('Image must be < 2MB'); return; }
        const reader = new FileReader();
        reader.onloadend = () => setFormData(prev => ({ ...prev, logo: reader.result }));
        reader.readAsDataURL(file);
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            await updateSettings(formData);
            setSaved(true);
            setTimeout(() => setSaved(false), 2500);
        } catch (error) {
            console.error(error);
            alert('Failed to save settings.');
        } finally {
            setSaving(false);
        }
    };

    const handleRequestNotifications = async () => {
        const granted = await notificationService.requestPermission();
        if (granted) {
            notificationService.showLocalNotification('ProfitOS', 'Proactive alerts are now active.');
        } else {
            alert('Notification permission denied.');
        }
    };

    if (loadingSettings) return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: '1rem' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '13px', background: 'linear-gradient(135deg, #bdf44a, #4ade80)', display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'pulse 1.5s infinite', boxShadow: '0 0 24px rgba(163,230,53,0.4)' }}>
                <Settings2 size={20} color="#000" />
            </div>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.8rem', fontWeight: '600', margin: 0 }}>Loading preferences...</p>
        </div>
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '3rem', maxWidth: '800px' }}>

            {/* ── Header ── */}
            <div style={{
                background: 'linear-gradient(135deg, rgba(163,230,53,0.07), rgba(74,222,128,0.03))',
                border: '1px solid rgba(163,230,53,0.1)',
                borderRadius: '20px', padding: '1rem 1.25rem',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'linear-gradient(135deg, #bdf44a, #4ade80)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 16px rgba(163,230,53,0.3)' }}>
                        <Settings2 size={18} color="#000" strokeWidth={2.5} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '1.1rem', fontWeight: '900', margin: 0, color: '#fff', letterSpacing: '-0.02em' }}>Settings</h1>
                        <p style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', margin: 0, fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Preferences & Configuration</p>
                    </div>
                </div>

                <button
                    onClick={handleSave}
                    disabled={saving}
                    style={{
                        padding: '0.6rem 1.1rem', borderRadius: '12px', border: 'none', cursor: saving ? 'not-allowed' : 'pointer',
                        background: saved ? 'linear-gradient(135deg, #4ade80, #22c55e)' : 'linear-gradient(135deg, #bdf44a, #4ade80)',
                        color: '#000', fontWeight: '800', fontSize: '0.8rem',
                        display: 'flex', alignItems: 'center', gap: '0.4rem',
                        boxShadow: '0 4px 14px rgba(163,230,53,0.3)', transition: 'all 0.2s'
                    }}
                >
                    {saved ? <><Check size={15} /> Saved!</> : saving ? 'Saving...' : <><Save size={15} /> Save Changes</>}
                </button>
            </div>

            {/* ── Tab Strip ── */}
            <div style={{ display: 'flex', gap: '0.5rem', backgroundColor: 'rgba(255,255,255,0.03)', padding: '4px', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.05)' }}>
                {tabs.map(tab => (
                    <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
                        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem',
                        padding: '0.55rem 0.5rem', borderRadius: '10px', border: 'none', cursor: 'pointer',
                        background: activeTab === tab.id ? 'rgba(163,230,53,0.12)' : 'transparent',
                        color: activeTab === tab.id ? '#bdf44a' : 'rgba(255,255,255,0.4)',
                        fontWeight: '700', fontSize: '0.75rem',
                        boxShadow: activeTab === tab.id ? '0 0 12px rgba(163,230,53,0.15)' : 'none',
                        transition: 'all 0.15s ease'
                    }}>
                        {tab.icon} {tab.label}
                    </button>
                ))}
            </div>

            {/* ── PROFILE TAB ── */}
            {activeTab === 'profile' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <Section icon={<User size={14} />} title="Personal Information" accent="#bdf44a">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '1rem' }}>
                                <Field label="Full Name">
                                    <input type="text" className="input" name="userFullName" value={formData.userFullName || ''} onChange={handleInputChange} style={inputStyle} />
                                </Field>
                                <Field label="Email Address" hint="Email cannot be changed directly.">
                                    <input type="email" className="input" name="userEmail" value={formData.userEmail || ''} disabled style={{ ...inputStyle, opacity: 0.4, cursor: 'not-allowed' }} />
                                </Field>
                            </div>
                        </div>
                    </Section>

                    <Section icon={<Palette size={14} />} title="Appearance & Language" accent="#a78bfa">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <Field label="Theme / Appearance">
                                <select className="input" name="theme" value={formData.theme || 'dark'} onChange={handleInputChange} style={inputStyle}>
                                    <option value="light">☀️ Light Mode</option>
                                    <option value="dark">🌙 Dark Mode</option>
                                </select>
                            </Field>
                            <Field label="Language / زبان">
                                <select className="input" name="language" value={formData.language || 'en'} onChange={handleInputChange} style={inputStyle}>
                                    <option value="en">🇺🇸 English (US)</option>
                                    <option value="ur">🇵🇰 Urdu (اردو)</option>
                                </select>
                            </Field>
                        </div>
                    </Section>
                </div>
            )}

            {/* ── BUSINESS TAB ── */}
            {activeTab === 'business' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <Section icon={<Building size={14} />} title="Business Information" accent="#60a5fa">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                            {/* Logo upload */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.875rem', background: 'rgba(255,255,255,0.02)', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                <div
                                    style={{ width: '64px', height: '64px', borderRadius: '14px', backgroundColor: 'rgba(255,255,255,0.04)', border: formData.logo ? 'none' : '2px dashed rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', overflow: 'hidden', flexShrink: 0 }}
                                    onClick={() => document.getElementById('logoUpload').click()}
                                >
                                    {formData.logo ? <img src={formData.logo} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : <Upload size={20} color="rgba(255,255,255,0.3)" />}
                                </div>
                                <div style={{ flex: 1 }}>
                                    <p style={{ margin: '0 0 2px', fontWeight: '700', fontSize: '0.82rem', color: '#fff' }}>Business Logo</p>
                                    <p style={{ margin: '0 0 0.5rem', fontSize: '0.68rem', color: 'rgba(255,255,255,0.35)' }}>Square, max 2MB</p>
                                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                        <button className="btn btn-secondary" style={{ padding: '0.3rem 0.75rem', fontSize: '0.72rem', fontWeight: '700' }} onClick={() => document.getElementById('logoUpload').click()}>
                                            {formData.logo ? 'Change' : '+ Upload'}
                                        </button>
                                        {formData.logo && (
                                            <button className="btn btn-secondary" style={{ padding: '0.3rem 0.75rem', fontSize: '0.72rem', color: '#f87171', fontWeight: '700' }} onClick={() => setFormData(p => ({ ...p, logo: null }))}>
                                                Remove
                                            </button>
                                        )}
                                    </div>
                                </div>
                                <input type="file" id="logoUpload" style={{ display: 'none' }} accept="image/*" onChange={handleLogoUpload} />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '1rem' }}>
                                <Field label="Business Name">
                                    <input type="text" className="input" name="businessName" value={formData.businessName || ''} onChange={handleInputChange} style={inputStyle} />
                                </Field>
                                <Field label="Default Currency">
                                    <select className="input" name="currency" value={formData.currency || 'PKR (Rs)'} onChange={handleInputChange} style={inputStyle}>
                                        <option value="PKR (Rs)">🇵🇰 PKR (Rs)</option>
                                        <option value="USD ($)">🇺🇸 USD ($)</option>
                                        <option value="EUR (€)">🇪🇺 EUR (€)</option>
                                    </select>
                                </Field>
                            </div>

                            <Field label="Business Address">
                                <input type="text" className="input" name="address" value={formData.address || ''} onChange={handleInputChange} style={inputStyle} />
                            </Field>

                            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr', gap: '1rem' }}>
                                <Field label="Phone">
                                    <input type="text" className="input" name="phone" value={formData.phone || ''} onChange={handleInputChange} style={inputStyle} />
                                </Field>
                                <Field label="Business Email">
                                    <input type="email" className="input" name="businessEmail" value={formData.businessEmail || ''} onChange={handleInputChange} style={inputStyle} />
                                </Field>
                                <Field label="NTN / GST Number">
                                    <input type="text" className="input" name="ntn" value={formData.ntn || ''} onChange={handleInputChange} style={inputStyle} />
                                </Field>
                            </div>

                            <Field label="Default Tax Rate (%)">
                                <input type="number" className="input" name="taxRate" value={formData.taxRate || 0} onChange={handleInputChange} placeholder="e.g. 17" min="0" step="0.01" style={{ ...inputStyle, maxWidth: '160px' }} />
                            </Field>
                        </div>
                    </Section>

                    <Section icon={<Bell size={14} />} title="Notifications & Alerts" accent="#fbbf24">
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <Toggle checked={!!formData.emailLowStock} onChange={() => handleToggle('emailLowStock')} label="📦 Email alerts for Low Stock" />
                            <Toggle checked={!!formData.emailDailySummary} onChange={() => handleToggle('emailDailySummary')} label="📊 Daily Sales Summary via Email" />
                            <Toggle checked={!!formData.smsErrors} onChange={() => handleToggle('smsErrors')} label="🔔 SMS alerts for System Errors" />
                        </div>
                        <button
                            className="btn btn-secondary"
                            onClick={handleRequestNotifications}
                            style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.78rem', fontWeight: '700' }}
                        >
                            <Bell size={14} /> Enable Browser Notifications
                        </button>
                    </Section>

                    <Section icon={<FileText size={14} />} title="Invoice & PDF Settings" accent="#f472b6">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <Field label="Invoice Template Style">
                                <select className="input" name="invoiceStyle" value={formData.invoiceStyle || 'Modern Clean'} onChange={handleInputChange} style={inputStyle}>
                                    <option value="Modern Clean">Modern Clean</option>
                                    <option value="Classic Standard">Classic Standard</option>
                                    <option value="Compact">Compact</option>
                                </select>
                            </Field>
                            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '1rem' }}>
                                <Field label="PDF Header Message">
                                    <textarea className="input" name="pdfHeaderMessage" value={formData.pdfHeaderMessage || ''} onChange={handleInputChange} placeholder="e.g. Authorized Reseller - All items come with 1yr warranty" style={{ ...inputStyle, minHeight: '72px', resize: 'vertical' }} />
                                </Field>
                                <Field label="PDF Footer Message">
                                    <textarea className="input" name="pdfFooterMessage" value={formData.pdfFooterMessage || ''} onChange={handleInputChange} placeholder="e.g. Thank you! No refunds after 14 days." style={{ ...inputStyle, minHeight: '72px', resize: 'vertical' }} />
                                </Field>
                            </div>
                        </div>
                    </Section>
                </div>
            )}

            {/* ── BILLING TAB ── */}
            {activeTab === 'billing' && (
                <Section icon={<CreditCard size={14} />} title="Subscription & Billing" accent="#fbbf24">
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '1.5rem 1rem', textAlign: 'center', gap: '1.25rem' }}>
                        <div style={{ width: '64px', height: '64px', borderRadius: '18px', background: 'linear-gradient(135deg, #fbbf24, #f59e0b)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 24px rgba(251,191,36,0.3)' }}>
                            <CreditCard size={28} color="#000" />
                        </div>
                        <div>
                            <h2 style={{ fontSize: '1.1rem', fontWeight: '900', margin: '0 0 0.4rem', color: '#fff' }}>Plan Management</h2>
                            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.8rem', margin: 0, maxWidth: '320px' }}>
                                Manage your subscription, view billing history, and update payment methods in the dedicated portal.
                            </p>
                        </div>
                        <button
                            style={{
                                padding: '0.8rem 1.5rem', borderRadius: '14px', border: 'none', cursor: 'pointer',
                                background: 'linear-gradient(135deg, #fbbf24, #f59e0b)',
                                color: '#000', fontWeight: '800', fontSize: '0.85rem',
                                display: 'flex', alignItems: 'center', gap: '0.5rem',
                                boxShadow: '0 4px 16px rgba(251,191,36,0.35)'
                            }}
                            onClick={() => window.location.href = '/subscription'}
                        >
                            Go to Subscription <ChevronRight size={16} />
                        </button>
                    </div>
                </Section>
            )}
        </div>
    );
};

export default Settings;
