import React, { useState, useEffect } from 'react';
import { Megaphone, CheckSquare, Users, Plus, Bell, Clock, Star, X, Zap, CheckCircle, Circle, AlertTriangle, Send, UserCheck } from 'lucide-react';
import { collaborationService } from '../services/collaborationService';
import { useAuth } from '../AuthContext';

const isMobileDevice = () => window.innerWidth < 1024;

const fieldStyle = {
    width: '100%', padding: '0.65rem 0.875rem',
    background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: '12px', color: '#fff', fontSize: '0.85rem',
    outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box',
};

const FL = ({ children }) => (
    <label style={{ display: 'block', fontSize: '0.62rem', fontWeight: '800', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '0.4rem' }}>{children}</label>
);

const PriorityBadge = ({ priority }) => {
    const map = {
        High: { bg: 'rgba(248,113,113,0.12)', border: 'rgba(248,113,113,0.25)', color: '#f87171', label: '🔴 High' },
        Medium: { bg: 'rgba(251,191,36,0.12)', border: 'rgba(251,191,36,0.25)', color: '#fbbf24', label: '🟡 Medium' },
        Low: { bg: 'rgba(74,222,128,0.10)', border: 'rgba(74,222,128,0.2)', color: '#4ade80', label: '🟢 Low' },
    };
    const s = map[priority] || map.Medium;
    return (
        <span style={{ padding: '0.15rem 0.45rem', borderRadius: '7px', fontSize: '0.6rem', fontWeight: '800', background: s.bg, border: `1px solid ${s.border}`, color: s.color, whiteSpace: 'nowrap' }}>{s.label}</span>
    );
};

/* ── BottomSheet Modal ── */
const BottomSheet = ({ open, onClose, children, accent = '#bdf44a', icon, title }) => {
    if (!open) return null;
    return (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(12px)', zIndex: 10000, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }} onClick={e => e.target === e.currentTarget && onClose()}>
            <div style={{ width: '100%', maxWidth: '520px', background: 'linear-gradient(145deg, #141c14, #0d1510)', border: `1px solid ${accent}18`, borderRadius: '24px 24px 0 0', overflow: 'hidden' }}>
                {/* Header */}
                <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.06)', background: `linear-gradient(90deg, ${accent}08, transparent)`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <div style={{ width: '30px', height: '30px', borderRadius: '9px', background: `linear-gradient(135deg, ${accent}, ${accent}99)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{icon}</div>
                        <h2 style={{ margin: 0, fontSize: '0.95rem', fontWeight: '900', color: '#fff' }}>{title}</h2>
                    </div>
                    <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: '8px', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', padding: '0.35rem', display: 'flex' }}><X size={18} /></button>
                </div>
                <div style={{ padding: '1.25rem' }}>{children}</div>
            </div>
        </div>
    );
};

