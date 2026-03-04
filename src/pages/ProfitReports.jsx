import React, { useState, useEffect } from 'react';
import { Download, ArrowUpRight, ArrowDownRight, DollarSign, TrendingUp, ShoppingCart, Receipt, Zap } from 'lucide-react';
import {
    LineChart, Line, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart
} from 'recharts';
import { salesService } from '../services/salesService';
import { expenseService } from '../services/expenseService';
import { pdfService } from '../services/pdfService';
import { useAuth } from '../AuthContext';
import { useSettings } from '../SettingsContext';

/* ─── Premium KPI Card ─── */
const KPICard = ({ label, value, icon, accent, sub, iconBg }) => (
    <div style={{
        background: 'rgba(255,255,255,0.02)',
        border: `1px solid ${accent}22`,
        borderRadius: '18px',
        padding: '1rem',
        display: 'flex', flexDirection: 'column', gap: '0.6rem',
        position: 'relative', overflow: 'hidden',
        boxShadow: `0 0 0 1px ${accent}10, inset 0 1px 0 rgba(255,255,255,0.04)`
    }}>
        {/* Glow corner */}
        <div style={{ position: 'absolute', top: 0, right: 0, width: '80px', height: '80px', background: `radial-gradient(circle at top right, ${accent}14, transparent 70%)`, borderRadius: '0 18px 0 100%', pointerEvents: 'none' }} />
        {/* Top row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <span style={{ fontSize: '0.7rem', fontWeight: '700', color: 'rgba(255,255,255,0.45)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>{label}</span>
            <div style={{ width: '30px', height: '30px', borderRadius: '9px', background: iconBg || `linear-gradient(135deg, ${accent}30, ${accent}10)`, border: `1px solid ${accent}25`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: accent, flexShrink: 0 }}>
                {icon}
            </div>
        </div>
        {/* Value */}
        <div style={{ fontSize: '1.4rem', fontWeight: '900', color: accent === '#4ade80' ? '#4ade80' : '#fff', letterSpacing: '-0.03em', lineHeight: 1 }}>
            {value}
        </div>
        {/* Sub */}
        {sub && <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.3)', fontWeight: '600' }}>{sub}</div>}
        {/* Bottom accent bar */}
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '2px', background: `linear-gradient(90deg, ${accent}, transparent)`, opacity: 0.5 }} />
    </div>
);

const COLORS = ['#bdf44a', '#60a5fa', '#fbbf24', '#f472b6', '#a78bfa', '#34d399', '#fb923c'];

