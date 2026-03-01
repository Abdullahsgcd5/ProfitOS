import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    TrendingUp,
    TrendingDown,
    DollarSign,
    ShoppingBag,
    Wallet,
    AlertCircle,
    Clock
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
import { useAuth } from '../AuthContext';

const data = [
    { name: 'Jan', sales: 4000 },
    { name: 'Feb', sales: 3000 },
    { name: 'Mar', sales: 5000 },
    { name: 'Apr', sales: 4500 },
    { name: 'May', sales: 6000 },
    { name: 'Jun', sales: 5500 },
    { name: 'Jul', sales: 7000 },
];

const KPICard = ({ title, amount, icon, trend, trendValue, colorClass }) => (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{
                width: '40px',
                height: '40px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: `var(--color - ${colorClass})`,
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: 0.9
            }}>
                {icon}
            </div>
            <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
                color: trend === 'up' ? 'var(--color-success)' : 'var(--color-danger)',
                fontSize: '0.875rem',
                fontWeight: '600',
                backgroundColor: trend === 'up' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                padding: '0.25rem 0.5rem',
                borderRadius: 'var(--radius-full)'
            }}>
                {trend === 'up' ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                {trendValue}
            </div>
        </div>

        <div>
            <h3 style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.25rem' }}>
                {title}
            </h3>
            <p style={{ fontSize: '1.5rem', fontWeight: '700', color: 'var(--color-text)' }}>
                Rs {amount.toLocaleString()}
            </p>
        </div>
    </div>
);

