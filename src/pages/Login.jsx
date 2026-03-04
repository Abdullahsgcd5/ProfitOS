import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { Eye, EyeOff, Zap, ArrowRight, Mail, Lock } from 'lucide-react';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPass, setShowPass] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const { signIn, user } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (user) navigate('/dashboard');
    }, [user, navigate]);

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            const { error } = await signIn({ email, password });
            if (error) throw error;
            navigate('/dashboard');
        } catch (err) {
            setError(err.message || 'Failed to login');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#090a0f',
            padding: '1.5rem',
            position: 'relative',
            overflow: 'hidden'
        }}>
            {/* Animated background blobs */}
            <div style={{ position: 'absolute', top: '-100px', left: '-100px', width: '400px', height: '400px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(163,230,53,0.08) 0%, transparent 70%)', pointerEvents: 'none' }} />
            <div style={{ position: 'absolute', bottom: '-120px', right: '-80px', width: '350px', height: '350px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(16,185,129,0.06) 0%, transparent 70%)', pointerEvents: 'none' }} />
            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: '600px', height: '600px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(163,230,53,0.03) 0%, transparent 60%)', pointerEvents: 'none' }} />

            <div className="glass-card animate-slide-up" style={{
                width: '100%',
                maxWidth: '400px',
                backgroundColor: 'rgba(17,21,28,0.95)',
                border: '1px solid rgba(163,230,53,0.12)',
                borderRadius: '28px',
                padding: '2.25rem 2rem',
                boxShadow: '0 32px 64px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.03)',
                backdropFilter: 'blur(20px)',
                position: 'relative',
                zIndex: 1
            }}>
                {/* Logo */}
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <div style={{
                        width: '60px', height: '60px', borderRadius: '18px',
                        background: 'linear-gradient(135deg, #bdf44a, #4ade80)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        margin: '0 auto 1.25rem auto',
                        boxShadow: '0 0 30px rgba(163,230,53,0.35), 0 8px 24px rgba(0,0,0,0.3)'
                    }}>
                        <Zap size={28} color="#000" strokeWidth={2.5} />
                    </div>
                    <h1 style={{ fontSize: '1.6rem', fontWeight: '900', margin: '0 0 0.4rem 0', color: '#fff', letterSpacing: '-0.03em' }}>
                        Welcome Back
                    </h1>
                    <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.82rem', margin: 0, fontWeight: '500' }}>
                        Sign in to your ProfitOS dashboard
                    </p>
                </div>

                {/* Error */}
                {error && (
                    <div style={{
                        backgroundColor: 'rgba(239,68,68,0.08)',
                        border: '1px solid rgba(239,68,68,0.25)',
                        color: '#f87171', padding: '0.75rem 1rem',
                        borderRadius: '12px', fontSize: '0.8rem',
                        marginBottom: '1.25rem', textAlign: 'center', fontWeight: '600'
                    }}>
                        ⚠️ {error}
                    </div>
                )}

                <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {/* Email */}
                    <div>
                        <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: '700', marginBottom: '0.5rem', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
                            Email Address
                        </label>
                        <div style={{ position: 'relative' }}>
                            <Mail size={15} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.25)', pointerEvents: 'none' }} />
                            <input
                                type="email"
                                className="input"
                                placeholder="you@company.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                style={{ paddingLeft: '40px', borderRadius: '12px', backgroundColor: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: '#fff', fontSize: '0.9rem' }}
                            />
                        </div>
                    </div>

                    {/* Password */}
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                            <label style={{ fontSize: '0.72rem', fontWeight: '700', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
                                Password
                            </label>
                            <a href="#" style={{ fontSize: '0.72rem', color: '#bdf44a', fontWeight: '600', textDecoration: 'none' }}>
                                Forgot?
                            </a>
                        </div>
                        <div style={{ position: 'relative' }}>
                            <Lock size={15} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.25)', pointerEvents: 'none' }} />
                            <input
                                type={showPass ? 'text' : 'password'}
                                className="input"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                style={{ paddingLeft: '40px', paddingRight: '44px', borderRadius: '12px', backgroundColor: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: '#fff', fontSize: '0.9rem' }}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPass(!showPass)}
                                style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.3)', display: 'flex', alignItems: 'center', padding: '4px' }}
                            >
                                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                    </div>

                    {/* Submit */}
                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            width: '100%', marginTop: '0.5rem',
                            padding: '0.9rem',
                            background: loading ? 'rgba(163,230,53,0.5)' : 'linear-gradient(135deg, #bdf44a, #4ade80)',
                            color: '#000', fontWeight: '800', fontSize: '0.95rem',
                            border: 'none', borderRadius: '14px', cursor: loading ? 'not-allowed' : 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                            boxShadow: loading ? 'none' : '0 8px 24px rgba(163,230,53,0.3)',
                            transition: 'all 0.2s ease',
                            letterSpacing: '-0.02em'
                        }}
                    >
                        {loading ? 'Signing in...' : (<>Sign In <ArrowRight size={18} strokeWidth={2.5} /></>)}
                    </button>
                </form>

                {/* Footer */}
                <div style={{ marginTop: '1.75rem', textAlign: 'center' }}>
                    <div style={{ height: '1px', backgroundColor: 'rgba(255,255,255,0.06)', marginBottom: '1.25rem' }} />
                    <p style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.35)', margin: 0 }}>
                        Don't have an account?{' '}
                        <Link to="/signup" style={{ color: '#bdf44a', fontWeight: '700', textDecoration: 'none' }}>
                            Create one free
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Login;
