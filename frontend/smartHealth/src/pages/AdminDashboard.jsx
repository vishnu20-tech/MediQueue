
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const API = axios.create({
    baseURL: import.meta.env.MEDIQUEUE_API_URL || 'http://localhost:3000',
    withCredentials: true
});

function AdminDashboard() {
    const { user } = useAuth();

    const [dashboard, setDashboard] = useState({
        stats: {},
        recentAppointments: []
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchDashboard = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await API.get('/admin/dashboard');

            setDashboard({
                stats: response.data.stats || {},
                recentAppointments: response.data.recentAppointments || []
            });
        } catch (err) {
            console.error(err);
            setError(
                err.response?.data?.message ||
                'Unable to load dashboard statistics.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboard();
    }, []);

    const stats = dashboard.stats;

    const cards = [
        {
            title: 'Total Doctors',
            value: stats.totalDoctors,
            icon: 'Dr',
            description: 'Registered medical professionals',
            color: 'doctors'
        },
        {
            title: 'Total Patients',
            value: stats.totalPatients,
            icon: 'P',
            description: 'Registered patient accounts',
            color: 'patients'
        },
        {
            title: 'Appointments',
            value: stats.totalAppointments,
            icon: 'A',
            description: 'All appointment bookings',
            color: 'appointments'
        },
        {
            title: 'Pending Appointments',
            value: stats.pendingAppointments,
            icon: '◷',
            description: 'Awaiting confirmation',
            color: 'pending'
        }
    ];

    const getInitials = (name = '') => {
        return name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(word => word[0].toUpperCase())
            .join('');
    };

    const formatDate = (date) => {
        if (!date) return '—';

        return new Date(date).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    const formatTime = (time) => {
        if (!time) return '—';

        const [hours, minutes] = time.split(':');
        const date = new Date();

        date.setHours(Number(hours), Number(minutes));

        return date.toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
    };

    return (
        <div className="mq-admin-dashboard">
            <div className="mq-admin-container">

                {/* Header */}
                <div className="mq-admin-header">
                    <div>
                        <span className="mq-admin-eyebrow">
                            ADMINISTRATOR WORKSPACE
                        </span>

                        <h2>
                            Welcome back, {user?.name || 'Admin'}
                        </h2>

                        <p>
                            Manage MediQueue operations and oversee hospital activities.
                        </p>
                    </div>

                    <div className="mq-admin-profile">
                        <div className="mq-admin-profile-icon">✓</div>
                        <div>
                            <strong>Administrator</strong>
                            <span>Management portal</span>
                        </div>
                    </div>
                </div>

                {/* Statistics */}
                <div className="mq-admin-section-heading">
                    <div>
                        <h3>Platform overview</h3>
                        <p>A snapshot of the MediQueue platform</p>
                    </div>

                    <button
                        className="mq-admin-refresh"
                        onClick={fetchDashboard}
                        disabled={loading}
                    >
                        ↻ {loading ? 'Loading...' : 'Refresh'}
                    </button>
                </div>

                {error && (
                    <div className="mq-admin-error">
                        <span>{error}</span>
                        <button onClick={fetchDashboard}>Retry</button>
                    </div>
                )}

                <div className="mq-admin-stats">
                    {cards.map(card => (
                        <div
                            className="mq-admin-stat-card"
                            key={card.title}
                        >
                            <div className={`mq-admin-stat-icon ${card.color}`}>
                                {card.icon}
                            </div>

                            <div className="mq-admin-stat-content">
                                <span>{card.title}</span>
                                <h3>
                                    {loading ? '—' : card.value ?? 0}
                                </h3>
                                <p>{card.description}</p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Appointment breakdown */}
                <div className="mq-admin-section-heading mq-admin-management-heading">
                    <div>
                        <h3>Appointment overview</h3>
                        <p>Current appointment status breakdown</p>
                    </div>
                </div>

                <div className="mq-admin-breakdown">
                    {[
                        ['Confirmed', 'confirmedAppointments'],
                        ['Completed', 'completedAppointments'],
                        ['Cancelled', 'cancelledAppointments']
                    ].map(([label, key]) => (
                        <div className="mq-admin-breakdown-item" key={key}>
                            <span>{label}</span>
                            <strong>
                                {loading ? '—' : stats[key] ?? 0}
                            </strong>
                        </div>
                    ))}
                </div>

                {/* Recent appointments */}
                <div className="mq-admin-section-heading mq-admin-management-heading">
                    <div>
                        <h3>Recent appointments</h3>
                        <p>Latest hospital bookings</p>
                    </div>

                    <Link
                        to="/admin/appointments"
                        className="mq-admin-secondary-btn"
                    >
                        View all →
                    </Link>
                </div>

                <div className="mq-admin-recent">
                    {loading ? (
                        <p>Loading recent appointments...</p>
                    ) : dashboard.recentAppointments.length === 0 ? (
                        <p>No recent appointments available.</p>
                    ) : (
                        dashboard.recentAppointments.slice(0, 5).map(appointment => (
                            <div
                                className="mq-admin-recent-row"
                                key={appointment._id}
                            >
                                <div>
                                    <strong>
                                        {appointment.patient?.name || 'Unknown Patient'}
                                    </strong>

                                    <div className="mq-admin-recent-doctor">
                                        {appointment.doctor?.profileImage ? (
                                            <img
                                                src={appointment.doctor.profileImage}
                                                alt={`Dr. ${appointment.doctor.name}`}
                                                className="mq-admin-recent-doctor-avatar"
                                            />
                                        ) : (
                                            <div className="mq-admin-recent-doctor-avatar mq-admin-recent-doctor-initials">
                                                {getInitials(appointment.doctor?.name || 'Doctor')}
                                            </div>
                                        )}

                                        <span>
                                            Dr. {appointment.doctor?.name || 'Unknown Doctor'}
                                        </span>
                                    </div>
                                </div>

                                <div>
                                    <strong>
                                        {formatDate(appointment.appointmentDate)}
                                    </strong>
                                    <span>
                                        {formatTime(appointment.appointmentTime)}
                                    </span>
                                </div>

                                <span className={`mq-admin-appt-status ${appointment.status?.toLowerCase()}`}>
                                    {appointment.status}
                                </span>
                            </div>
                        ))
                    )}
                </div>

                {/* Management */}
                <div className="mq-admin-section-heading mq-admin-management-heading">
                    <div>
                        <h3>Management</h3>
                        <p>Manage users and hospital operations</p>
                    </div>
                </div>

                <div className="mq-admin-management-grid">

                    <section className="mq-admin-management-card">
                        <div className="mq-admin-management-top">
                            <div className="mq-admin-management-icon">Dr</div>
                            <span>USER MANAGEMENT</span>
                        </div>

                        <h4>Doctor Management</h4>

                        <p>
                            Manage doctor profiles, update professional
                            information and create accounts for medical staff.
                        </p>

                        <div className="mq-admin-management-actions">
                            <Link to="/admin/doctors" className="mq-admin-primary-btn">
                                Manage doctors <span>→</span>
                            </Link>

                            <Link to="/admin/doctor-accounts" className="mq-admin-secondary-btn">
                                + Create account
                            </Link>
                        </div>
                    </section>

                    <section className="mq-admin-management-card">
                        <div className="mq-admin-management-top">
                            <div className="mq-admin-management-icon">◷</div>
                            <span>APPOINTMENT OPERATIONS</span>
                        </div>

                        <h4>Appointment Management</h4>

                        <p>
                            Monitor hospital appointments, review booking
                            activity and oversee appointment operations.
                        </p>

                        <div className="mq-admin-management-actions">
                            <Link to="/admin/appointments" className="mq-admin-primary-btn">
                                View appointments <span>→</span>
                            </Link>
                        </div>
                    </section>

                </div>

                <div className="mq-admin-note">
                    <span>ⓘ</span>
                    <p>
                        Use the management sections above to maintain doctor
                        records and monitor appointment activity.
                    </p>
                </div>

            </div>
        </div>
    );
}

export default AdminDashboard;
