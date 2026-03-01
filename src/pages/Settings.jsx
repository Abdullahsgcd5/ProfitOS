import React, { useState, useEffect } from 'react';
import { Building, Paintbrush, Save, Upload } from 'lucide-react';
import { useSettings } from '../SettingsContext';

const Settings = () => {
    const { settings, updateSettings, loadingSettings } = useSettings();
    const [formData, setFormData] = useState(settings);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        setFormData(settings);
    }, [settings]);

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleLogoUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) {
                alert("Image size should be less than 2MB.");
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                setFormData(prev => ({ ...prev, logo: reader.result }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            await updateSettings(formData);
            alert("Settings saved successfully to the database!");
        } catch (error) {
            alert("Failed to save settings.");
        } finally {
            setSaving(false);
        }
    };

    if (loadingSettings) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', color: 'var(--color-text-muted)' }}>
                Loading system preferences...
            </div>
        );
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '2rem', maxWidth: '800px' }}>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h1 style={{ fontSize: '1.5rem', margin: 0 }}>System Settings</h1>
                <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                    <Save size={18} /> {saving ? 'Saving...' : 'Save Changes'}
                </button>
            </div>

            {/* Business Information Section */}
            <div className="card">
                <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Building size={20} color="var(--color-primary)" />
                    Business Information
                </h2>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

                    <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                        <div style={{
                            width: '80px', height: '80px',
                            borderRadius: 'var(--radius-sm)',
                            backgroundColor: 'var(--color-bg)',
                            border: formData.logo ? 'none' : '2px dashed var(--color-border)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            cursor: 'pointer',
                            color: 'var(--color-text-muted)',
                            overflow: 'hidden',
                            position: 'relative'
                        }} onClick={() => document.getElementById('logoUpload').click()}>
                            {formData.logo ? (
                                <img src={formData.logo} alt="Business Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                            ) : (
                                <Upload size={24} />
                            )}
                        </div>
                        <div>
                            <p style={{ fontWeight: '500', marginBottom: '0.25rem' }}>Business Logo</p>
                            <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', marginBottom: '0.5rem' }}>Upload your company logo (max 2MB, square recommended)</p>
                            <input
                                type="file"
                                id="logoUpload"
                                style={{ display: 'none' }}
                                accept="image/*"
                                onChange={handleLogoUpload}
                            />
                            <button
                                className="btn btn-secondary"
                                style={{ padding: '0.25rem 0.75rem', fontSize: '0.875rem' }}
                                onClick={() => document.getElementById('logoUpload').click()}
                            >
                                {formData.logo ? 'Change Image' : 'Upload Image'}
                            </button>
                            {formData.logo && (
                                <button
                                    className="btn btn-secondary"
                                    style={{ padding: '0.25rem 0.75rem', fontSize: '0.875rem', marginLeft: '0.5rem', color: 'var(--color-danger)', borderColor: 'var(--color-border)' }}
                                    onClick={() => setFormData(prev => ({ ...prev, logo: null }))}
                                >
                                    Remove
                                </button>
                            )}
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Business Name</label>
                            <input type="text" className="input" name="businessName" value={formData.businessName} onChange={handleInputChange} />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Default Currency</label>
                            <select className="input" style={{ appearance: 'auto' }} name="currency" value={formData.currency} onChange={handleInputChange}>
                                <option value="PKR (Rs)">PKR (Rs)</option>
                                <option value="USD ($)">USD ($)</option>
                                <option value="EUR (€)">EUR (€)</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Business Address</label>
                        <input type="text" className="input" name="address" value={formData.address} onChange={handleInputChange} />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Phone Number</label>
                            <input type="text" className="input" name="phone" value={formData.phone} onChange={handleInputChange} />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Email Address</label>
                            <input type="email" className="input" name="email" value={formData.email} onChange={handleInputChange} />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>NTN/GST Number</label>
                            <input type="text" className="input" name="ntn" value={formData.ntn} onChange={handleInputChange} />
                        </div>
                    </div>

                </div>
            </div>

            {/* System Preferences Section */}
            <div className="card">
                <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Paintbrush size={20} color="var(--color-primary)" />
                    System Preferences
                </h2>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Theme Mode</label>
                            <div style={{ display: 'flex', gap: '1rem' }}>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                                    <input type="radio" name="theme" value="light" checked={formData.theme === 'light'} onChange={handleInputChange} /> Light
                                </label>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                                    <input type="radio" name="theme" value="dark" checked={formData.theme === 'dark'} onChange={handleInputChange} /> Dark
                                </label>
                            </div>
                        </div>

                        <div>
                            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Invoice Template Style</label>
                            <select className="input" style={{ appearance: 'auto' }} name="invoiceStyle" value={formData.invoiceStyle} onChange={handleInputChange}>
                                <option value="Modern Clean">Modern Clean</option>
                                <option value="Classic Standard">Classic Standard</option>
                                <option value="Compact">Compact</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Notification Settings</label>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.875rem' }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <input type="checkbox" name="emailLowStock" checked={formData.emailLowStock} onChange={handleInputChange} /> Email alerts for Low Stock
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <input type="checkbox" name="emailDailySummary" checked={formData.emailDailySummary} onChange={handleInputChange} /> Daily Sales Summary via Email
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <input type="checkbox" name="smsErrors" checked={formData.smsErrors} onChange={handleInputChange} /> SMS alerts for System Errors
                            </label>
                        </div>
                    </div>

                </div>
            </div>

        </div>
    );
};

export default Settings;
