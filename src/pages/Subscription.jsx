import React, { useState, useEffect } from 'react';
import { CreditCard, Check, Zap, ShieldCheck, History, Download, AlertCircle, TrendingUp, Clock, Mail, Star, Crown, Sparkles } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { subscriptionService } from '../services/subscriptionService';

const Subscription = () => {
    const { businessId } = useAuth();
    const [subscription, setSubscription] = useState(null);
    const [invoices, setInvoices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 1024);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        if (businessId) fetchData();
    }, [businessId]);

    const fetchData = async () => {
        try {
            const [subData, invData] = await Promise.all([
                subscriptionService.getSubscription(businessId),
                subscriptionService.getInvoices(businessId)
            ]);
            setSubscription(subData);
            setInvoices(invData);
        } catch (error) {
            console.error('Failed to fetch subscription data', error);
        } finally {
            setLoading(false);
        }
    };

    const handleUpgrade = async (planName) => {
        if (planName === subscription?.subscription_tier) return;
        setUpdating(true);
        try {
            await subscriptionService.updateTier(businessId, planName);
            setSubscription(prev => ({ ...prev, subscription_tier: planName }));
            alert(`Plan updated successfully to ${planName}!`);
        } catch (error) {
            console.error('Upgrade failed', error);
            alert('Failed to update plan.');
        } finally {
            setUpdating(false);
        }
    };

    const plans = [
        {
            name: 'Free',
            price: '0',
            priceSub: '/mo',
            features: ['Up to 100 Products', 'Basic Reports', 'Single User Access', 'Standard Support'],
            icon: <ShieldCheck size={22} />,
            color: '#9ca3af',
            bg: 'rgba(156,163,175,0.08)',
            border: 'rgba(156,163,175,0.18)',
            accentGlow: 'rgba(156,163,175,0.1)',
        },
        {
            name: 'Pro',
            price: '13,500',
            priceSub: '/mo',
            features: ['Unlimited Products', 'AI Sales Prediction', 'Team Collaboration', 'Priority Support', 'Custom PDF Branding'],
            icon: <Zap size={22} fill="#10b981" />,
            color: '#10b981',
            bg: 'rgba(16,185,129,0.08)',
            border: 'rgba(16,185,129,0.25)',
            accentGlow: 'rgba(16,185,129,0.15)',
            popular: true,
        },
        {
            name: 'Enterprise',
            price: '41,500',
            priceSub: '/mo',
            features: ['Multiple Branches', 'Advanced Data Wizard', 'Dedicated Manager', 'API Access', 'Custom Integrations'],
            icon: <Crown size={22} />,
            color: '#a78bfa',
            bg: 'rgba(167,139,250,0.08)',
            border: 'rgba(167,139,250,0.2)',
            accentGlow: 'rgba(167,139,250,0.12)',
        }
    ];

    if (loading) return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: '1rem' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '50%', border: '3px solid rgba(16,185,129,0.2)', borderTopColor: '#10b981', animation: 'spin 1s linear infinite' }} />
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.85rem', fontWeight: '600' }}>Loading subscription details...</p>
        </div>
    );

    const isSubActive = subscription?.subscription_status === 'active';
    const currentTier = subscription?.subscription_tier || 'Free';

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '3rem' }}>

            {/* ── Premium Header ── */}
            <div style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.07), rgba(167,139,250,0.04))', border: '1px solid rgba(16,185,129,0.12)', borderRadius: '20px', padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.875rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                    <div style={{ width: '38px', height: '38px', borderRadius: '11px', background: 'linear-gradient(135deg, #10b981, #059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 16px rgba(16,185,129,0.35)' }}>
                        <Star size={18} color="#fff" strokeWidth={2.5} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '1.1rem', fontWeight: '900', margin: 0, color: '#fff', letterSpacing: '-0.02em' }}>Billing & Plans</h1>
                        <p style={{ fontSize: '0.62rem', color: 'rgba(255,255,255,0.4)', margin: 0, fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.6px' }}>Workspace Subscription · PKR</p>
                    </div>
                </div>
                <div style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.15)', padding: '0.5rem 0.875rem', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <Clock size={14} color="#10b981" />
                    <div>
                        <p style={{ fontSize: '0.55rem', fontWeight: '800', textTransform: 'uppercase', color: 'rgba(255,255,255,0.35)', margin: 0, letterSpacing: '0.5px' }}>Next Billing</p>
                        <p style={{ fontSize: '0.82rem', fontWeight: '900', margin: 0, color: '#10b981' }}>
                            {subscription?.next_billing_date ? new Date(subscription.next_billing_date).toLocaleDateString('en-PK') : 'N/A'}
                        </p>
                    </div>
                </div>
            </div>

            {/* ── Current Plan Summary Card ── */}
            <div style={{ background: 'linear-gradient(145deg, rgba(16,185,129,0.04), rgba(255,255,255,0.01))', border: '1px solid rgba(16,185,129,0.12)', borderRadius: '20px', padding: isMobile ? '1rem' : '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: '3px', background: 'linear-gradient(to bottom, #10b981, #059669)' }} />

                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', paddingLeft: '0.75rem' }}>
                    <div style={{ width: '50px', height: '50px', borderRadius: '14px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10b981', flexShrink: 0 }}>
                        <CreditCard size={24} />
                    </div>
                    <div>
                        <div style={{ fontSize: '0.62rem', fontWeight: '800', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '0.25rem' }}>Your Current Plan</div>
                        <h2 style={{ fontSize: '1.3rem', margin: 0, fontWeight: '900', color: '#fff', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                            {currentTier}
                            <span style={{ fontSize: '0.6rem', padding: '0.2rem 0.55rem', borderRadius: '7px', background: isSubActive ? 'rgba(74,222,128,0.1)' : 'rgba(248,113,113,0.1)', color: isSubActive ? '#4ade80' : '#f87171', border: `1px solid ${isSubActive ? 'rgba(74,222,128,0.2)' : 'rgba(248,113,113,0.2)'}`, textTransform: 'uppercase', fontWeight: '800', letterSpacing: '0.5px' }}>
                                {subscription?.subscription_status || 'active'}
                            </span>
                        </h2>
                        <p style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.4)', margin: '0.35rem 0 0 0', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <Mail size={11} /> {subscription?.billing_email || 'Billing email not set'}
                        </p>
                    </div>
                </div>

                <button style={{ padding: '0.6rem 1rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.8)', fontWeight: '700', fontSize: '0.75rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', whiteSpace: 'nowrap' }}>
                    Update Billing Info
                </button>
            </div>

            {/* ── Pricing Tiers ── */}
            <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
                    <Sparkles size={16} color="#fbbf24" />
                    <h3 style={{ fontSize: '1rem', margin: 0, fontWeight: '900', color: '#fff', letterSpacing: '-0.01em' }}>Upgrade Your Business Capability</h3>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {plans.map((plan, idx) => {
                        const isCurrent = plan.name === currentTier;
                        return (
                            <div key={idx} style={{
                                borderRadius: '20px',
                                background: isCurrent
                                    ? `linear-gradient(145deg, ${plan.accentGlow}, rgba(255,255,255,0.01))`
                                    : 'linear-gradient(145deg, rgba(255,255,255,0.02), rgba(255,255,255,0.005))',
                                border: `1px solid ${isCurrent ? plan.border : 'rgba(255,255,255,0.06)'}`,
                                overflow: 'hidden',
                                transition: 'all 0.2s',
                                boxShadow: isCurrent ? `0 8px 30px ${plan.accentGlow}` : 'none',
                                position: 'relative',
                            }}>
                                {/* Top accent line */}
                                {isCurrent && (
                                    <div style={{ height: '3px', background: `linear-gradient(90deg, ${plan.color}, transparent)` }} />
                                )}

                                {plan.popular && (
                                    <div style={{ position: 'absolute', top: isCurrent ? '1.2rem' : '0.9rem', right: isMobile ? '0.75rem' : '1rem' }}>
                                        <span style={{ background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', padding: '0.2rem 0.7rem', fontSize: '0.58rem', fontWeight: '900', borderRadius: '999px', textTransform: 'uppercase', letterSpacing: '0.5px', boxShadow: '0 2px 10px rgba(16,185,129,0.4)' }}>
                                            Most Popular
                                        </span>
                                    </div>
                                )}

                                <div style={{ padding: isMobile ? '1rem' : '1.25rem 1.5rem', display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '1rem', alignItems: isMobile ? 'stretch' : 'center' }}>
                                    {/* Left: Icon + Price */}
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', flex: 1 }}>
                                        <div style={{ width: '46px', height: '46px', borderRadius: '13px', background: plan.bg, border: `1px solid ${plan.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: plan.color, flexShrink: 0, boxShadow: `0 4px 12px ${plan.accentGlow}` }}>
                                            {plan.icon}
                                        </div>
                                        <div>
                                            <h4 style={{ fontSize: '1.05rem', margin: 0, fontWeight: '900', color: '#fff' }}>{plan.name}</h4>
                                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.2rem', marginTop: '0.1rem' }}>
                                                <span style={{ fontSize: '0.62rem', fontWeight: '800', color: plan.color, opacity: 0.8 }}>PKR</span>
                                                <span style={{ fontSize: '1.4rem', fontWeight: '900', color: plan.color, letterSpacing: '-1px' }}>{plan.price}</span>
                                                <span style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.7rem', fontWeight: '600' }}>{plan.priceSub}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Middle: Features */}
                                    <div style={{ flex: 2, display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : `repeat(${Math.ceil(plan.features.length / 2)}, 1fr)`, gap: '0.4rem 1rem', borderTop: isMobile ? `1px solid rgba(255,255,255,0.05)` : 'none', borderLeft: !isMobile ? `1px solid rgba(255,255,255,0.05)` : 'none', paddingTop: isMobile ? '0.75rem' : '0', paddingLeft: !isMobile ? '1.5rem' : '0' }}>
                                        {plan.features.map((f, fIdx) => (
                                            <div key={fIdx} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.4rem', fontSize: '0.75rem', color: 'rgba(255,255,255,0.7)', fontWeight: '500' }}>
                                                <Check size={13} color={plan.color} style={{ marginTop: '2px', flexShrink: 0 }} />
                                                <span>{f}</span>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Right: CTA button */}
                                    <div style={{ flexShrink: 0, width: isMobile ? '100%' : '160px' }}>
                                        <button
                                            onClick={() => handleUpgrade(plan.name)}
                                            disabled={updating || isCurrent || plan.name === 'Enterprise'}
                                            style={{
                                                width: '100%',
                                                padding: '0.8rem',
                                                borderRadius: '14px',
                                                background: isCurrent
                                                    ? 'rgba(255,255,255,0.04)'
                                                    : plan.popular
                                                        ? 'linear-gradient(135deg, #10b981, #059669)'
                                                        : plan.name === 'Enterprise'
                                                            ? 'linear-gradient(135deg, #a78bfa, #818cf8)'
                                                            : 'rgba(255,255,255,0.08)',
                                                color: isCurrent ? 'rgba(255,255,255,0.4)' : '#fff',
                                                fontWeight: '800',
                                                fontSize: '0.8rem',
                                                cursor: (updating || isCurrent) ? 'not-allowed' : 'pointer',
                                                transition: 'all 0.2s',
                                                boxShadow: isCurrent ? 'none' : plan.popular ? '0 6px 18px rgba(16,185,129,0.35)' : plan.name === 'Enterprise' ? '0 6px 18px rgba(167,139,250,0.25)' : 'none',
                                                border: isCurrent ? '1px solid rgba(255,255,255,0.06)' : 'none',
                                                letterSpacing: '-0.01em',
                                            }}
                                        >
                                            {isCurrent ? '✓ Current Plan' : plan.name === 'Enterprise' ? 'Contact Sales' : `Upgrade to ${plan.name}`}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* ── Billing History ── */}
            <div style={{ background: 'linear-gradient(145deg, rgba(255,255,255,0.02), rgba(255,255,255,0.005))', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '20px', overflow: 'hidden' }}>
                <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ fontSize: '0.95rem', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '800', color: '#fff' }}>
                        <History size={16} color="#3b82f6" />
                        Billing History
                    </h3>
                    <div style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.35)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Amounts in PKR</div>
                </div>

                {isMobile ? (
                    /* Mobile billing list */
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0', padding: '0.5rem 0' }}>
                        {invoices.length > 0 ? invoices.map((invoice, idx) => {
                            const isPaid = invoice.status === 'Paid';
                            return (
                                <div key={idx} style={{ padding: '0.875rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.03)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ fontWeight: '700', fontSize: '0.82rem', color: '#fff', marginBottom: '0.2rem' }}>ProfitOS {invoice.plan_name}</div>
                                        <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', fontWeight: '600' }}>{new Date(invoice.billing_date).toLocaleDateString('en-PK')}</div>
                                    </div>
                                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                        <div style={{ fontSize: '0.9rem', fontWeight: '900', color: '#fff', marginBottom: '0.2rem' }}>PKR {Number(invoice.amount).toLocaleString('en-PK')}</div>
                                        <span style={{ padding: '0.15rem 0.5rem', borderRadius: '6px', fontSize: '0.6rem', fontWeight: '800', background: isPaid ? 'rgba(74,222,128,0.1)' : 'rgba(245,158,11,0.1)', color: isPaid ? '#4ade80' : '#fbbf24', border: `1px solid ${isPaid ? 'rgba(74,222,128,0.2)' : 'rgba(245,158,11,0.2)'}`, textTransform: 'uppercase' }}>
                                            {invoice.status}
                                        </span>
                                    </div>
                                    <button style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: '8px', color: '#60a5fa', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.65rem', fontWeight: '700', padding: '0.4rem 0.6rem', flexShrink: 0 }}>
                                        <Download size={11} />PDF
                                    </button>
                                </div>
                            );
                        }) : (
                            <div style={{ padding: '3rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>
                                <AlertCircle size={28} style={{ margin: '0 auto 0.8rem', opacity: 0.3 }} />
                                <p style={{ margin: 0, fontSize: '0.82rem', fontWeight: '600' }}>No payment history found yet.</p>
                            </div>
                        )}
                    </div>
                ) : (
                    /* Desktop billing table */
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '500px' }}>
                            <thead>
                                <tr>
                                    {['Date', 'Plan', 'Amount (PKR)', 'Status', 'Invoice'].map(h => (
                                        <th key={h} style={{ padding: '0.75rem 1.5rem', fontSize: '0.62rem', fontWeight: '800', textTransform: 'uppercase', color: 'rgba(255,255,255,0.35)', letterSpacing: '0.6px', background: 'rgba(255,255,255,0.01)', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {invoices.length > 0 ? invoices.map((invoice, idx) => {
                                    const isPaid = invoice.status === 'Paid';
                                    return (
                                        <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                                            <td style={{ padding: '1rem 1.5rem', fontSize: '0.8rem', color: 'rgba(255,255,255,0.6)', fontWeight: '500' }}>{new Date(invoice.billing_date).toLocaleDateString('en-PK')}</td>
                                            <td style={{ padding: '1rem 1.5rem', fontSize: '0.82rem', color: '#fff', fontWeight: '600' }}>ProfitOS {invoice.plan_name}</td>
                                            <td style={{ padding: '1rem 1.5rem', fontSize: '0.9rem', fontWeight: '900', color: '#fff' }}>PKR {Number(invoice.amount).toLocaleString('en-PK')}</td>
                                            <td style={{ padding: '1rem 1.5rem' }}>
                                                <span style={{ padding: '0.25rem 0.6rem', borderRadius: '8px', fontSize: '0.62rem', fontWeight: '800', background: isPaid ? 'rgba(74,222,128,0.1)' : 'rgba(245,158,11,0.1)', color: isPaid ? '#4ade80' : '#fbbf24', border: `1px solid ${isPaid ? 'rgba(74,222,128,0.2)' : 'rgba(245,158,11,0.2)'}`, textTransform: 'uppercase' }}>
                                                    {invoice.status}
                                                </span>
                                            </td>
                                            <td style={{ padding: '1rem 1.5rem' }}>
                                                <button style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: '8px', color: '#60a5fa', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.7rem', fontWeight: '700', padding: '0.35rem 0.6rem', transition: 'all 0.2s' }}>
                                                    <Download size={12} /> PDF
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                }) : (
                                    <tr>
                                        <td colSpan="5" style={{ padding: '3.5rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>
                                            <AlertCircle size={28} style={{ margin: '0 auto 0.8rem', opacity: 0.3, display: 'block' }} />
                                            <p style={{ margin: 0, fontSize: '0.82rem', fontWeight: '600' }}>No payment history found yet.</p>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* ── Help Link ── */}
            <div style={{ textAlign: 'center' }}>
                <p style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.35)', fontWeight: '500' }}>
                    Questions about billing?{' '}
                    <a href="#" style={{ color: '#10b981', fontWeight: '700', textDecoration: 'none' }}>Visit our Help Center</a> or contact support.
                </p>
            </div>
        </div>
    );
};

export default Subscription;
