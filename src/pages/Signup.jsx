import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { Eye, EyeOff, Zap, ArrowRight, Mail, Lock, User } from 'lucide-react';

const Signup = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPass, setShowPass] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);

    const { signUp } = useAuth();
    const navigate = useNavigate();

    const handleSignup = async (e) => {
        e.preventDefault();
        if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
        setLoading(true); setError(''); setMessage('');
        try {
            const { data, error } = await signUp({ email, password, options: { data: { full_name: name } } });
            if (error) throw error;
            if (data?.user?.identities?.length === 0) {
                setError('An account with this email already exists. Please log in.');
            } else if (data?.user && !data.session) {
                setMessage('Account created! Check your email to confirm, then log in.');
            } else {
                navigate('/dashboard');
            }
        } catch (err) {
            setError(err.message || 'Failed to create account.');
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
            {/* Background blobs */}
            <div style={{ position: 'absolute', top: '-80px', right: '-80px', width: '380px', height: '380px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(163,230,53,0.07) 0%, transparent 70%)', pointerEvents: 'none' }} />
            <div style={{ position: 'absolute', bottom: '-100px', left: '-60px', width: '320px', height: '320px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(74,222,128,0.05) 0%, transparent 70%)', pointerEvents: 'none' }} />
            <div style={{ position: 'absolute', top: '40%', left: '30%', width: '500px', height: '500px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(163,230,53,0.025) 0%, transparent 60%)', pointerEvents: 'none' }} />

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
                        Create Account
                    </h1>
                    <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.82rem', margin: 0, fontWeight: '500' }}>
                        Join ProfitOS and start tracking today
                    </p>
                </div>

                {/* Error */}
                {error && (
                    <div style={{ backgroundColor: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', color: '#f87171', padding: '0.75rem 1rem', borderRadius: '12px', fontSize: '0.8rem', marginBottom: '1.25rem', textAlign: 'center', fontWeight: '600' }}>
                        ⚠️ {error}
                    </div>
                )}

                {/* Success */}
                {message && (
                    <div style={{ backgroundColor: 'rgba(74,222,128,0.08)', border: '1px solid rgba(74,222,128,0.25)', color: '#4ade80', padding: '0.75rem 1rem', borderRadius: '12px', fontSize: '0.8rem', marginBottom: '1.25rem', textAlign: 'center', fontWeight: '600' }}>
                        ✅ {message}
                    </div>
                )}

                <form onSubmit={handleSignup} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {/* Full Name */}
                    <div>
                        <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: '700', marginBottom: '0.5rem', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
                            Full Name
                        </label>
                        <div style={{ position: 'relative' }}>
                            <User size={15} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.25)', pointerEvents: 'none' }} />
                            <input
                                type="text"
                                className="input"
                                placeholder="John Doe"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                                style={{ paddingLeft: '40px', borderRadius: '12px', backgroundColor: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: '#fff', fontSize: '0.9rem' }}
                            />
                        </div>
                    </div>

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
                        <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: '700', marginBottom: '0.5rem', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
                            Password
                        </label>
                        <div style={{ position: 'relative' }}>
                            <Lock size={15} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.25)', pointerEvents: 'none' }} />
                            <input
                                type={showPass ? 'text' : 'password'}
                                className="input"
                                placeholder="Min. 6 characters"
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
                        {/* Password strength hint */}
                        {password.length > 0 && (
                            <div style={{ marginTop: '0.4rem', display: 'flex', gap: '4px' }}>
                                {[1, 2, 3, 4].map(i => (
                                    <div key={i} style={{ flex: 1, height: '3px', borderRadius: '2px', backgroundColor: password.length >= i * 2 ? (password.length >= 8 ? '#4ade80' : '#fbbf24') : 'rgba(255,255,255,0.08)', transition: 'background 0.2s' }} />
                                ))}
                            </div>
                        )}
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
                        {loading ? 'Creating account...' : (<>Create Account <ArrowRight size={18} strokeWidth={2.5} /></>)}
                    </button>
                </form>

                {/* Footer */}
                <div style={{ marginTop: '1.75rem', textAlign: 'center' }}>
                    <div style={{ height: '1px', backgroundColor: 'rgba(255,255,255,0.06)', marginBottom: '1.25rem' }} />
                    <p style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.35)', margin: 0 }}>
                        Already have an account?{' '}
                        <Link to="/login" style={{ color: '#bdf44a', fontWeight: '700', textDecoration: 'none' }}>
                            Sign in
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Signup;