const ProfitReports = () => {
    const { businessId } = useAuth();
    const { settings } = useSettings();
    const [activeTab, setActiveTab] = useState('monthly');
    const [loading, setLoading] = useState(true);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);

    const [metricData, setMetricData] = useState({ revenue: 0, cogs: 0, grossProfit: 0, expenses: 0, netProfit: 0 });
    const [trendData, setTrendData] = useState([]);
    const [expenseData, setExpenseData] = useState([]);

    useEffect(() => {
        const onResize = () => setIsMobile(window.innerWidth < 1024);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    useEffect(() => {
        if (businessId) fetchReportData();
    }, [businessId, activeTab]);

    const fetchReportData = async () => {
        if (!businessId) return;
        setLoading(true);
        try {
            const [sales, expenses] = await Promise.all([
                salesService.getSales(businessId),
                expenseService.getExpenses(businessId)
            ]);

            let filteredSales = sales;
            let filteredExpenses = expenses;
            const now = new Date();

            if (activeTab === 'daily') {
                const today = now.toISOString().split('T')[0];
                filteredSales = sales.filter(s => s.created_at?.split('T')[0] === today);
                filteredExpenses = expenses.filter(e => e.date === today);
            } else if (activeTab === 'monthly') {
                const m = now.getMonth(), y = now.getFullYear();
                filteredSales = sales.filter(s => { const d = new Date(s.created_at); return d.getMonth() === m && d.getFullYear() === y; });
                filteredExpenses = expenses.filter(e => { const d = new Date(e.date); return d.getMonth() === m && d.getFullYear() === y; });
            } else if (activeTab === 'yearly') {
                const y = now.getFullYear();
                filteredSales = sales.filter(s => new Date(s.created_at).getFullYear() === y);
                filteredExpenses = expenses.filter(e => new Date(e.date).getFullYear() === y);
            }

            const revenue = filteredSales.reduce((sum, s) => sum + (s.total_amount || 0), 0);
            const totalExpenses = filteredExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
            let totalCogs = 0;
            filteredSales.forEach(sale => {
                if (sale.items) {
                    try {
                        const items = typeof sale.items === 'string' ? JSON.parse(sale.items) : sale.items;
                        items.forEach(item => { totalCogs += (Number(item.purchase_price) || 0) * (Number(item.qty) || 0); });
                    } catch (e) { }
                }
            });
            const grossProfit = revenue - totalCogs;
            const netProfit = grossProfit - totalExpenses;
            setMetricData({ revenue, cogs: totalCogs, grossProfit, expenses: totalExpenses, netProfit });

            // Expense pie
            const expenseMap = {};
            filteredExpenses.forEach(e => { const cat = e.category || 'Other'; expenseMap[cat] = (expenseMap[cat] || 0) + e.amount; });
            const pieData = Object.entries(expenseMap).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
            setExpenseData(pieData.length > 0 ? pieData : [{ name: 'No Expenses', value: 0 }]);

            // Trend last 6 months
            const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
            const trend = [];
            for (let i = 5; i >= 0; i--) {
                const d = new Date(); d.setMonth(d.getMonth() - i);
                const m = d.getMonth(), y = d.getFullYear();
                const mRev = sales.filter(s => { const sd = new Date(s.created_at); return sd.getMonth() === m && sd.getFullYear() === y; }).reduce((s, x) => s + (x.total_amount || 0), 0);
                const mExp = expenses.filter(e => { const ed = new Date(e.date); return ed.getMonth() === m && ed.getFullYear() === y; }).reduce((s, x) => s + (x.amount || 0), 0);
                trend.push({ name: months[m], profit: mRev - mExp, revenue: mRev });
            }
            setTrendData(trend);
        } catch (error) {
            console.error("Failed to fetch report data", error);
        } finally {
            setLoading(false);
        }
    };

    const cur = settings?.currency_symbol || 'Rs';
    const fmt = (n) => `${cur} ${Math.abs(n).toLocaleString()}`;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '2rem' }}>

            {/* ── Header ── */}
            <div style={{
                background: 'linear-gradient(135deg, rgba(163,230,53,0.06), rgba(74,222,128,0.03))',
                border: '1px solid rgba(163,230,53,0.1)',
                borderRadius: '20px', padding: '1rem 1.25rem',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'linear-gradient(135deg, #bdf44a, #4ade80)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 16px rgba(163,230,53,0.3)' }}>
                        <TrendingUp size={18} color="#000" strokeWidth={2.5} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '1.1rem', fontWeight: '900', margin: 0, color: '#fff', letterSpacing: '-0.02em' }}>Profit & Reports</h1>
                        <p style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', margin: 0, fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Overview</p>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    {/* Tab switcher */}
                    <div style={{ display: 'flex', backgroundColor: 'rgba(255,255,255,0.04)', padding: '3px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.06)' }}>
                        {['daily', 'monthly', 'yearly'].map(tab => (
                            <button key={tab} onClick={() => setActiveTab(tab)} style={{
                                padding: isMobile ? '0.35rem 0.65rem' : '0.4rem 0.875rem',
                                borderRadius: '8px', border: 'none',
                                backgroundColor: activeTab === tab ? 'rgba(163,230,53,0.15)' : 'transparent',
                                color: activeTab === tab ? '#bdf44a' : 'rgba(255,255,255,0.4)',
                                fontWeight: '700', fontSize: '0.7rem', textTransform: 'capitalize',
                                cursor: 'pointer', transition: 'all 0.15s ease',
                                boxShadow: activeTab === tab ? '0 0 12px rgba(163,230,53,0.15)' : 'none'
                            }}>{tab}</button>
                        ))}
                    </div>
                    <button
                        className="btn btn-secondary"
                        style={{ padding: isMobile ? '0.45rem 0.75rem' : '0.5rem 1rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                        onClick={() => pdfService.generateFinancialReport({ ...metricData, expenseBreakdown: expenseData }, settings)}
                    >
                        <Download size={14} /> {isMobile ? 'PDF' : 'Export PDF'}
                    </button>
                </div>
            </div>

            {loading ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '4rem 2rem', gap: '1rem' }}>
                    <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'linear-gradient(135deg, #bdf44a, #4ade80)', display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'pulse 1.5s ease-in-out infinite', boxShadow: '0 0 24px rgba(163,230,53,0.4)' }}>
                        <Zap size={22} color="#000" />
                    </div>
                    <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.8rem', fontWeight: '600', margin: 0 }}>Calculating Reports...</p>
                </div>
            ) : (
                <>
                    {/* ── KPI Grid 2×2 ── */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem' }}>
                        <KPICard label="Total Revenue" value={fmt(metricData.revenue)} icon={<ArrowUpRight size={14} />} accent="#60a5fa" sub="All income from sales" />
                        <KPICard label="Cost of Goods" value={fmt(metricData.cogs)} icon={<ShoppingCart size={14} />} accent="#fbbf24" sub="COGS deduction" />
                        <KPICard label="Total Expenses" value={fmt(metricData.expenses)} icon={<Receipt size={14} />} accent="#f87171" sub="Operating costs" />
                        <KPICard
                            label="Net Profit"
                            value={metricData.netProfit < 0 ? `-${fmt(metricData.netProfit)}` : fmt(metricData.netProfit)}
                            icon={<DollarSign size={14} />}
                            accent={metricData.netProfit >= 0 ? '#4ade80' : '#f87171'}
                            sub={metricData.netProfit >= 0 ? '↑ Profitable period' : '↓ Net loss'}
                        />
                    </div>

                    {/* ── Gross Profit banner ── */}
                    <div style={{ background: 'linear-gradient(135deg, rgba(163,230,53,0.08), rgba(74,222,128,0.04))', border: '1px solid rgba(163,230,53,0.15)', borderRadius: '16px', padding: '0.875rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <div style={{ fontSize: '0.65rem', fontWeight: '700', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Gross Profit (Revenue − COGS)</div>
                            <div style={{ fontSize: '1.3rem', fontWeight: '900', color: '#bdf44a', letterSpacing: '-0.03em', marginTop: '2px' }}>{fmt(metricData.grossProfit)}</div>
                        </div>
                        <div style={{ fontSize: '0.75rem', fontWeight: '700', color: metricData.revenue > 0 ? '#bdf44a' : 'rgba(255,255,255,0.3)', background: 'rgba(163,230,53,0.08)', border: '1px solid rgba(163,230,53,0.15)', borderRadius: '8px', padding: '0.3rem 0.6rem' }}>
                            {metricData.revenue > 0 ? `${((metricData.grossProfit / metricData.revenue) * 100).toFixed(1)}% margin` : 'No sales yet'}
                        </div>
                    </div>

                    {/* ── Charts (stacked on mobile) ── */}
                    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '2fr 1fr', gap: '1rem' }}>

                        {/* Profit Trend */}
                        <div className="card" style={{ padding: '1.25rem', borderRadius: '20px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                                <div>
                                    <h2 style={{ fontSize: '0.9rem', fontWeight: '800', margin: 0, color: '#fff' }}>Profit Trend</h2>
                                    <p style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.35)', margin: '2px 0 0', fontWeight: '600' }}>Last 6 months · AI-powered</p>
                                </div>
                                <div style={{ display: 'flex', gap: '4px' }}>
                                    {[1, 2, 3].map(i => <div key={i} style={{ width: '3px', height: i * 5 + 4, borderRadius: '2px', backgroundColor: '#bdf44a', opacity: 0.4 + i * 0.2 }} />)}
                                </div>
                            </div>
                            <div style={{ height: isMobile ? '200px' : '280px', width: '100%' }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={trendData} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                                        <defs>
                                            <linearGradient id="profitGrad" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor="#bdf44a" stopOpacity={0.25} />
                                                <stop offset="100%" stopColor="#bdf44a" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.35)', fontSize: 11, fontWeight: 600 }} dy={8} />
                                        <YAxis axisLine={false} tickLine={false} tick={{ fill: 'rgba(255,255,255,0.25)', fontSize: 10 }} />
                                        <Tooltip contentStyle={{ backgroundColor: '#11151c', border: '1px solid rgba(163,230,53,0.2)', borderRadius: '12px', fontSize: '0.75rem' }} itemStyle={{ color: '#bdf44a', fontWeight: '700' }} />
                                        <Area type="monotone" dataKey="profit" name="Net Profit" stroke="#bdf44a" strokeWidth={2.5} fill="url(#profitGrad)" dot={{ r: 3, fill: '#bdf44a', strokeWidth: 0 }} activeDot={{ r: 5, fill: '#bdf44a' }} />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* Expense Breakdown Pie */}
                        <div className="card" style={{ padding: '1.25rem', borderRadius: '20px' }}>
                            <div style={{ marginBottom: '1rem' }}>
                                <h2 style={{ fontSize: '0.9rem', fontWeight: '800', margin: 0, color: '#fff' }}>Expense Breakdown</h2>
                                <p style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.35)', margin: '2px 0 0', fontWeight: '600' }}>By category · {activeTab}</p>
                            </div>
                            <div style={{ height: isMobile ? '160px' : '200px', width: '100%' }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie data={expenseData} cx="50%" cy="50%" innerRadius={isMobile ? 40 : 55} outerRadius={isMobile ? 65 : 80} paddingAngle={4} dataKey="value">
                                            {expenseData.map((_, i) => (
                                                <Cell key={i} fill={COLORS[i % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip contentStyle={{ backgroundColor: '#11151c', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', fontSize: '0.75rem' }} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            {/* Legend */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.5rem' }}>
                                {expenseData.slice(0, 5).map((entry, i) => (
                                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.72rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                            <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: COLORS[i % COLORS.length], flexShrink: 0 }} />
                                            <span style={{ color: 'rgba(255,255,255,0.5)', fontWeight: '600', overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: '90px', textOverflow: 'ellipsis' }}>{entry.name}</span>
                                        </div>
                                        <span style={{ fontWeight: '700', color: '#fff' }}>{cur} {entry.value.toLocaleString()}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default ProfitReports;
