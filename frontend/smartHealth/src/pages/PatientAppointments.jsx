import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

const API = axios.create({
    baseURL: import.meta.env.MEDIQUEUE_API_URL || 'http://localhost:3000',
    withCredentials: true
});

function getInitials(name = '') {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(word => word[0].toUpperCase())
        .join('');
}

function DoctorAvatar({ doctor }) {
    if (doctor?.profileImage) {
        return (
            <img
                src={doctor.profileImage}
                alt={`Dr. ${doctor.name || 'Doctor'}`}
                className="mq-appointment-avatar"
            />
        );
    }

    return (
        <div className="mq-appointment-avatar">
            {getInitials(doctor?.name || 'Doctor')}
        </div>
    );
}

function PatientAppointments() {
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [cancellingId, setCancellingId] = useState(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const fetchAppointments = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await API.get('/patient/appointments');

            setAppointments(response.data.appointments || []);

        } catch (err) {
            console.error('Fetch appointments error:', err);

            setError(
                err.response?.data?.message ||
                'Unable to load appointments.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAppointments();
    }, []);

    const handleCancel = async (appointmentId) => {
        const confirmed = window.confirm(
            'Are you sure you want to cancel this appointment?'
        );

        if (!confirmed) return;

        try {
            setCancellingId(appointmentId);
            setError('');
            setSuccess('');

            const response = await API.patch(
                `/patient/appointments/${appointmentId}/cancel`
            );

            setAppointments(previous =>
                previous.map(appointment =>
                    appointment._id === appointmentId
                        ? {
                            ...appointment,
                            status: 'Cancelled',
                            queueStatus: 'Skipped'
                        }
                        : appointment
                )
            );

            setSuccess(
                response.data.message ||
                'Appointment cancelled successfully.'
            );

        } catch (err) {
            console.error('Cancel appointment error:', err);

            setError(
                err.response?.data?.message ||
                'Unable to cancel appointment.'
            );
        } finally {
            setCancellingId(null);
        }
    };

    const getStatusClass = (status) => {
        switch (status) {
            case 'Pending':
                return 'pending';
            case 'Confirmed':
                return 'confirmed';
            case 'Completed':
                return 'completed';
            case 'Cancelled':
                return 'cancelled';
            default:
                return '';
        }
    };

    const formatDate = (date) => {
        if (!date) return 'N/A';

        return new Date(date).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
    };

    const formatTime = (time) => {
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

    const upcomingCount = appointments.filter(
        appointment =>
            ['Pending', 'Confirmed'].includes(appointment.status)
    ).length;

    const completedCount = appointments.filter(
        appointment => appointment.status === 'Completed'
    ).length;

    const cancelledCount = appointments.filter(
        appointment => appointment.status === 'Cancelled'
    ).length;

    if (loading) {
        return (
            <div className="mq-appointments-loading">
                <div className="mq-patient-loader"></div>
                <p>Loading your appointments...</p>
            </div>
        );
    }

    return (
        <main className="mq-appointments-page">
            <div className="mq-appointments-container">

                <section className="mq-appointments-header">
                    <div>
                        <span className="mq-patient-eyebrow">
                            PATIENT PORTAL / APPOINTMENTS
                        </span>

                        <h1>My appointments</h1>

                        <p>
                            Keep track of your consultations and manage your bookings.
                        </p>
                    </div>

                    <Link
                        to="/doctors"
                        className="mq-appointments-book-btn"
                    >
                        + Book appointment
                    </Link>
                </section>

                {error && (
                    <div className="mq-appointments-alert error">
                        <span>{error}</span>

                        <button
                            type="button"
                            onClick={() => setError('')}
                            aria-label="Dismiss error"
                        >
                            ×
                        </button>
                    </div>
                )}

                {success && (
                    <div className="mq-appointments-alert success">
                        <span>{success}</span>

                        <button
                            type="button"
                            onClick={() => setSuccess('')}
                            aria-label="Dismiss success"
                        >
                            ×
                        </button>
                    </div>
                )}

                <section className="mq-appointments-stats">

                    <div className="mq-appointments-stat-card">
                        <div className="mq-appointments-stat-icon">▦</div>
                        <div>
                            <span>Total appointments</span>
                            <strong>{appointments.length}</strong>
                        </div>
                    </div>

                    <div className="mq-appointments-stat-card">
                        <div className="mq-appointments-stat-icon upcoming">◷</div>
                        <div>
                            <span>Upcoming / Active</span>
                            <strong>{upcomingCount}</strong>
                        </div>
                    </div>

                    <div className="mq-appointments-stat-card">
                        <div className="mq-appointments-stat-icon completed">✓</div>
                        <div>
                            <span>Completed</span>
                            <strong>{completedCount}</strong>
                        </div>
                    </div>

                    <div className="mq-appointments-stat-card">
                        <div className="mq-appointments-stat-icon cancelled">×</div>
                        <div>
                            <span>Cancelled</span>
                            <strong>{cancelledCount}</strong>
                        </div>
                    </div>

                </section>

                <div className="mq-appointments-list-heading">
                    <div>
                        <span className="mq-patient-eyebrow">
                            YOUR RECORDS
                        </span>
                        <h2>Appointment history</h2>
                    </div>

                    <span className="mq-appointments-count">
                        {appointments.length} records
                    </span>
                </div>

                {appointments.length === 0 ? (
                    <section className="mq-appointments-empty">
                        <div className="mq-appointments-empty-icon">▦</div>

                        <h3>No appointments yet</h3>

                        <p>
                            You haven't booked any appointments.
                            Find a doctor and schedule your first visit.
                        </p>

                        <Link
                            to="/doctors"
                            className="mq-appointments-book-btn"
                        >
                            Find doctors →
                        </Link>
                    </section>
                ) : (
                    <div className="mq-appointments-list">

                        {appointments.map(appointment => (
                            <article
                                className="mq-appointment-card"
                                key={appointment._id}
                            >

                                <div className="mq-appointment-card-header">

                                    <div className="mq-appointment-doctor">

                                        <DoctorAvatar
                                            doctor={appointment.doctor}
                                        />

                                        <div>
                                            <h3>
                                                Dr. {appointment.doctor?.name || 'Doctor'}
                                            </h3>

                                            <p>
                                                {appointment.doctor?.specialization ||
                                                    'Specialization unavailable'}
                                            </p>
                                        </div>

                                    </div>

                                    <span
                                        className={`mq-appointment-status ${getStatusClass(appointment.status)}`}
                                    >
                                        {appointment.status}
                                    </span>

                                </div>

                                <div className="mq-appointment-divider"></div>

                                <div className="mq-appointment-details">

                                    <div className="mq-appointment-detail">
                                        <span className="mq-appointment-detail-icon">▦</span>
                                        <div>
                                            <small>Appointment date</small>
                                            <strong>
                                                {formatDate(appointment.appointmentDate)}
                                            </strong>
                                        </div>
                                    </div>

                                    <div className="mq-appointment-detail">
                                        <span className="mq-appointment-detail-icon">◷</span>
                                        <div>
                                            <small>Appointment time</small>
                                            <strong>
                                                {formatTime(appointment.appointmentTime)}
                                            </strong>
                                        </div>
                                    </div>

                                    <div className="mq-appointment-detail">
                                        <span className="mq-appointment-detail-icon">#</span>
                                        <div>
                                            <small>Token number</small>
                                            <strong>
                                                {appointment.tokenNumber ?? 'N/A'}
                                            </strong>
                                        </div>
                                    </div>

                                    <div className="mq-appointment-detail">
                                        <span className="mq-appointment-detail-icon">✎</span>
                                        <div>
                                            <small>Reason for visit</small>
                                            <strong>
                                                {appointment.reason || 'General consultation'}
                                            </strong>
                                        </div>
                                    </div>

                                </div>

                                <div className="mq-appointment-card-footer">

                                    {['Pending', 'Confirmed'].includes(appointment.status) &&
                                        appointment.queueStatus !== 'Skipped' && (
                                            <Link
                                                to={`/patient/queue/${appointment._id}`}
                                                className="mq-primary-btn"
                                            >
                                                View Live Queue →
                                            </Link>
                                        )}

                                    {['Pending', 'Confirmed'].includes(appointment.status) && (
                                        <button
                                            type="button"
                                            className="mq-appointment-cancel-btn"
                                            onClick={() => handleCancel(appointment._id)}
                                            disabled={cancellingId === appointment._id}
                                        >
                                            {cancellingId === appointment._id
                                                ? 'Cancelling...'
                                                : '× Cancel appointment'}
                                        </button>
                                    )}

                                    {appointment.status === 'Cancelled' && (
                                        <div className="mq-appointment-notice cancelled">
                                            This appointment has been cancelled.
                                        </div>
                                    )}

                                    {appointment.status === 'Completed' && (
                                        <div className="mq-appointment-notice completed">
                                            Appointment completed successfully.
                                        </div>
                                    )}

                                </div>

                            </article>
                        ))}

                    </div>
                )}

            </div>
        </main>
    );
}

export default PatientAppointments;
