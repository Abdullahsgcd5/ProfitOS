import React, { useState, useEffect } from 'react';
import { Clock, LogIn, LogOut, Calendar, User, MapPin, Zap, CheckCircle, AlertCircle, Timer, FileText } from 'lucide-react';
import { hrService } from '../services/hrService';
import { useAuth } from '../AuthContext';

/* ── Live clock ── */
const useLiveClock = () => {
    const [now, setNow] = useState(new Date());
    useEffect(() => {
        const t = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(t);
    }, []);
    return now;
};

/* ── Duration since a timestamp ── */
const useLiveDuration = (start) => {
    const [dur, setDur] = useState('');
    useEffect(() => {
        if (!start) { setDur(''); return; }
        const tick = () => {
            const diff = Date.now() - new Date(start).getTime();
            const h = Math.floor(diff / 3600000);
            const m = Math.floor((diff % 3600000) / 60000);
            const s = Math.floor((diff % 60000) / 1000);
            setDur(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`);
        };
        tick();
        const t = setInterval(tick, 1000);
        return () => clearInterval(t);
    }, [start]);
    return dur;
};

const formatTime = (iso) => {
    if (!iso) return '--:--';
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const calcDuration = (start, end) => {
    if (!start || !end) return '—';
    const diff = new Date(end) - new Date(start);
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    return `${h}h ${m}m`;
};

const StatusBadge = ({ status }) => {
    const styles = {
        Present: { bg: 'rgba(74,222,128,0.12)', border: 'rgba(74,222,128,0.25)', color: '#4ade80' },
        Late: { bg: 'rgba(251,191,36,0.12)', border: 'rgba(251,191,36,0.25)', color: '#fbbf24' },
        Absent: { bg: 'rgba(248,113,113,0.12)', border: 'rgba(248,113,113,0.25)', color: '#f87171' },
    };
    const s = styles[status] || styles.Absent;
    return (
        <span style={{ padding: '0.15rem 0.55rem', borderRadius: '8px', fontSize: '0.62rem', fontWeight: '800', background: s.bg, border: `1px solid ${s.border}`, color: s.color, whiteSpace: 'nowrap' }}>{status}</span>
    );
};

const Attendance = () => {
    const { user, userData, businessId, userRole } = useAuth();
    const userId = userData?.id || user?.id; // Fallback to user.id if userData isn't loaded yet
    const now = useLiveClock();
    const [currentSession, setCurrentSession] = useState(null);
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [clocking, setClocking] = useState(false);
    const [notes, setNotes] = useState('');
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
    const liveDuration = useLiveDuration(currentSession?.check_in);

    useEffect(() => {
        const onResize = () => setIsMobile(window.innerWidth < 768);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    useEffect(() => {
        if (userId && businessId) fetchInitialData();
    }, [userId, businessId]);

    const fetchInitialData = async () => {
        setLoading(true);
        try {
            const activeSession = await hrService.getCurrentAttendance(userId);
            setCurrentSession(activeSession);
            const attendanceLogs = await hrService.getAttendanceLogs(businessId, userRole === 'staff' ? { userId } : {});
            setLogs(attendanceLogs);
        } catch (error) {
            console.error('Failed to fetch attendance data', error);
        } finally {
            setLoading(false);
        }
    };

    const handleClockIn = async () => {
        setClocking(true);
        try {
            const n = new Date();
            const status = n.getHours() > 9 || (n.getHours() === 9 && n.getMinutes() > 15) ? 'Late' : 'Present';
            const session = await hrService.clockIn(userId, businessId, notes, status);
            setCurrentSession(session);
            setNotes('');
            fetchInitialData();
        } catch (error) {
            console.error('Clock in failed', error);
            alert(`Clock in failed: ${error?.message || JSON.stringify(error)}`);
        } finally {
            setClocking(false);
        }
    };

    const handleClockOut = async () => {
        if (!currentSession) return;
        setClocking(true);
        try {
            await hrService.clockOut(currentSession.id, notes);
            setCurrentSession(null);
            setNotes('');
            fetchInitialData();
        } catch (error) {
            console.error('Clock out failed', error);
            alert('Clock out failed');
        } finally {
            setClocking(false);
        }
    };

    const daysPresent = logs.filter(l => l.user_id === userId && l.status === 'Present').length;
    const lateCount = logs.filter(l => l.user_id === userId && l.status === 'Late').length;
    const totalHours = logs.filter(l => l.user_id === userId && l.check_out)
        .reduce((acc, l) => acc + (new Date(l.check_out) - new Date(l.check_in)) / 3600000, 0);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '3rem' }}>
            <style>
                {`
                @keyframes pulse-green {
                    0% { box-shadow: 0 0 0 0 rgba(74,222,128,0.4), inset 0 0 20px rgba(74,222,128,0.2); }
                    70% { box-shadow: 0 0 0 25px rgba(74,222,128,0), inset 0 0 10px rgba(74,222,128,0); }
                    100% { box-shadow: 0 0 0 0 rgba(74,222,128,0), inset 0 0 20px rgba(74,222,128,0.2); }
                }
                @keyframes pulse-red {
                    0% { box-shadow: 0 0 0 0 rgba(248,113,113,0.4), inset 0 0 20px rgba(248,113,113,0.2); }
                    70% { box-shadow: 0 0 0 25px rgba(248,113,113,0), inset 0 0 10px rgba(248,113,113,0); }
                    100% { box-shadow: 0 0 0 0 rgba(248,113,113,0), inset 0 0 20px rgba(248,113,113,0.2); }
                }
                .clock-circle-active { animation: pulse-red 2.5s infinite; }
                .clock-circle-inactive { animation: pulse-green 2.5s infinite; }
                `}
            </style>

            {/* ── Premium Header ── */}
            <div style={{
                background: 'linear-gradient(135deg, rgba(74,222,128,0.07), rgba(163,230,53,0.03))',
                border: '1px solid rgba(74,222,128,0.12)', borderRadius: '20px',
                padding: '1rem 1.25rem',
                display: 'flex', alignItems: 'center', gap: '0.875rem'
            }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'linear-gradient(135deg, #4ade80, #22c55e)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 16px rgba(74,222,128,0.3)', flexShrink: 0 }}>
                    <Clock size={18} color="#000" strokeWidth={2.5} />
                </div>
                <div style={{ flex: 1 }}>
                    <h1 style={{ fontSize: '1.1rem', fontWeight: '900', margin: 0, color: '#fff', letterSpacing: '-0.02em' }}>Attendance Tracking</h1>
                    <p style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', margin: 0, fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Clock In · History · Reports</p>
                </div>
                {/* Live time */}
                <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1rem', fontWeight: '900', color: '#4ade80', letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' }}>
                        {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </div>
                    <div style={{ fontSize: '0.62rem', color: 'rgba(255,255,255,0.3)', fontWeight: '600' }}>
                        {now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
                    </div>
                </div>
            </div>

            {/* ── KPI Stats ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.6rem' }}>
                {[
                    { label: 'Days Present', val: daysPresent, color: '#4ade80', bg: 'rgba(74,222,128,0.08)', border: 'rgba(74,222,128,0.15)', icon: <CheckCircle size={15} /> },
                    { label: 'Late Arrivals', val: lateCount, color: '#fbbf24', bg: 'rgba(251,191,36,0.08)', border: 'rgba(251,191,36,0.15)', icon: <AlertCircle size={15} /> },
                    { label: 'Total Hours', val: totalHours.toFixed(1) + 'h', color: '#60a5fa', bg: 'rgba(96,165,250,0.08)', border: 'rgba(96,165,250,0.15)', icon: <Timer size={15} /> },
                ].map(k => (
                    <div key={k.label} style={{ background: k.bg, border: `1px solid ${k.border}`, borderRadius: '16px', padding: '0.75rem 0.875rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: k.color, marginBottom: '0.35rem' }}>{k.icon}<span style={{ fontSize: '0.58rem', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{k.label}</span></div>
                        <div style={{ fontSize: '1.3rem', fontWeight: '900', color: k.color, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' }}>{k.val}</div>
                    </div>
                ))}
            </div>

            {/* ── Main layout ── */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 2fr', gap: '1.25rem' }}>

                {/* ── Clock In/Out Panel ── */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>

                    {/* Big Clock Card */}
                    <div style={{
                        background: currentSession ? 'linear-gradient(145deg, rgba(248,113,113,0.05), rgba(248,113,113,0.01))' : 'linear-gradient(145deg, rgba(74,222,128,0.05), rgba(74,222,128,0.01))',
                        border: `1px solid ${currentSession ? 'rgba(248,113,113,0.15)' : 'rgba(74,222,128,0.15)'}`,
                        borderRadius: '24px', padding: '2rem 1.5rem', textAlign: 'center', position: 'relative', overflow: 'hidden'
                    }}>
                        {/* Glow bg mesh */}
                        <div style={{ position: 'absolute', top: '0%', left: '0%', width: '100%', height: '100%', background: currentSession ? 'radial-gradient(circle at 50% 30%, rgba(248,113,113,0.1) 0%, transparent 60%)' : 'radial-gradient(circle at 50% 30%, rgba(74,222,128,0.1) 0%, transparent 60%)', pointerEvents: 'none' }} />

                        {/* Animated Icon circle */}
                        <div className={currentSession ? "clock-circle-active" : "clock-circle-inactive"} style={{
                            width: '85px', height: '85px', borderRadius: '50%', margin: '0 auto 1.25rem',
                            background: currentSession ? 'rgba(248,113,113,0.1)' : 'rgba(74,222,128,0.1)',
                            border: `2px solid ${currentSession ? 'rgba(248,113,113,0.4)' : 'rgba(74,222,128,0.4)'}`,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            boxShadow: currentSession ? '0 0 30px rgba(248,113,113,0.2)' : '0 0 30px rgba(74,222,128,0.2)',
                            position: 'relative', zIndex: 1
                        }}>
                            {currentSession ? <LogOut size={36} color="#f87171" strokeWidth={2.5} /> : <LogIn size={36} color="#4ade80" strokeWidth={2.5} />}
                        </div>

                        <h2 style={{ fontSize: '1.15rem', fontWeight: '900', color: '#fff', margin: '0 0 0.3rem', position: 'relative', zIndex: 1 }}>
                            {currentSession ? 'Clocked In' : 'Not Clocked In'}
                        </h2>

                        {currentSession ? (
                            <div style={{ position: 'relative', zIndex: 1 }}>
                                <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)', fontWeight: '600', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                    Since {formatTime(currentSession.check_in)}
                                </div>
                                {/* Live duration */}
                                <div style={{ fontSize: '2rem', fontWeight: '900', color: '#f87171', letterSpacing: '-0.04em', fontVariantNumeric: 'tabular-nums', marginBottom: '1.25rem', textShadow: '0 0 20px rgba(248,113,113,0.4)' }}>
                                    {liveDuration}
                                </div>
                            </div>
                        ) : (
                            <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)', fontWeight: '600', marginBottom: '1.25rem', position: 'relative', zIndex: 1 }}>
                                Tap to start your shift
                            </div>
                        )}

                        {/* Notes */}
                        <textarea
                            placeholder="Optional note (location, task)..."
                            value={notes}
                            onChange={e => setNotes(e.target.value)}
                            style={{
                                width: '100%', boxSizing: 'border-box',
                                minHeight: '60px', padding: '0.75rem 1rem',
                                background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.08)',
                                borderRadius: '16px', color: '#fff', fontSize: '0.8rem',
                                outline: 'none', fontFamily: 'inherit', resize: 'vertical', marginBottom: '1rem',
                                position: 'relative', zIndex: 1, boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.2)'
                            }}
                        />

                        {/* Clock button */}
                        <button
                            onClick={currentSession ? handleClockOut : handleClockIn}
                            disabled={clocking}
                            style={{
                                width: '100%', padding: '1rem',
                                borderRadius: '16px', border: 'none',
                                background: currentSession
                                    ? 'linear-gradient(135deg, #f87171, #ef4444)'
                                    : 'linear-gradient(135deg, #4ade80, #22c55e)',
                                color: '#000', fontWeight: '900', fontSize: '0.95rem',
                                cursor: clocking ? 'not-allowed' : 'pointer',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.6rem',
                                boxShadow: currentSession ? '0 8px 24px rgba(248,113,113,0.4)' : '0 8px 24px rgba(74,222,128,0.4)',
                                opacity: clocking ? 0.7 : 1, transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                                position: 'relative', zIndex: 1
                            }}
                            onMouseOver={(e) => { if (!clocking) e.currentTarget.style.transform = 'translateY(-2px)' }}
                            onMouseOut={(e) => { if (!clocking) e.currentTarget.style.transform = 'translateY(0)' }}
                        >
                            {clocking ? '⏳ Processing...' : currentSession ? <><LogOut size={18} strokeWidth={3} /> Clock Out</> : <><LogIn size={18} strokeWidth={3} /> Clock In</>}
                        </button>
                    </div>

                    {/* Policy card */}
                    <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '16px', padding: '0.875rem 1rem' }}>
                        <div style={{ fontSize: '0.65rem', fontWeight: '800', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '0.6rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <FileText size={11} /> Attendance Policy
                        </div>
                        {[
                            '🕘 Standard hours: 09:00 AM – 06:00 PM',
                            '⚠️ After 09:15 AM is marked as "Late"',
                            '📍 Add notes for off-site visits',
                        ].map((p, i) => (
                            <div key={i} style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.35)', fontWeight: '600', padding: '0.3rem 0', borderBottom: i < 2 ? '1px solid rgba(255,255,255,0.04)' : 'none' }}>{p}</div>
                        ))}
                    </div>
                </div>

                {/* ── Logs ── */}
                <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '20px', overflow: 'hidden' }}>
                    {/* Logs header */}
                    <div style={{ padding: '0.875rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'linear-gradient(90deg, rgba(74,222,128,0.04), transparent)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                            <div style={{ width: '26px', height: '26px', borderRadius: '8px', background: 'rgba(74,222,128,0.1)', border: '1px solid rgba(74,222,128,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Calendar size={12} color="#4ade80" /></div>
                            <h3 style={{ margin: 0, fontSize: '0.875rem', fontWeight: '800', color: '#fff' }}>Attendance Logs</h3>
                        </div>
                        <span style={{ fontSize: '0.65rem', background: 'rgba(74,222,128,0.1)', border: '1px solid rgba(74,222,128,0.15)', borderRadius: '20px', padding: '0.1rem 0.5rem', color: '#4ade80', fontWeight: '700' }}>{logs.length} records</span>
                    </div>

                    {/* Desktop table */}
                    <div className="desktop-only" style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead>
                                <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                                    {['Staff', 'Date', 'Clock In', 'Clock Out', 'Duration', 'Status'].map(h => (
                                        <th key={h} style={{ padding: '0.75rem 1rem', fontSize: '0.65rem', fontWeight: '800', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)', fontSize: '0.8rem' }}>Loading logs...</td></tr>
                                ) : logs.length === 0 ? (
                                    <tr><td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)', fontSize: '0.8rem' }}>No records found.</td></tr>
                                ) : logs.map(log => (
                                    <tr key={log.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                                        <td style={{ padding: '0.75rem 1rem' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                                <div style={{ width: '30px', height: '30px', borderRadius: '9px', background: 'rgba(74,222,128,0.1)', border: '1px solid rgba(74,222,128,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.72rem', fontWeight: '900', color: '#4ade80', flexShrink: 0 }}>
                                                    {log.users?.full_name?.charAt(0) || 'U'}
                                                </div>
                                                <div>
                                                    <div style={{ fontWeight: '700', fontSize: '0.8rem', color: '#fff' }}>{log.users?.full_name}</div>
                                                    <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.3)' }}>{log.users?.email}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td style={{ padding: '0.75rem 1rem', fontSize: '0.78rem', color: 'rgba(255,255,255,0.5)', fontWeight: '600' }}>{new Date(log.check_in).toLocaleDateString()}</td>
                                        <td style={{ padding: '0.75rem 1rem', fontSize: '0.78rem', color: '#4ade80', fontWeight: '700', fontVariantNumeric: 'tabular-nums' }}>{formatTime(log.check_in)}</td>
                                        <td style={{ padding: '0.75rem 1rem', fontSize: '0.78rem', color: '#f87171', fontWeight: '700', fontVariantNumeric: 'tabular-nums' }}>{formatTime(log.check_out)}</td>
                                        <td style={{ padding: '0.75rem 1rem', fontSize: '0.78rem', color: 'rgba(255,255,255,0.55)', fontWeight: '600' }}>{calcDuration(log.check_in, log.check_out)}</td>
                                        <td style={{ padding: '0.75rem 1rem' }}><StatusBadge status={log.status} /></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile log cards (Premium V2) */}
                    <div className="mobile-only" style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {loading ? (
                            <div style={{ textAlign: 'center', padding: '2rem', color: 'rgba(255,255,255,0.3)', fontSize: '0.8rem' }}>Loading logs...</div>
                        ) : logs.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '2rem', color: 'rgba(255,255,255,0.3)', fontSize: '0.8rem' }}>No records yet.</div>
                        ) : logs.map(log => (
                            <div key={log.id} style={{
                                background: 'linear-gradient(145deg, rgba(255,255,255,0.03), rgba(255,255,255,0.01))',
                                border: '1px solid rgba(255,255,255,0.05)',
                                borderRadius: '16px', padding: '1rem', position: 'relative', overflow: 'hidden',
                                boxShadow: '0 4px 20px rgba(0,0,0,0.2)'
                            }}>
                                <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: log.status === 'Present' ? 'linear-gradient(to bottom, #4ade80, #22c55e)' : log.status === 'Late' ? 'linear-gradient(to bottom, #fbbf24, #f59e0b)' : 'linear-gradient(to bottom, #f87171, #ef4444)' }} />
                                <div style={{ paddingLeft: '0.5rem' }}>
                                    {/* Row 1: name + status */}
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                            <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'rgba(74,222,128,0.1)', border: '1px solid rgba(74,222,128,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', fontWeight: '900', color: '#4ade80', flexShrink: 0 }}>
                                                {log.users?.full_name?.charAt(0) || 'U'}
                                            </div>
                                            <div>
                                                <div style={{ fontWeight: '800', fontSize: '0.9rem', color: '#fff', letterSpacing: '-0.3px' }}>{log.users?.full_name}</div>
                                                <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', display: 'flex', alignItems: 'center', gap: '0.3rem', marginTop: '2px', fontWeight: '600' }}><Calendar size={10} color="#a3e635" />{new Date(log.check_in).toLocaleDateString()}</div>
                                            </div>
                                        </div>
                                        <StatusBadge status={log.status} />
                                    </div>

                                    {/* Row 2: in/out/duration */}
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '0.5rem' }}>
                                        {[
                                            { label: 'Clock In', val: formatTime(log.check_in), color: '#a3e635', icon: <LogIn size={12} color="#a3e635" /> },
                                            { label: 'Clock Out', val: formatTime(log.check_out), color: '#fca5a5', icon: <LogOut size={12} color="#fca5a5" /> },
                                            { label: 'Duration', val: calcDuration(log.check_in, log.check_out), color: '#fff', icon: <Timer size={12} color="rgba(255,255,255,0.5)" /> },
                                        ].map(c => (
                                            <div key={c.label} style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.03)', borderRadius: '12px', padding: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                                                <div style={{ fontSize: '0.55rem', fontWeight: '800', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '4px' }}>{c.icon}{c.label}</div>
                                                <div style={{ fontSize: '0.85rem', fontWeight: '800', color: c.color, fontVariantNumeric: 'tabular-nums' }}>{c.val}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Attendance;
