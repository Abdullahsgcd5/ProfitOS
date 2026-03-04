import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    TrendingUp,
    TrendingDown,
    DollarSign,
    ShoppingBag,
    Wallet,
    AlertCircle,
    Clock,
    Users,
    ArrowUpRight,
    MoreHorizontal,
    Download,
    Calendar,
    ChevronDown,
    Plus,
    Zap,
    Activity
} from 'lucide-react';
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer
} from 'recharts';
import { salesService } from '../services/salesService';
import { expenseService } from '../services/expenseService';
import { loanService } from '../services/loanService';
import { inventoryService } from '../services/inventoryService';
import { aiService } from '../services/aiService';
import { useAuth } from '../AuthContext';
import { useTranslation } from 'react-i18next';

const KPICard = ({ title, amount, icon, trend, trendValue, isCurrency = true, accentColor = '#bdf44a' }) => (
    <div style={{
        background: `linear-gradient(145deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.01) 100%)`,
        border: `1px solid ${accentColor}18`,
        borderRadius: '18px',
        padding: '1rem 1.1rem 0.9rem',
        position: 'relative', overflow: 'hidden',
        display: 'flex', flexDirection: 'column', gap: '0.6rem',
        boxShadow: `0 4px 24px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.04)`
    }}>
        {/* Corner glow */}
        <div style={{ position: 'absolute', top: 0, right: 0, width: '100px', height: '100px', background: `radial-gradient(circle at top right, ${accentColor}15, transparent 65%)`, pointerEvents: 'none' }} />
        {/* Bottom accent bar */}
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '2px', background: `linear-gradient(90deg, ${accentColor}60, transparent)` }} />

        {/* Top row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.62rem', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.9px', lineHeight: 1.2 }}>{title}</span>
            <div style={{
                width: '32px', height: '32px', borderRadius: '9px',
                background: `linear-gradient(135deg, ${accentColor}35, ${accentColor}12)`,
                border: `1px solid ${accentColor}30`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: accentColor, flexShrink: 0,
                boxShadow: `0 0 12px ${accentColor}20`
            }}>
                {icon}
            </div>
        </div>

        {/* Value */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
            <span style={{ fontSize: '1.55rem', fontWeight: '900', color: accentColor === '#4ade80' ? '#4ade80' : '#fff', letterSpacing: '-0.04em', lineHeight: 1 }}>
                {isCurrency ? 'Rs ' : ''}{typeof amount === 'number' ? amount.toLocaleString() : amount}
            </span>
            <div style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.2rem', width: 'fit-content',
                color: trend === 'up' ? '#4ade80' : '#f87171',
                fontSize: '0.65rem', fontWeight: '800',
                padding: '2px 7px',
                backgroundColor: trend === 'up' ? 'rgba(74,222,128,0.12)' : 'rgba(248,113,113,0.12)',
                border: trend === 'up' ? '1px solid rgba(74,222,128,0.2)' : '1px solid rgba(248,113,113,0.2)',
                borderRadius: '6px'
            }}>
                {trend === 'up' ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                {trendValue}
            </div>
        </div>
    </div>
);


