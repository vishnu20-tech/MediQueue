
import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API = axios.create({
    baseURL: import.meta.env.MEDIQUEUE_API_URL || 'http://localhost:3000',
    withCredentials: true
});

function DoctorDashboard() {
    const { user } = useAuth();

    const [dashboard, setDashboard] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchDashboard();
    }, []);

    const fetchDashboard = async () => {
        try {
            setError('');
            const res = await API.get('/doctor/dashboard');
            setDashboard(res.data);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to load dashboard.'
            );
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (value) => {
        if (!value) return '—';

        return new Date(value).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    };

    const getInitials = (name = '') => {
        return name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(word => word[0].toUpperCase())
            .join('');
    };

    const getStatusClass = (status) => {
        switch (status) {
            case 'Confirmed':
                return 'confirmed';
            case 'Completed':
                return 'completed';
            case 'Cancelled':
                return 'cancelled';
            default:
                return 'pending';
        }
    };

    const stats = dashboard?.stats || {};

    const cards = [
        {
            title: 'Total Appointments',
            value: stats.totalAppointments,
            icon: '▦',
            className: 'total'
        },
        {
            title: 'Pending',
            value: stats.pendingAppointments,
            icon: '◷',
            className: 'pending'
        },
        {
            title: 'Confirmed',
            value: stats.confirmedAppointments,
            icon: '✓',
            className: 'confirmed'
        },
        {
            title: 'Completed',
            value: stats.completedAppointments,
            icon: '▤',
            className: 'completed'
        }
    ];

    if (loading) {
        return (
            <div className="mq-doctor-dashboard">
                <div className="mq-doctor-loading">
                    <span className="mq-doctor-spinner"></span>
                    <p>Loading your dashboard...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="mq-doctor-dashboard">
                <div className="mq-doctor-error">
                    <span>!</span>
                    <p>{error}</p>
                    <button onClick={fetchDashboard}>
                        Try again
                    </button>
                </div>
            </div>
        );
    }

    const todayAppointments = dashboard?.todayAppointments || [];
    const upcomingAppointments = dashboard?.upcomingAppointments || [];
    const doctor = dashboard?.doctor;

    return (
        <div className="mq-doctor-dashboard">
            <div className="mq-doctor-dashboard-container">

                {/* Welcome header */}
                <div className="mq-doctor-welcome">
                    <div className="mq-doctor-welcome-identity">

                        {doctor?.profileImage ? (
                            <img
                                src={doctor.profileImage}
                                alt={`Dr. ${doctor.name}`}
                                className="mq-doctor-profile-image"
                            />
                        ) : (
                            <div className="mq-doctor-profile-image mq-doctor-profile-initials">
                                {getInitials(doctor?.name || user?.name || 'Doctor')}
                            </div>
                        )}

                        <div>
                            <span className="mq-doctor-eyebrow">
                                DOCTOR PORTAL / OVERVIEW
                            </span>

                            <h2>
                                Welcome, Dr. {doctor?.name || user?.name}!
                            </h2>

                            <p>
                                Here's an overview of your appointments and daily schedule.
                            </p>
                        </div>
                    </div>

                    <div className="mq-doctor-header-actions">

                        <Link
                            to="/doctor/queue"
                            className="mq-doctor-primary-btn"
                        >
                            Manage Live Queue →
                        </Link>

                        <Link
                            to="/doctor/availability"
                            className="mq-doctor-outline-btn"
                        >
                            + Manage Availability
                        </Link>

                        <Link
                            to="/doctor/appointments"
                            className="mq-doctor-primary-btn"
                        >
                            View Appointments →
                        </Link>

                    </div>
                </div>

                {/* Statistics */}
                <div className="mq-doctor-stats">
                    {cards.map(card => (
                        <div
                            className="mq-doctor-stat-card"
                            key={card.title}
                        >
                            <div>
                                <span className="mq-doctor-stat-title">
                                    {card.title}
                                </span>

                                <h3>{card.value ?? 0}</h3>
                            </div>

                            <div className={`mq-doctor-stat-icon ${card.className}`}>
                                {card.icon}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Today's appointments */}
                <section className="mq-doctor-table-card">
                    <div className="mq-doctor-table-header">
                        <div>
                            <h3>Today's Appointments</h3>
                            <p>Patients scheduled for today</p>
                        </div>

                        <span className="mq-doctor-count">
                            {todayAppointments.length} Appointments
                        </span>
                    </div>

                    {todayAppointments.length > 0 ? (
                        <div className="mq-doctor-table-wrapper">
                            <table className="mq-doctor-table">
                                <thead>
                                    <tr>
                                        <th>Patient</th>
                                        <th>Time</th>
                                        <th>Token</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {todayAppointments.map(appointment => (
                                        <tr key={appointment._id}>
                                            <td>
                                                <div className="mq-doctor-patient">
                                                    <div className="mq-doctor-patient-avatar">
                                                        {appointment.patient?.name
                                                            ?.charAt(0)
                                                            ?.toUpperCase() || 'P'}
                                                    </div>

                                                    <div>
                                                        <strong>
                                                            {appointment.patient?.name || 'Patient'}
                                                        </strong>
                                                        <small>
                                                            {appointment.patient?.email || ''}
                                                        </small>
                                                    </div>
                                                </div>
                                            </td>

                                            <td>{appointment.appointmentTime}</td>

                                            <td>
                                                <span className="mq-doctor-token">
                                                    #{appointment.tokenNumber}
                                                </span>
                                            </td>

                                            <td>
                                                <span className={`mq-doctor-status ${getStatusClass(appointment.status)}`}>
                                                    {appointment.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="mq-doctor-empty">
                            <div>▦</div>
                            <h4>No appointments today</h4>
                            <p>You don't have any patients scheduled for today.</p>
                        </div>
                    )}
                </section>

                {/* Upcoming appointments */}
                <section className="mq-doctor-table-card">
                    <div className="mq-doctor-table-header">
                        <div>
                            <h3>Upcoming Appointments</h3>
                            <p>Your next scheduled patient visits</p>
                        </div>

                        <Link
                            to="/doctor/appointments"
                            className="mq-doctor-view-link"
                        >
                            View all →
                        </Link>
                    </div>

                    {upcomingAppointments.length > 0 ? (
                        <div className="mq-doctor-table-wrapper">
                            <table className="mq-doctor-table">
                                <thead>
                                    <tr>
                                        <th>Patient</th>
                                        <th>Date</th>
                                        <th>Time</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {upcomingAppointments.map(appointment => (
                                        <tr key={appointment._id}>
                                            <td>
                                                <div className="mq-doctor-patient">
                                                    <div className="mq-doctor-patient-avatar">
                                                        {appointment.patient?.name
                                                            ?.charAt(0)
                                                            ?.toUpperCase() || 'P'}
                                                    </div>

                                                    <strong>
                                                        {appointment.patient?.name || 'Patient'}
                                                    </strong>
                                                </div>
                                            </td>

                                            <td>{formatDate(appointment.appointmentDate)}</td>

                                            <td>{appointment.appointmentTime}</td>

                                            <td>
                                                <span className={`mq-doctor-status ${getStatusClass(appointment.status)}`}>
                                                    {appointment.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="mq-doctor-empty">
                            <div>◷</div>
                            <h4>No upcoming appointments</h4>
                            <p>Your upcoming patient visits will appear here.</p>
                        </div>
                    )}
                </section>

            </div>
        </div>
    );
}

export default DoctorDashboard;
