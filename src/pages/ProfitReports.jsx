import React, { useState, useEffect } from 'react';
import { Download, ArrowUpRight, ArrowDownRight, DollarSign } from 'lucide-react';
import {
    LineChart,
    Line,
    PieChart,
    Pie,
    Cell,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer
} from 'recharts';
import { salesService } from '../services/salesService';
import { expenseService } from '../services/expenseService';
import { pdfService } from '../services/pdfService';
import { useAuth } from '../AuthContext';

const ProfitReports = () => {
    const { businessId } = useAuth();
    const [activeTab, setActiveTab] = useState('monthly');
    const [loading, setLoading] = useState(true);

    const [metricData, setMetricData] = useState({
        revenue: 0,
        cogs: 0,
        grossProfit: 0,
        expenses: 0,
        netProfit: 0
    });
    const [trendData, setTrendData] = useState([]);
    const [expenseData, setExpenseData] = useState([]);

    useEffect(() => {
        if (businessId) {
            fetchReportData();
        }
    }, [businessId]);

    const fetchReportData = async () => {
        if (!businessId) return;
        setLoading(true);
        try {
            const [sales, expenses] = await Promise.all([
                salesService.getSales(businessId),
                expenseService.getExpenses(businessId)
            ]);

            // 1. Calculate main metrics
            const revenue = sales.reduce((sum, sale) => sum + (sale.total_amount || 0), 0);
            const totalExpenses = expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);

            let totalCogs = 0;
            sales.forEach(sale => {
                if (sale.items) {
                    try {
                        const items = JSON.parse(sale.items);
                        items.forEach(item => {
                            totalCogs += (item.purchase_price || 0) * (item.qty || 0);
                        });
                    } catch (e) {
                        console.error('Failed to parse sale items for COGS', e);
                    }
                }
            });

            const grossProfit = revenue - totalCogs;
            const netProfit = grossProfit - totalExpenses;

            setMetricData({ revenue, cogs: totalCogs, grossProfit, expenses: totalExpenses, netProfit });

            // 2. Calculate Expense Breakdown Pie Chart
            const expenseMap = {};
            expenses.forEach(exp => {
                const cat = exp.category || 'Other';
                expenseMap[cat] = (expenseMap[cat] || 0) + exp.amount;
            });
            const pieData = Object.keys(expenseMap).map(key => ({
                name: key,
                value: expenseMap[key]
            })).sort((a, b) => b.value - a.value); // Sort biggest first

            setExpenseData(pieData.length > 0 ? pieData : [{ name: 'No Expenses', value: 1 }]);

            // 3. Calculate Profit Trend (Group by Month)
            // For MVP, we'll just parse the month from created_at/date and group
            const monthlyData = {};
            const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

            // Initialize last 6 months
            const currentMonth = new Date().getMonth();
            for (let i = 5; i >= 0; i--) {
                let m = (currentMonth - i + 12) % 12;
                monthlyData[monthNames[m]] = { revenue: 0, expense: 0 };
            }

            sales.forEach(sale => {
                if (!sale.created_at) return;
                const date = new Date(sale.created_at);
                const mName = monthNames[date.getMonth()];
                if (monthlyData[mName]) {
                    monthlyData[mName].revenue += (sale.total_amount || 0);
                }
            });

            expenses.forEach(exp => {
                if (!exp.date) return;
                const date = new Date(exp.date);
                const mName = monthNames[date.getMonth()];
                if (monthlyData[mName]) {
                    monthlyData[mName].expense += (exp.amount || 0);
                }
            });

            const computedTrend = Object.keys(monthlyData).map(month => ({
                name: month,
                profit: monthlyData[month].revenue - monthlyData[month].expense // Simplified trend line
            }));

            setTrendData(computedTrend);

        } catch (error) {
            console.error("Failed to fetch report data", error);
        } finally {
            setLoading(false);
        }
    };

    const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6'];

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '2rem' }}>

            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Profit & Reports</h1>

                <div style={{ display: 'flex', gap: '1rem' }}>
                    <div style={{ display: 'flex', backgroundColor: 'var(--color-bg)', padding: '0.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
                        {['daily', 'monthly', 'yearly'].map((tab) => (
                            <button
                                key={tab}
                                style={{
                                    padding: '0.5rem 1rem',
                                    borderRadius: 'var(--radius-sm)',
                                    border: 'none',
                                    backgroundColor: activeTab === tab ? 'var(--color-surface)' : 'transparent',
                                    color: activeTab === tab ? 'var(--color-primary)' : 'var(--color-text-muted)',
                                    fontWeight: activeTab === tab ? '600' : '500',
                                    boxShadow: activeTab === tab ? 'var(--shadow-sm)' : 'none',
                                    textTransform: 'capitalize',
                                    transition: 'var(--transition)'
                                }}
                                onClick={() => setActiveTab(tab)}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>

                    <button className="btn btn-secondary" onClick={() => {
                        const reportData = {
                            revenue: metricData.revenue,
                            cogs: metricData.cogs,
                            grossProfit: metricData.grossProfit,
                            expenses: metricData.expenses,
                            netProfit: metricData.netProfit,
                            expenseBreakdown: expenseData
                        };
                        pdfService.generateFinancialReport(reportData, 'ProfitOS Account');
                    }}>
                        <Download size={18} /> Export PDF
                    </button>
                </div>
            </div>

            {loading ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                    Calculating Reports...
                </div>
            ) : (
                <>

                    {/* Main Metrics */}
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: '1.5rem'
                    }}>
                        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', borderTop: '4px solid var(--color-info)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--color-text-muted)', fontWeight: '500' }}>Total Revenue</span>
                                <ArrowUpRight size={20} color="var(--color-info)" />
                            </div>
                            <div style={{ fontSize: '1.75rem', fontWeight: '700' }}>Rs {metricData.revenue.toLocaleString()}</div>
                        </div>

                        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', borderTop: '4px solid var(--color-warning)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--color-text-muted)', fontWeight: '500' }}>COGS (Cost of Goods)</span>
                                <ArrowDownRight size={20} color="var(--color-warning)" />
                            </div>
                            <div style={{ fontSize: '1.75rem', fontWeight: '700' }}>Rs {metricData.cogs.toLocaleString()}</div>
                        </div>

                        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', borderTop: '4px solid var(--color-danger)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--color-text-muted)', fontWeight: '500' }}>Total Expenses</span>
                                <ArrowDownRight size={20} color="var(--color-danger)" />
                            </div>
                            <div style={{ fontSize: '1.75rem', fontWeight: '700' }}>Rs {metricData.expenses.toLocaleString()}</div>
                        </div>

                        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', borderTop: '4px solid var(--color-success)', backgroundColor: 'rgba(16, 185, 129, 0.05)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--color-success)', fontWeight: '700' }}>Net Profit</span>
                                <DollarSign size={20} color="var(--color-success)" />
                            </div>
                            <div style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--color-success)' }}>Rs {metricData.netProfit.toLocaleString()}</div>
                        </div>
                    </div>

                    {/* Graphs Row */}
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: window.innerWidth < 1024 ? '1fr' : '2fr 1fr',
                        gap: '1.5rem'
                    }}>

                        {/* Line Chart */}
                        <div className="card">
                            <h2 style={{ fontSize: '1.125rem', marginBottom: '1.5rem' }}>Profit Trend</h2>
                            <div style={{ height: '350px', width: '100%' }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={trendData} margin={{ top: 10, right: 30, left: 20, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--color-text-muted)' }} dy={10} />
                                        <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--color-text-muted)' }} dx={-10} />
                                        <Tooltip
                                            contentStyle={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)', borderRadius: 'var(--radius-sm)' }}
                                            itemStyle={{ color: 'var(--color-primary)' }}
                                        />
                                        <Legend iconType="circle" />
                                        <Line type="monotone" dataKey="profit" name="Net Profit" stroke="var(--color-primary)" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* Pie Chart */}
                        <div className="card">
                            <h2 style={{ fontSize: '1.125rem', marginBottom: '1.5rem' }}>Expense Breakdown</h2>
                            <div style={{ height: '300px', width: '100%' }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={expenseData}
                                            cx="50%"
                                            cy="45%"
                                            innerRadius={60}
                                            outerRadius={100}
                                            paddingAngle={5}
                                            dataKey="value"
                                        >
                                            {expenseData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            contentStyle={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)', borderRadius: 'var(--radius-sm)' }}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1rem' }}>
                                {expenseData.map((entry, index) => (
                                    <div key={index} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.875rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: COLORS[index % COLORS.length] }}></div>
                                            <span style={{ color: 'var(--color-text-muted)' }}>{entry.name}</span>
                                        </div>
                                        <span style={{ fontWeight: '500' }}>Rs {entry.value.toLocaleString()}</span>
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