const Collaboration = () => {
    const { user, userData, businessId, userRole } = useAuth();
    const [announcements, setAnnouncements] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showPostModal, setShowPostModal] = useState(false);
    const [showTaskModal, setShowTaskModal] = useState(false);
    const [newPost, setNewPost] = useState({ title: '', content: '', is_priority: false });
    const [newTask, setNewTask] = useState({ title: '', description: '', priority: 'Medium' });
    const [commentText, setCommentText] = useState({});
    const [taskFilter, setTaskFilter] = useState('All');
    const [isMobile, setIsMobile] = useState(isMobileDevice());

    useEffect(() => {
        const onResize = () => setIsMobile(isMobileDevice());
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    useEffect(() => {
        if (businessId) fetchData();
    }, [businessId]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [annData, taskData] = await Promise.all([
                collaborationService.getAnnouncements(businessId),
                collaborationService.getTasks(businessId)
            ]);
            setAnnouncements(annData);
            setTasks(taskData);
        } catch (error) {
            console.error('Failed to fetch collaboration data', error);
        } finally {
            setLoading(false);
        }
    };

    const handlePostAnnouncement = async () => {
        try {
            await collaborationService.postAnnouncement({ ...newPost, business_id: businessId, user_id: userData?.id || user.id });
            setShowPostModal(false);
            setNewPost({ title: '', content: '', is_priority: false });
            fetchData();
        } catch (error) { alert(`Failed to post: ${error?.message || JSON.stringify(error)}`); }
    };

    const handleCreateTask = async () => {
        try {
            await collaborationService.createTask({ ...newTask, business_id: businessId, created_by: userData?.id || user.id });
            setShowTaskModal(false);
            setNewTask({ title: '', description: '', priority: 'Medium' });
            fetchData();
        } catch (error) { alert(`Failed to create task: ${error?.message || JSON.stringify(error)}`); }
    };

    const handleStatusChange = async (taskId, status) => {
        try {
            await collaborationService.updateTask(taskId, { status });
            fetchData();
        } catch (error) { console.error(error); }
    };

    const handleAssignToMe = async (taskId) => {
        try {
            await collaborationService.updateTask(taskId, { assigned_to: userData?.id || user.id });
            fetchData();
        } catch (error) { alert('Failed to assign: ' + error.message); }
    };

    const handleDeleteTask = async (taskId) => {
        if (!window.confirm("Delete this task forever?")) return;
        try {
            await collaborationService.deleteTask(taskId);
            fetchData();
        } catch (error) { alert('Failed to delete task: ' + error.message); }
    };

    const handleDeleteAnnouncement = async (annId) => {
        if (!window.confirm("Delete this announcement?")) return;
        try {
            await collaborationService.deleteAnnouncement(annId);
            fetchData();
        } catch (error) { alert('Failed to delete announcement: ' + error.message); }
    };

    const handlePostComment = async (announcementId) => {
        if (!commentText[announcementId]) return;
        try {
            await collaborationService.postComment({ announcement_id: announcementId, user_id: userData?.id || user.id, content: commentText[announcementId] });
            setCommentText(prev => ({ ...prev, [announcementId]: '' }));
            fetchData();
        } catch (error) { alert('Failed to post comment: ' + error.message); }
    };

    const filteredTasks = tasks.filter(t => taskFilter === 'All' || t.assigned_to === user?.id);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '3rem' }}>

            {/* ── Premium Header ── */}
            <div style={{
                background: 'linear-gradient(135deg, rgba(251,191,36,0.07), rgba(163,230,53,0.03))',
                border: '1px solid rgba(251,191,36,0.12)', borderRadius: '20px',
                padding: '1rem 1.25rem',
                display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'linear-gradient(135deg, #fbbf24, #f59e0b)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 16px rgba(251,191,36,0.3)', flexShrink: 0 }}>
                        <Users size={18} color="#000" strokeWidth={2.5} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '1.1rem', fontWeight: '900', margin: 0, color: '#fff', letterSpacing: '-0.02em' }}>Team Hub</h1>
                        <p style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', margin: 0, fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Announcements · Tasks · Staff</p>
                    </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {userRole !== 'staff' && (
                        <button onClick={() => setShowPostModal(true)} style={{ padding: '0.5rem 0.875rem', borderRadius: '12px', border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg, #fbbf24, #f59e0b)', color: '#000', fontWeight: '800', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '0.35rem', boxShadow: '0 4px 12px rgba(251,191,36,0.3)' }}>
                            <Megaphone size={13} /> New Announcement
                        </button>
                    )}
                    <button onClick={() => setShowTaskModal(true)} style={{ padding: '0.5rem 0.875rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer', background: 'rgba(255,255,255,0.05)', color: '#fff', fontWeight: '700', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <Plus size={13} /> New Task
                    </button>
                </div>
            </div>

            {/* ── 2-col grid ── */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '1.25rem' }}>

                {/* ── Team Feed (Announcements) ── */}
                <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(251,191,36,0.1)', borderRadius: '20px', overflow: 'hidden' }}>
                    {/* Section header */}
                    <div style={{ padding: '0.875rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'linear-gradient(90deg, rgba(251,191,36,0.05), transparent)', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <div style={{ width: '26px', height: '26px', borderRadius: '8px', background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Bell size={13} color="#fbbf24" /></div>
                        <h2 style={{ margin: 0, fontSize: '0.875rem', fontWeight: '800', color: '#fff' }}>Team Feed</h2>
                        <span style={{ marginLeft: 'auto', fontSize: '0.65rem', background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.15)', borderRadius: '20px', padding: '0.1rem 0.45rem', color: '#fbbf24', fontWeight: '700' }}>{announcements.length}</span>
                    </div>

                    <div style={{ padding: '0.875rem', display: 'flex', flexDirection: 'column', gap: '0.65rem', maxHeight: '460px', overflowY: 'auto' }}>
                        {loading ? (
                            <div style={{ textAlign: 'center', padding: '2rem', color: 'rgba(255,255,255,0.3)', fontSize: '0.8rem' }}>Loading feed...</div>
                        ) : announcements.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '2.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
                                <div style={{ width: '44px', height: '44px', borderRadius: '13px', background: 'rgba(251,191,36,0.06)', border: '1px dashed rgba(251,191,36,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Megaphone size={18} color="rgba(251,191,36,0.3)" /></div>
                                <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.78rem', fontWeight: '600', margin: 0 }}>No announcements yet.</p>
                            </div>
                        ) : announcements.map(ann => (
                            <div key={ann.id} style={{
                                background: ann.is_priority ? 'rgba(251,191,36,0.04)' : 'rgba(255,255,255,0.02)',
                                border: ann.is_priority ? '1px solid rgba(251,191,36,0.2)' : '1px solid rgba(255,255,255,0.05)',
                                borderRadius: '14px', overflow: 'hidden'
                            }}>
                                {/* Accent top stripe */}
                                <div style={{ height: '2px', background: ann.is_priority ? 'linear-gradient(90deg, #fbbf24, transparent)' : 'linear-gradient(90deg, #bdf44a, transparent)' }} />
                                <div style={{ padding: '0.875rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.4rem' }}>
                                        <h3 style={{ margin: 0, fontSize: '0.85rem', fontWeight: '800', color: ann.is_priority ? '#fbbf24' : '#fff', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                            {ann.is_priority && <Star size={12} fill="#fbbf24" color="#fbbf24" />} {ann.title}
                                        </h3>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                            <span style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.25)', whiteSpace: 'nowrap', fontWeight: '600' }}>{new Date(ann.created_at).toLocaleDateString()}</span>
                                            {(userRole === 'admin' || ann.user_id === user.id) && (
                                                <button onClick={() => handleDeleteAnnouncement(ann.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.1rem', color: 'rgba(239, 68, 68, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                    <X size={14} />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                    <p style={{ margin: '0 0 0.6rem', fontSize: '0.78rem', color: 'rgba(255,255,255,0.55)', lineHeight: '1.5' }}>{ann.content}</p>
                                    {/* Author */}
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.6rem' }}>
                                        <div style={{ width: '20px', height: '20px', borderRadius: '6px', background: 'rgba(163,230,53,0.15)', border: '1px solid rgba(163,230,53,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.6rem', fontWeight: '900', color: '#bdf44a' }}>
                                            {ann.users?.full_name?.charAt(0).toUpperCase()}
                                        </div>
                                        <span style={{ fontSize: '0.68rem', fontWeight: '700', color: 'rgba(255,255,255,0.45)' }}>{ann.users?.full_name}</span>
                                        <span style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.2)', fontWeight: '600' }}>· {ann.users?.role}</span>
                                    </div>
                                    {/* Comments */}
                                    {(ann.comments || []).length > 0 && (
                                        <div style={{ marginBottom: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                                            {ann.comments.map(c => (
                                                <div key={c.id} style={{ padding: '0.4rem 0.6rem', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '8px', fontSize: '0.72rem' }}>
                                                    <span style={{ color: '#bdf44a', fontWeight: '700', marginRight: '0.35rem' }}>{c.users?.full_name}:</span>
                                                    <span style={{ color: 'rgba(255,255,255,0.5)' }}>{c.content}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                    {/* Comment input */}
                                    <div style={{ display: 'flex', gap: '0.4rem', borderTop: '1px solid rgba(255,255,255,0.04)', paddingTop: '0.5rem' }}>
                                        <input
                                            placeholder="Comment..."
                                            style={{ flex: 1, padding: '0.35rem 0.6rem', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '8px', color: '#fff', fontSize: '0.72rem', outline: 'none', fontFamily: 'inherit' }}
                                            value={commentText[ann.id] || ''}
                                            onChange={e => setCommentText(prev => ({ ...prev, [ann.id]: e.target.value }))}
                                            onKeyDown={e => e.key === 'Enter' && handlePostComment(ann.id)}
                                        />
                                        <button onClick={() => handlePostComment(ann.id)} style={{ background: 'rgba(163,230,53,0.1)', border: '1px solid rgba(163,230,53,0.2)', borderRadius: '8px', color: '#bdf44a', cursor: 'pointer', padding: '0.35rem 0.6rem', display: 'flex', alignItems: 'center' }}><Send size={13} /></button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* ── Task Board ── */}
                <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(74,222,128,0.1)', borderRadius: '20px', overflow: 'hidden' }}>
                    {/* Section header */}
                    <div style={{ padding: '0.875rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'linear-gradient(90deg, rgba(74,222,128,0.05), transparent)', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <div style={{ width: '26px', height: '26px', borderRadius: '8px', background: 'rgba(74,222,128,0.1)', border: '1px solid rgba(74,222,128,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><CheckSquare size={13} color="#4ade80" /></div>
                        <h2 style={{ margin: 0, fontSize: '0.875rem', fontWeight: '800', color: '#fff' }}>Team Tasks</h2>
                        {/* Filter pills */}
                        <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.25rem', background: 'rgba(255,255,255,0.03)', padding: '2px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.06)' }}>
                            {['All', 'My Tasks'].map(f => (
                                <button key={f} onClick={() => setTaskFilter(f)} style={{ padding: '0.2rem 0.5rem', borderRadius: '7px', border: 'none', cursor: 'pointer', background: taskFilter === f ? 'rgba(74,222,128,0.15)' : 'transparent', color: taskFilter === f ? '#4ade80' : 'rgba(255,255,255,0.35)', fontWeight: '700', fontSize: '0.62rem', transition: 'all 0.15s' }}>
                                    {f === 'All' ? 'All' : 'Mine'}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div style={{ padding: '0.875rem', display: 'flex', flexDirection: 'column', gap: '0.6rem', maxHeight: '460px', overflowY: 'auto' }}>
                        {loading ? (
                            <div style={{ textAlign: 'center', padding: '2rem', color: 'rgba(255,255,255,0.3)', fontSize: '0.8rem' }}>Loading tasks...</div>
                        ) : filteredTasks.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '2.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
                                <div style={{ width: '44px', height: '44px', borderRadius: '13px', background: 'rgba(74,222,128,0.06)', border: '1px dashed rgba(74,222,128,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><CheckSquare size={18} color="rgba(74,222,128,0.3)" /></div>
                                <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.78rem', fontWeight: '600', margin: 0 }}>No tasks yet.</p>
                            </div>
                        ) : filteredTasks.map(task => {
                            const done = task.status === 'Completed';
                            return (
                                <div key={task.id} style={{ background: done ? 'rgba(255,255,255,0.01)' : 'rgba(255,255,255,0.025)', border: `1px solid ${done ? 'rgba(255,255,255,0.04)' : 'rgba(74,222,128,0.08)'}`, borderRadius: '14px', padding: '0.875rem', opacity: done ? 0.55 : 1, position: 'relative', overflow: 'hidden', transition: 'all 0.2s' }}>
                                    {!done && <div style={{ position: 'absolute', top: 0, left: 0, width: '2px', height: '100%', background: task.priority === 'High' ? 'linear-gradient(to bottom, #f87171, transparent)' : task.priority === 'Low' ? 'linear-gradient(to bottom, #4ade80, transparent)' : 'linear-gradient(to bottom, #fbbf24, transparent)' }} />}
                                    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', paddingLeft: '0.25rem' }}>
                                        {/* Checkbox */}
                                        <button onClick={() => handleStatusChange(task.id, done ? 'Pending' : 'Completed')} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0', display: 'flex', flexShrink: 0, marginTop: '1px', color: done ? '#4ade80' : 'rgba(255,255,255,0.2)' }}>
                                            {done ? <CheckCircle size={18} /> : <Circle size={18} />}
                                        </button>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.25rem' }}>
                                                <h4 style={{ margin: 0, fontSize: '0.82rem', fontWeight: '800', color: done ? 'rgba(255,255,255,0.3)' : '#fff', textDecoration: done ? 'line-through' : 'none', flex: 1 }}>{task.title}</h4>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                    <PriorityBadge priority={task.priority} />
                                                    {(userRole === 'admin' || task.created_by === user.id) && (
                                                        <button onClick={() => handleDeleteTask(task.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0', color: 'rgba(239, 68, 68, 0.5)', display: 'flex' }}>
                                                            <X size={14} />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                            {task.description && <p style={{ margin: '0 0 0.5rem', fontSize: '0.72rem', color: 'rgba(255,255,255,0.4)', lineHeight: '1.4' }}>{task.description}</p>}
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.3rem' }}>
                                                <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
                                                    <span style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.3)', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                                                        <Users size={10} /> {task.assignee?.full_name?.split(' ')[0] || 'Unassigned'}
                                                    </span>
                                                    {task.due_date && <span style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.25)', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                                                        <Clock size={10} /> {new Date(task.due_date).toLocaleDateString()}
                                                    </span>}
                                                </div>
                                                {!task.assigned_to && !done && (
                                                    <button onClick={() => handleAssignToMe(task.id)} style={{ background: 'rgba(74,222,128,0.08)', border: '1px solid rgba(74,222,128,0.2)', borderRadius: '7px', color: '#4ade80', cursor: 'pointer', padding: '0.2rem 0.5rem', fontSize: '0.6rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                                        <UserCheck size={11} /> Claim
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* ── Announcement Modal ── */}
            <BottomSheet open={showPostModal} onClose={() => setShowPostModal(false)} accent="#fbbf24" icon={<Megaphone size={14} color="#000" />} title="New Announcement">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                    <div><FL>Title</FL><input style={fieldStyle} placeholder="e.g. Store Closure Notice" value={newPost.title} onChange={e => setNewPost({ ...newPost, title: e.target.value })} /></div>
                    <div><FL>Content</FL><textarea style={{ ...fieldStyle, minHeight: '100px', resize: 'vertical' }} placeholder="Write your announcement here..." value={newPost.content} onChange={e => setNewPost({ ...newPost, content: e.target.value })} /></div>
                    {/* Priority toggle */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.6rem 0.875rem', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '10px' }}>
                        <span style={{ fontSize: '0.78rem', fontWeight: '700', color: 'rgba(255,255,255,0.6)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}><AlertTriangle size={14} color="#fbbf24" /> Mark as high priority</span>
                        <div onClick={() => setNewPost({ ...newPost, is_priority: !newPost.is_priority })} style={{ width: '40px', height: '22px', borderRadius: '11px', background: newPost.is_priority ? 'linear-gradient(135deg, #fbbf24, #f59e0b)' : 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.08)', position: 'relative', cursor: 'pointer', transition: 'all 0.2s' }}>
                            <div style={{ position: 'absolute', top: '2px', left: newPost.is_priority ? '20px' : '2px', width: '16px', height: '16px', borderRadius: '50%', background: newPost.is_priority ? '#000' : 'rgba(255,255,255,0.4)', transition: 'left 0.2s' }} />
                        </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', marginTop: '0.25rem' }}>
                        <button onClick={() => setShowPostModal(false)} style={{ padding: '0.75rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.6)', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer' }}>Cancel</button>
                        <button onClick={handlePostAnnouncement} style={{ padding: '0.75rem', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #fbbf24, #f59e0b)', color: '#000', fontWeight: '800', fontSize: '0.82rem', cursor: 'pointer', boxShadow: '0 4px 14px rgba(251,191,36,0.3)' }}>📢 Post</button>
                    </div>
                </div>
            </BottomSheet>

            {/* ── Task Modal ── */}
            <BottomSheet open={showTaskModal} onClose={() => setShowTaskModal(false)} accent="#4ade80" icon={<CheckSquare size={14} color="#000" />} title="New Task">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                    <div><FL>Task Title</FL><input style={fieldStyle} placeholder="What needs to be done?" value={newTask.title} onChange={e => setNewTask({ ...newTask, title: e.target.value })} /></div>
                    <div><FL>Details</FL><textarea style={{ ...fieldStyle, minHeight: '72px', resize: 'vertical' }} placeholder="Any additional details..." value={newTask.description} onChange={e => setNewTask({ ...newTask, description: e.target.value })} /></div>
                    <div>
                        <FL>Priority</FL>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                            {['Low', 'Medium', 'High'].map(p => {
                                const clr = p === 'High' ? '#f87171' : p === 'Medium' ? '#fbbf24' : '#4ade80';
                                const sel = newTask.priority === p;
                                return (
                                    <button key={p} onClick={() => setNewTask({ ...newTask, priority: p })} style={{ flex: 1, padding: '0.5rem', borderRadius: '10px', border: `1px solid ${sel ? clr + '40' : 'rgba(255,255,255,0.07)'}`, background: sel ? `${clr}12` : 'rgba(255,255,255,0.02)', color: sel ? clr : 'rgba(255,255,255,0.4)', fontWeight: '700', fontSize: '0.72rem', cursor: 'pointer' }}>{p}</button>
                                );
                            })}
                        </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', marginTop: '0.25rem' }}>
                        <button onClick={() => setShowTaskModal(false)} style={{ padding: '0.75rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.6)', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer' }}>Cancel</button>
                        <button onClick={handleCreateTask} style={{ padding: '0.75rem', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #4ade80, #22c55e)', color: '#000', fontWeight: '800', fontSize: '0.82rem', cursor: 'pointer', boxShadow: '0 4px 14px rgba(74,222,128,0.3)' }}>✓ Add Task</button>
                    </div>
                </div>
            </BottomSheet>
        </div>
    );
};

export default Collaboration;