const Dashboard = () => {
    const navigate = useNavigate();
    const { businessId } = useAuth();
    const { t } = useTranslation();
    const [metrics, setMetrics] = useState({
        totalSales: 0,
        totalProfit: 0,
        totalExpenses: 0,
        loanBalance: 0,
        orderCount: 0
    });
    const [lowStockProducts, setLowStockProducts] = useState([]);
    const [recentActivities, setRecentActivities] = useState([]);
    const [salesData, setSalesData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [timeRange, setTimeRange] = useState('7d');
    const [showRangePicker, setShowRangePicker] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);
    const rangePickerRef = useRef(null);

    useEffect(() => {
        const onResize = () => setIsMobile(window.innerWidth < 1024);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    useEffect(() => {
        if (businessId) {
            fetchDashboardData();
        }
    }, [businessId, timeRange]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (rangePickerRef.current && !rangePickerRef.current.contains(event.target)) {
                setShowRangePicker(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const fetchDashboardData = async () => {
        if (!businessId) return;
        setLoading(true);
        try {
            const [sales, expenses, loans, products] = await Promise.all([
                salesService.getSales(businessId),
                expenseService.getExpenses(businessId),
                loanService.getLoans(businessId),
                inventoryService.getProducts(businessId)
            ]);

            // Date filtering setup
            const now = new Date();
            const filterDate = new Date();
            if (timeRange === '7d') filterDate.setDate(now.getDate() - 7);
            else if (timeRange === '30d') filterDate.setDate(now.getDate() - 30);
            else filterDate.setFullYear(2000); // "All" effectively

            // Filter data by current timeRange
            const filteredSales = sales.filter(s => new Date(s.created_at) >= filterDate);
            const filteredExpenses = expenses.filter(e => new Date(e.created_at || e.date) >= filterDate);

            // Calculate Metrics
            const totalSales = filteredSales.reduce((sum, sale) => sum + (sale.total_amount || 0), 0);
            const totalExpenses = filteredExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
            const loanBalance = loans.reduce((sum, loan) => sum + ((loan.total_amount || 0) - (loan.paid_amount || 0)), 0);

            let totalCogs = 0;
            filteredSales.forEach(sale => {
                if (sale.items) {
                    try {
                        const items = typeof sale.items === 'string' ? JSON.parse(sale.items) : sale.items;
                        items.forEach(item => {
                            totalCogs += (item.purchase_price || 0) * (item.qty || 0);
                        });
                    } catch (e) { }
                }
            });

            const totalProfit = totalSales - totalCogs - totalExpenses;
            setMetrics({
                totalSales,
                totalProfit,
                totalExpenses,
                loanBalance,
                orderCount: filteredSales.length
            });

            const lowStock = products.filter(p => p.stock <= (p.min_stock_level || 5)).slice(0, 4);
            setLowStockProducts(lowStock);

            // Generate Chart Data (Last 7 Days by Default or 30 Days)
            const chartPoints = [];
            const daysToGenerate = timeRange === 'all' ? 30 : (timeRange === '30d' ? 30 : 7);

            for (let i = daysToGenerate - 1; i >= 0; i--) {
                const date = new Date();
                date.setDate(now.getDate() - i);
                const dayLabel = date.toLocaleDateString(undefined, { weekday: 'short' });
                const daySales = filteredSales
                    .filter(s => new Date(s.created_at).toDateString() === date.toDateString())
                    .reduce((sum, s) => sum + (s.total_amount || 0), 0);

                chartPoints.push({ name: dayLabel, sales: daySales });
            }
            setSalesData(chartPoints);

            const activities = filteredSales.slice(0, 5).map(s => ({
                text: `Sale: Rs ${s.total_amount?.toLocaleString()}`,
                time: new Date(s.created_at).toLocaleDateString(),
                type: 'sale'
            }));
            setRecentActivities(activities);

            // Generate AI Forecast
            const forecast = aiService.forecastRevenue(sales, 14);
            // Label Forecast points to distinguish them
            const forecastPoints = forecast.map(f => ({
                name: f.name,
                predicted: f.predictedSales,
                isForecast: true
            }));

            // Merge historical and forecast for the chart
            // We only show forecast if timeRange is not 'all' or '30d' to keep it clean, or always
            setSalesData([...chartPoints, ...forecastPoints]);

        } catch (error) {
            console.error("Dashboard error:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleExport = () => {
        setIsExporting(true);
        try {
            // Helper to escape CSV values
            const escape = (val) => `"${String(val).replace(/"/g, '""')}"`;

            // Prepare CSV Content
            let csv = "Category,Metric,Value\n";
            csv += `KPI,Total Revenue,Rs ${metrics.totalSales}\n`;
            csv += `KPI,Net Profit,Rs ${metrics.totalProfit}\n`;
            csv += `KPI,Expenses,Rs ${metrics.totalExpenses}\n`;
            csv += `KPI,Loan Balance,Rs ${metrics.loanBalance}\n`;
            csv += `KPI,Orders Processed,${metrics.orderCount}\n\n`;

            csv += "Recent Activities\n";
            csv += "Time,Description\n";
            recentActivities.forEach(act => {
                csv += `${escape(act.time)},${escape(act.text)}\n`;
            });

            // Trigger Download
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement("a");
            const url = URL.createObjectURL(blob);
            link.setAttribute("href", url);
            link.setAttribute("download", `ProfitOS_Report_${timeRange}_${new Date().toISOString().split('T')[0]}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            // Success feedback (demo toast would go here)
        } catch (error) {
            console.error("Export failed:", error);
            alert("Export failed. Please try again.");
        } finally {
            setTimeout(() => setIsExporting(false), 1000);
        }
    };

    if (loading) return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1rem' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'linear-gradient(135deg, #bdf44a, #4ade80)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 30px rgba(163,230,53,0.4)', animation: 'pulse 1.5s infinite' }}>
                <span style={{ fontSize: '1.4rem' }}>⚡</span>
            </div>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', fontWeight: '600', margin: 0 }}>Loading Intelligence Engine...</p>
        </div>
    );

    const rangeLabels = {
        '7d': 'Last 7 Days',
        '30d': 'Last 30 Days',
        'all': 'All Time'
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', padding: '0.5rem 0 3rem 0' }}>

            {/* Premium Header */}
            <div style={{ background: 'linear-gradient(135deg, rgba(163,230,53,0.06) 0%, transparent 60%)', borderRadius: '20px', padding: '1.25rem 1.5rem', border: '1px solid rgba(163,230,53,0.08)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                    <div>
                        <h1 className="glow-text" style={{ fontSize: '1.4rem', fontWeight: '900', margin: '0 0 0.25rem 0', letterSpacing: '-0.02em' }}>Performance Metrics</h1>
                        <p style={{ color: 'var(--color-text-muted)', margin: 0, fontSize: '0.78rem' }}>Real-time intelligence · {rangeLabels[timeRange]}</p>
                    </div>
                    <div style={{ display: 'flex', gap: '0.625rem', flexWrap: 'wrap' }}>
                        {/* Time Range Picker */}
                        <div style={{ position: 'relative' }} ref={rangePickerRef}>
                            <button
                                className="btn"
                                onClick={() => setShowRangePicker(!showRangePicker)}
                                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--color-border)', fontSize: '0.8rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.875rem' }}
                            >
                                <Calendar size={14} color="var(--color-primary)" />
                                {rangeLabels[timeRange]}
                                <ChevronDown size={12} style={{ transform: showRangePicker ? 'rotate(180deg)' : 'none', transition: '0.2s' }} />
                            </button>
                            {showRangePicker && (
                                <div className="card animate-fade-in" style={{ position: 'absolute', top: '100%', right: 0, marginTop: '0.5rem', width: '140px', zIndex: 100, padding: '0.5rem', backgroundColor: '#11151c', border: '1px solid var(--color-border)', boxShadow: '0 10px 30px rgba(0,0,0,0.5)', borderRadius: '12px' }}>
                                    {Object.entries(rangeLabels).map(([key, label]) => (
                                        <button key={key} onClick={() => { setTimeRange(key); setShowRangePicker(false); }} style={{ width: '100%', padding: '0.6rem 0.75rem', textAlign: 'left', background: timeRange === key ? 'rgba(189,244,74,0.1)' : 'transparent', border: 'none', color: timeRange === key ? 'var(--color-primary)' : '#fff', borderRadius: '8px', fontSize: '0.8rem', fontWeight: '600', cursor: 'pointer' }}>
                                            {label}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                        <button className="btn btn-primary" onClick={handleExport} disabled={isExporting} style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 0.875rem' }}>
                            <Download size={15} />
                            {isExporting ? 'Exporting...' : 'Export'}
                        </button>
                    </div>
                </div>
            </div>

            {/* KPI Cards — always 2-column on mobile, 4-column on desktop */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.875rem' }}>
                <KPICard
                    title="Total Revenue"
                    amount={metrics.totalSales}
                    icon={<DollarSign size={16} />}
                    trend="up" trendValue="+12.5%"
                    accentColor="#bdf44a"
                />
                <KPICard
                    title="Orders Processed"
                    amount={metrics.orderCount}
                    icon={<ShoppingBag size={16} />}
                    trend="up" trendValue="+8.1%"
                    isCurrency={false}
                    accentColor="#60a5fa"
                />
                <KPICard
                    title="Operating Expenses"
                    amount={metrics.totalExpenses}
                    icon={<Wallet size={16} />}
                    trend="down" trendValue="-2.4%"
                    accentColor="#f87171"
                />
                <KPICard
                    title="Net Profit"
                    amount={metrics.totalProfit}
                    icon={<TrendingUp size={16} />}
                    trend={metrics.totalProfit >= 0 ? 'up' : 'down'}
                    trendValue="+5.2%"
                    accentColor="#4ade80"
                />
            </div>

            {/* Main Content Grid — stacks on mobile */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'minmax(0,1fr) 320px', gap: '1.5rem', alignItems: 'start' }}>
                    {/* Revenue Chart Section */}
                    <div className="card" style={{ padding: '1.25rem', minHeight: '280px', borderRadius: '20px', border: '1px solid rgba(163,230,53,0.1)' }}>
                        {/* Chart header */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                            <div>
                                <h2 style={{ fontSize: '0.95rem', fontWeight: '900', margin: 0, color: '#fff', letterSpacing: '-0.02em' }}>Revenue Forecasting</h2>
                                <p style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.35)', margin: '3px 0 0', fontWeight: '600' }}>{rangeLabels[timeRange]} · AI-powered trend</p>
                            </div>
                            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#bdf44a', boxShadow: '0 0 8px #bdf44a', animation: 'pulse 2s infinite' }} />
                                <span style={{ fontSize: '0.6rem', fontWeight: '700', color: '#bdf44a', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Live</span>
                            </div>
                        </div>

                        {/* Mini stat strip */}
                        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.875rem' }}>
                            {[
                                { label: 'Revenue', val: `Rs ${metrics.totalSales.toLocaleString()}`, color: '#bdf44a' },
                                { label: 'Expenses', val: `Rs ${metrics.totalExpenses.toLocaleString()}`, color: '#f87171' },
                                { label: 'Profit', val: `Rs ${metrics.totalProfit.toLocaleString()}`, color: '#4ade80' }
                            ].map(s => (
                                <div key={s.label} style={{ flex: 1, background: 'rgba(255,255,255,0.025)', border: `1px solid ${s.color}18`, borderRadius: '10px', padding: '0.4rem 0.5rem' }}>
                                    <div style={{ fontSize: '0.55rem', fontWeight: '700', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{s.label}</div>
                                    <div style={{ fontSize: '0.72rem', fontWeight: '900', color: s.color, marginTop: '1px' }}>{s.val}</div>
                                </div>
                            ))}
                        </div>

                        <div style={{ height: isMobile ? '220px' : '300px', width: '100%' }}>

                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={salesData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.2} />
                                            <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.03)" />
                                    <XAxis
                                        dataKey="name"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }}
                                        dy={10}
                                    />
                                    <YAxis
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }}
                                        tickFormatter={(val) => `Rs ${val >= 1000 ? (val / 1000).toFixed(1) + 'k' : val}`}
                                    />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: '#11151c',
                                            border: '1px solid var(--color-border)',
                                            borderRadius: '12px',
                                            fontSize: '0.8rem',
                                            boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
                                        }}
                                        itemStyle={{ fontWeight: '700' }}
                                        formatter={(value, name, props) => {
                                            const label = props.payload.isForecast ? 'Predicted Sales' : 'Actual Sales';
                                            return [`Rs ${value.toLocaleString()}`, label];
                                        }}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="sales"
                                        stroke="var(--color-primary)"
                                        strokeWidth={4}
                                        fillOpacity={1}
                                        fill="url(#revenueGradient)"
                                        className="glow-border"
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="predicted"
                                        stroke="rgba(189, 244, 74, 0.5)"
                                        strokeWidth={3}
                                        strokeDasharray="5 5"
                                        fill="transparent"
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Side Content: AI Alerts & Operations */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        {/* Low Stock AI Alert */}
                        <div className="card" style={{ padding: '1.25rem', backgroundColor: 'rgba(239, 68, 68, 0.05)', borderColor: 'rgba(239, 68, 68, 0.2)', boxShadow: '0 0 20px rgba(239, 68, 68, 0.1)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#ef4444', boxShadow: '0 0 10px #ef4444' }}></div>
                                    <h3 style={{ fontSize: '0.9rem', fontWeight: '700', margin: 0, color: '#ef4444' }}>Stock Depletion</h3>
                                </div>
                                <span style={{ fontSize: '0.65rem', fontWeight: '800', backgroundColor: 'rgba(239, 68, 68, 0.15)', color: '#ef4444', padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase' }}>
                                    Urgent
                                </span>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                {lowStockProducts.length > 0 ? lowStockProducts.map((p, i) => (
                                    <div key={p.id || i} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                        <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: 'rgba(239, 68, 68, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <AlertCircle size={18} color="#ef4444" />
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                                <span style={{ fontSize: '0.85rem', fontWeight: '600', color: '#fff' }}>{p.name}</span>
                                                <span style={{ fontSize: '0.75rem', color: '#ef4444', fontWeight: '700' }}>{p.stock} left</span>
                                            </div>
                                            <div style={{ height: '4px', width: '100%', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden' }}>
                                                <div style={{ height: '100%', width: `${Math.min((p.stock / 5) * 100, 100)}%`, backgroundColor: '#ef4444' }}></div>
                                            </div>
                                        </div>
                                    </div>
                                )) : (
                                    <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', textAlign: 'center', margin: '1rem 0' }}>Initial stock levels optimal.</p>
                                )}
                            </div>

                            <button
                                className="btn"
                                onClick={() => navigate('/inventory')}
                                style={{ width: '100%', marginTop: '1.5rem', padding: '0.65rem', fontSize: '0.8rem', fontWeight: '800', background: 'linear-gradient(135deg, #ef4444, #dc2626)', color: '#fff', border: 'none', borderRadius: '12px', letterSpacing: '-0.01em', boxShadow: '0 4px 16px rgba(239,68,68,0.35)', cursor: 'pointer' }}>
                                🔄 Restock All Items
                            </button>
                        </div>

                        {/* Operational Activity */}
                        <div className="card" style={{ padding: '1.25rem', borderRadius: '20px', border: '1px solid rgba(163,230,53,0.08)' }}>
                            <h3 style={{ fontSize: '0.85rem', fontWeight: '800', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#fff' }}>
                                <div style={{ width: '26px', height: '26px', borderRadius: '8px', background: 'rgba(163,230,53,0.1)', border: '1px solid rgba(163,230,53,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Activity size={14} color="#bdf44a" />
                                </div>
                                Activity Stream
                            </h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                {recentActivities.length > 0 ? recentActivities.map((act, i) => (
                                    <div key={i} style={{ display: 'flex', gap: '0.75rem', position: 'relative' }}>
                                        {i !== recentActivities.length - 1 && (
                                            <div style={{ position: 'absolute', left: '11px', top: '24px', bottom: '-12px', width: '1px', background: 'linear-gradient(to bottom, rgba(163,230,53,0.15), transparent)' }} />
                                        )}
                                        <div style={{ width: '24px', height: '24px', borderRadius: '50%', backgroundColor: act.type === 'sale' ? 'rgba(163,230,53,0.12)' : 'rgba(255,255,255,0.05)', border: act.type === 'sale' ? '1px solid rgba(163,230,53,0.2)' : '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1, flexShrink: 0 }}>
                                            <div style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: act.type === 'sale' ? '#bdf44a' : 'rgba(255,255,255,0.2)', boxShadow: act.type === 'sale' ? '0 0 6px rgba(163,230,53,0.5)' : 'none' }} />
                                        </div>
                                        <div style={{ paddingBottom: i !== recentActivities.length - 1 ? '0.75rem' : 0 }}>
                                            <p style={{ margin: 0, fontSize: '0.78rem', fontWeight: '700', color: '#fff' }}>{act.text}</p>
                                            <p style={{ margin: '2px 0 0', fontSize: '0.65rem', color: 'rgba(255,255,255,0.35)', fontWeight: '600' }}>{act.time}</p>
                                        </div>
                                    </div>
                                )) : (
                                    <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', textAlign: 'center', margin: '1rem 0' }}>No recent activities detected.</p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