const Dashboard = () => {
    const navigate = useNavigate();
    const { businessId } = useAuth();
    const [metrics, setMetrics] = useState({
        totalSales: 0,
        totalProfit: 0,
        totalExpenses: 0,
        loanBalance: 0
    });
    const [lowStockProducts, setLowStockProducts] = useState([]);
    const [recentActivities, setRecentActivities] = useState([]);
    const [salesData, setSalesData] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (businessId) {
            fetchDashboardData();
        }
    }, [businessId]);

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

            // Calculate KPIs
            const totalSales = sales.reduce((sum, sale) => sum + (sale.total_amount || 0), 0);
            const totalExpenses = expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
            const loanBalance = loans.reduce((sum, loan) => sum + ((loan.total_amount || 0) - (loan.paid_amount || 0)), 0);

            let totalCogs = 0;
            sales.forEach(sale => {
                if (sale.items) {
                    try {
                        const items = JSON.parse(sale.items);
                        items.forEach(item => {
                            totalCogs += (item.purchase_price || 0) * (item.qty || 0);
                        });
                    } catch (e) { }
                }
            });

            const totalProfit = totalSales - totalCogs - totalExpenses;

            setMetrics({ totalSales, totalProfit, totalExpenses, loanBalance });

            // Low Stock
            const lowStock = products.filter(p => p.stock <= 5).slice(0, 5);
            setLowStockProducts(lowStock);

            // Chart Data
            const mockChart = [
                { name: 'Jan', sales: totalSales * 0.1 || 4000 },
                { name: 'Feb', sales: totalSales * 0.2 || 3000 },
                { name: 'Mar', sales: totalSales * 0.4 || 5000 },
                { name: 'Apr', sales: totalSales * 0.3 || 4500 }
            ];
            setSalesData(mockChart);

            // Recent Activities
            const activities = [];
            sales.forEach(s => {
                if (s.created_at) {
                    activities.push({ text: `Sale: Rs ${s.total_amount?.toLocaleString()}`, date: new Date(s.created_at), type: 'sale' });
                }
            });
            expenses.forEach(e => {
                if (e.date) {
                    activities.push({ text: `Expense: ${e.title}`, date: new Date(e.date), type: 'expense' });
                }
            });
            // Sort by Date Descending
            activities.sort((a, b) => b.date - a.date);
            const formattedActivities = activities.slice(0, 5).map(a => ({
                text: a.text,
                time: a.date.toLocaleDateString(),
                type: a.type
            }));

            setRecentActivities(formattedActivities);


        } catch (error) {
            console.error("Dashboard data fetch error:", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading Dashboard Metrics...</div>;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Dashboard Overview</h1>
                <div style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
                    Live Data from Secure Cloud
                </div>
            </div>

            {/* KPI Cards Row */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: '1.5rem'
            }}>
                <KPICard
                    title="Total Sales"
                    amount={metrics.totalSales}
                    icon={<ShoppingBag size={20} />}
                    trend="up"
                    trendValue="Live"
                    colorClass="primary"
                />
                <KPICard
                    title="Estimated Profit"
                    amount={metrics.totalProfit}
                    icon={<DollarSign size={20} />}
                    trend={metrics.totalProfit >= 0 ? "up" : "down"}
                    trendValue="Live"
                    colorClass={metrics.totalProfit >= 0 ? "success" : "danger"}
                />
                <KPICard
                    title="Expenses"
                    amount={metrics.totalExpenses}
                    icon={<Wallet size={20} />}
                    trend="down"
                    trendValue="Live"
                    colorClass="danger"
                />
                <KPICard
                    title="Outstanding Loans"
                    amount={metrics.loanBalance}
                    icon={<AlertCircle size={20} />}
                    trend="up"
                    trendValue="Live"
                    colorClass="warning"
                />
            </div>

            {/* Second Row */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: window.innerWidth < 1024 ? '1fr' : '2fr 1fr',
                gap: '1.5rem'
            }}>
                {/* Sales Graph */}
                <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
                    <h2 style={{ fontSize: '1.125rem', marginBottom: '1.5rem' }}>Monthly Sales Trend</h2>
                    <div style={{ height: '300px', width: '100%' }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={salesData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--color-text-muted)' }} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--color-text-muted)' }} dx={-10} />
                                <Tooltip
                                    contentStyle={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)', borderRadius: 'var(--radius-sm)', color: 'var(--color-text)' }}
                                    itemStyle={{ color: 'var(--color-primary)' }}
                                />
                                <Area type="monotone" dataKey="sales" stroke="var(--color-primary)" strokeWidth={3} fillOpacity={1} fill="url(#colorSales)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Right Column: Alerts & Activities */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

                    {/* Low Stock Alert */}
                    <div className="card" style={{ backgroundColor: 'rgba(245, 158, 11, 0.05)', borderColor: 'rgba(245, 158, 11, 0.2)' }}>
                        <h2 style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-warning)', marginBottom: '1rem' }}>
                            <AlertCircle size={18} />
                            Low Stock Alerts
                        </h2>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            {lowStockProducts.length > 0 ? lowStockProducts.map((item, idx) => (
                                <div key={item.id || idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.5rem', borderBottom: idx !== lowStockProducts.length - 1 ? '1px dashed var(--color-border)' : 'none' }}>
                                    <span style={{ fontSize: '0.875rem' }}>{item.name}</span>
                                    <span style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--color-danger)', backgroundColor: 'rgba(239, 68, 68, 0.1)', padding: '0.125rem 0.375rem', borderRadius: '4px' }}>
                                        {item.stock} left
                                    </span>
                                </div>
                            )) : (
                                <div style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>All products are sufficiently stocked.</div>
                            )}
                        </div>
                        <button
                            onClick={() => navigate('/inventory')}
                            style={{ width: '100%', marginTop: '1rem', padding: '0.5rem', background: 'none', border: '1px solid var(--color-warning)', color: 'var(--color-warning)', borderRadius: 'var(--radius-sm)', fontSize: '0.875rem', cursor: 'pointer' }}>
                            View All
                        </button>
                    </div>

                    {/* Recent Activities */}
                    <div className="card">
                        <h2 style={{ fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                            <Clock size={18} color="var(--color-text-muted)" />
                            Recent Activities
                        </h2>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {recentActivities.length > 0 ? recentActivities.map((activity, idx) => (
                                <div key={idx} style={{ display: 'flex', gap: '0.75rem' }}>
                                    <div style={{
                                        width: '8px',
                                        height: '8px',
                                        borderRadius: '50%',
                                        backgroundColor: activity.type === 'sale' ? 'var(--color-primary)' : activity.type === 'inventory' ? 'var(--color-info)' : 'var(--color-warning)',
                                        marginTop: '6px'
                                    }}></div>
                                    <div>
                                        <p style={{ fontSize: '0.875rem', margin: 0 }}>{activity.text}</p>
                                        <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', margin: 0 }}>{activity.time}</p>
                                    </div>
                                </div>
                            )) : (
                                <div style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>No recent activities.</div>
                            )}
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default Dashboard;
