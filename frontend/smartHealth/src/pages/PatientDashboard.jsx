
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const API = axios.create({
    baseURL: import.meta.env.MEDIQUEUE_API_URL || 'http://localhost:3000',
    withCredentials: true
});

function PatientDashboard() {
    const { user } = useAuth();

    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchAppointments = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await API.get('/patient/appointments');
            setAppointments(response.data.appointments || []);
        } catch (err) {
            console.error(err);
            setError(
                err.response?.data?.message ||
                'Unable to load your appointments.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAppointments();
    }, []);

    const today = new Date();

    const todayStart = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
    );

    const getAppointmentDate = appointment =>
        new Date(appointment.appointmentDate);

    const isUpcoming = appointment => {
        const date = getAppointmentDate(appointment);

        return (
            date >= todayStart &&
            ['Pending', 'Confirmed'].includes(appointment.status)
        );
    };

    const upcomingAppointments = appointments
        .filter(isUpcoming)
        .sort((a, b) =>
            getAppointmentDate(a) - getAppointmentDate(b) ||
            (a.appointmentTime || '').localeCompare(b.appointmentTime || '')
        );

    const completedAppointments = appointments.filter(
        appointment => appointment.status === 'Completed'
    );

    const pendingAppointments = appointments.filter(
        appointment => appointment.status === 'Pending'
    );

    const confirmedAppointments = appointments.filter(
        appointment => appointment.status === 'Confirmed'
    );

    const cancelledAppointments = appointments.filter(
        appointment => appointment.status === 'Cancelled'
    );

    const recentAppointments = [...appointments]
        .sort((a, b) =>
            new Date(b.createdAt || b.appointmentDate) -
            new Date(a.createdAt || a.appointmentDate)
        )
        .slice(0, 5);

    const nextAppointment = upcomingAppointments[0];

    const formatDate = date => {
        if (!date) return 'N/A';

        return new Date(date).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    };

    const formatTime = time => {
        if (!time) return 'N/A';

        const [hours, minutes] = time.split(':');
        const date = new Date();

        date.setHours(Number(hours), Number(minutes), 0);

        return date.toLocaleTimeString('en-IN', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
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

    const getStatusClass = status => {
        switch (status) {
            case 'Confirmed':
                return 'confirmed';
            case 'Pending':
                return 'pending';
            case 'Completed':
                return 'completed';
            case 'Cancelled':
                return 'cancelled';
            default:
                return '';
        }
    };

    const DoctorAvatar = ({ doctor, className }) => {
        if (doctor?.profileImage) {
            return (
                <img
                    src={doctor.profileImage}
                    alt={`Dr. ${doctor.name || 'Doctor'}`}
                    className={className}
                />
            );
        }

        return (
            <div className={`${className} mq-patient-doctor-initials`}>
                {getInitials(doctor?.name || 'Doctor')}
            </div>
        );
    };

    const stats = [
        {
            title: 'Total appointments',
            value: appointments.length,
            icon: '▦'
        },
        {
            title: 'Upcoming appointments',
            value: upcomingAppointments.length,
            icon: '◷'
        },
        {
            title: 'Completed appointments',
            value: completedAppointments.length,
            icon: '✓'
        }
    ];

    const greeting = today.getHours() < 12
        ? 'morning'
        : today.getHours() < 17
            ? 'afternoon'
            : 'evening';

    return (
        <main className="mq-patient-page">
            <div className="mq-patient-container">

                {/* Dashboard Header */}
                <section className="mq-patient-header">
                    <div>
                        <span className="mq-patient-eyebrow">
                            PATIENT PORTAL
                        </span>

                        <h1>
                            Good {greeting}, {user?.name || 'Patient'}
                        </h1>

                        <p>
                            Here's an overview of your healthcare appointments.
                        </p>
                    </div>

                    <div className="mq-patient-date">
                        <span>▦</span>
                        {today.toLocaleDateString('en-IN', {
                            weekday: 'long',
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric'
                        })}
                    </div>
                </section>

                {/* Error Message */}
                {error && (
                    <div className="mq-patient-error">
                        <div>
                            <strong>Unable to load appointments</strong>
                            <p>{error}</p>
                        </div>

                        <button onClick={fetchAppointments}>
                            ↻ Retry
                        </button>
                    </div>
                )}

                {/* Statistics */}
                <section className="mq-patient-stats">
                    {stats.map(stat => (
                        <div className="mq-patient-stat-card" key={stat.title}>
                            <div className="mq-patient-stat-icon">
                                {stat.icon}
                            </div>

                            <div>
                                <p>{stat.title}</p>
                                <h2>
                                    {loading ? '—' : stat.value}
                                </h2>
                            </div>
                        </div>
                    ))}
                </section>

                {/* Quick Actions */}
                <section className="mq-patient-actions">
                    <div>
                        <span className="mq-patient-eyebrow">
                            YOUR HEALTHCARE
                        </span>

                        <h2>Manage your healthcare</h2>

                        <p>
                            Find a specialist or review your existing bookings.
                        </p>
                    </div>

                    <div className="mq-patient-action-buttons">
                        <Link
                            to="/doctors"
                            className="mq-patient-primary-btn"
                        >
                            + Find a doctor
                        </Link>

                        <Link
                            to="/patient/appointments"
                            className="mq-patient-secondary-btn"
                        >
                            My appointments →
                        </Link>
                    </div>
                </section>

                {/* Next Appointment */}
                <section className="mq-patient-section">
                    <div className="mq-patient-section-heading">
                        <div>
                            <span className="mq-patient-eyebrow">
                                YOUR SCHEDULE
                            </span>
                            <h2>Next appointment</h2>
                        </div>

                        <Link to="/patient/appointments">
                            All appointments →
                        </Link>
                    </div>

                    {loading ? (
                        <div className="mq-patient-empty">
                            <div className="mq-patient-loader"></div>
                            <p>Loading appointment details...</p>
                        </div>
                    ) : nextAppointment ? (
                        <div className="mq-patient-next-card">

                            <DoctorAvatar
                                doctor={nextAppointment.doctor}
                                className="mq-patient-doctor-avatar"
                            />

                            <div className="mq-patient-next-info">
                                <h3>
                                    Dr. {nextAppointment.doctor?.name || 'Doctor'}
                                </h3>

                                <p>
                                    {nextAppointment.doctor?.specialization ||
                                        'Medical Consultation'}
                                </p>

                                <div className="mq-patient-meta">
                                    <span>
                                        ▦ {formatDate(nextAppointment.appointmentDate)}
                                    </span>

                                    <span>
                                        ◷ {formatTime(nextAppointment.appointmentTime)}
                                    </span>
                                </div>
                            </div>

                            <div className="mq-patient-next-actions">
                                <span className={`mq-patient-status ${getStatusClass(nextAppointment.status)}`}>
                                    {nextAppointment.status}
                                </span>

                                <Link to="/patient/appointments">
                                    View appointment
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <div className="mq-patient-empty">
                            <div className="mq-patient-empty-icon">▦</div>

                            <h3>No upcoming appointments</h3>

                            <p>
                                You don't have any scheduled consultations.
                            </p>

                            <Link
                                to="/doctors"
                                className="mq-patient-primary-btn"
                            >
                                Find a doctor
                            </Link>
                        </div>
                    )}
                </section>

                {/* Bottom Dashboard */}
                <div className="mq-patient-bottom-grid">

                    {/* Appointment Overview */}
                    <section className="mq-patient-panel">
                        <div className="mq-patient-panel-heading">
                            <div>
                                <h2>Appointment overview</h2>
                                <p>Breakdown by current status</p>
                            </div>
                        </div>

                        {loading ? (
                            <div className="mq-patient-panel-loading">
                                Loading...
                            </div>
                        ) : (
                            <div className="mq-patient-overview-list">

                                <div className="mq-patient-overview-item">
                                    <span>
                                        <i className="mq-status-dot pending"></i>
                                        Pending
                                    </span>
                                    <strong>{pendingAppointments.length}</strong>
                                </div>

                                <div className="mq-patient-overview-item">
                                    <span>
                                        <i className="mq-status-dot confirmed"></i>
                                        Confirmed
                                    </span>
                                    <strong>{confirmedAppointments.length}</strong>
                                </div>

                                <div className="mq-patient-overview-item">
                                    <span>
                                        <i className="mq-status-dot completed"></i>
                                        Completed
                                    </span>
                                    <strong>{completedAppointments.length}</strong>
                                </div>

                                <div className="mq-patient-overview-item">
                                    <span>
                                        <i className="mq-status-dot cancelled"></i>
                                        Cancelled
                                    </span>
                                    <strong>{cancelledAppointments.length}</strong>
                                </div>

                            </div>
                        )}

                        <Link
                            to="/patient/appointments"
                            className="mq-patient-panel-link"
                        >
                            View appointment history →
                        </Link>
                    </section>

                    {/* Recent Appointments */}
                    <section className="mq-patient-panel">
                        <div className="mq-patient-panel-heading">
                            <div>
                                <h2>Recent appointments</h2>
                                <p>Your latest booking activity</p>
                            </div>

                            <Link
                                to="/patient/appointments"
                                className="mq-patient-view-all"
                            >
                                View all
                            </Link>
                        </div>

                        {loading ? (
                            <div className="mq-patient-panel-loading">
                                Loading appointments...
                            </div>
                        ) : recentAppointments.length === 0 ? (
                            <div className="mq-patient-recent-empty">
                                <h3>No appointments yet</h3>
                                <p>
                                    Your recent bookings will appear here.
                                </p>
                                <Link to="/doctors">Browse doctors →</Link>
                            </div>
                        ) : (
                            <div className="mq-patient-recent-list">
                                {recentAppointments.map(appointment => (
                                    <div
                                        className="mq-patient-recent-item"
                                        key={appointment._id}
                                    >
                                        <DoctorAvatar
                                            doctor={appointment.doctor}
                                            className="mq-patient-recent-avatar"
                                        />

                                        <div className="mq-patient-recent-info">
                                            <h3>
                                                Dr. {appointment.doctor?.name || 'Doctor'}
                                            </h3>

                                            <span>
                                                {appointment.doctor?.specialization ||
                                                    'Medical Consultation'}
                                            </span>

                                            <small>
                                                {formatDate(appointment.appointmentDate)}
                                                {' · '}
                                                {formatTime(appointment.appointmentTime)}
                                            </small>
                                        </div>

                                        <span className={`mq-patient-status ${getStatusClass(appointment.status)}`}>
                                            {appointment.status}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                </div>
            </div>
        </main>
    );
}

export default PatientDashboard;
