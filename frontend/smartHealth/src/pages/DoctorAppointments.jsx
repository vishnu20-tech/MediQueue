
import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';

const API = axios.create({
    baseURL: import.meta.env.MEDIQUEUE_API_URL || 'http://localhost:3000',
    withCredentials: true
});

const FILTERS = [
    'All',
    'Pending',
    'Confirmed',
    'Completed',
    'Cancelled'
];

function DoctorAppointments() {
    const [appointments, setAppointments] = useState([]);
    const [filter, setFilter] = useState('All');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [updatingId, setUpdatingId] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const fetchAppointments = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await API.get('/doctor/appointments');

            setAppointments(response.data.appointments || []);
        } catch (err) {
            console.error(err);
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

    const updateStatus = async (id, status) => {
        const action = status === 'Cancelled'
            ? 'reject'
            : status === 'Confirmed'
                ? 'confirm'
                : 'mark as completed';

        if (!window.confirm(
            `Are you sure you want to ${action} this appointment?`
        )) {
            return;
        }

        try {
            setUpdatingId(id);
            setError('');
            setSuccess('');

            const response = await API.patch(
                `/doctor/appointments/${id}/status`,
                { status }
            );

            setSuccess(
                response.data.message ||
                'Appointment updated successfully.'
            );

            await fetchAppointments();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to update appointment.'
            );
        } finally {
            setUpdatingId('');
        }
    };

    const formatDate = (date) => {
        if (!date) return 'Date unavailable';

        return new Date(date).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    const formatTime = (time) => {
        if (!time) return 'Not specified';

        const [hours, minutes] = time.split(':');
        const date = new Date();

        date.setHours(Number(hours), Number(minutes), 0, 0);

        return date.toLocaleTimeString('en-IN', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
    };

    const stats = {
        total: appointments.length,
        pending: appointments.filter(a => a.status === 'Pending').length,
        confirmed: appointments.filter(a => a.status === 'Confirmed').length,
        completed: appointments.filter(a => a.status === 'Completed').length,
        cancelled: appointments.filter(a => a.status === 'Cancelled').length
    };

    const filteredAppointments = useMemo(() => {
        return appointments.filter(appointment => {
            const patientName = appointment.patient?.name || '';
            const patientEmail = appointment.patient?.email || '';

            const searchText = search.toLowerCase();

            const matchesSearch =
                patientName.toLowerCase().includes(searchText) ||
                patientEmail.toLowerCase().includes(searchText);

            const matchesFilter =
                filter === 'All' || appointment.status === filter;

            return matchesSearch && matchesFilter;
        });
    }, [appointments, filter, search]);

    const getStatusClass = (status) => {
        const classes = {
            Pending: 'pending',
            Confirmed: 'confirmed',
            Completed: 'completed',
            Cancelled: 'cancelled'
        };

        return classes[status] || '';
    };

    const statCards = [
        {
            label: 'Total appointments',
            value: stats.total,
            icon: '▦',
            type: 'total'
        },
        {
            label: 'Pending',
            value: stats.pending,
            icon: '◷',
            type: 'pending'
        },
        {
            label: 'Confirmed',
            value: stats.confirmed,
            icon: '✓',
            type: 'confirmed'
        },
        {
            label: 'Completed',
            value: stats.completed,
            icon: '✔',
            type: 'completed'
        }
    ];

    return (
        <div className="mq-doctor-appt-page">
            <div className="mq-doctor-appt-container">

                {/* Header */}
                <header className="mq-doctor-appt-header">
                    <div>
                        <span className="mq-doctor-appt-eyebrow">
                            DOCTOR PORTAL / APPOINTMENTS
                        </span>

                        <h1>My Appointments</h1>

                        <p>
                            Review patient bookings and manage your consultations.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="mq-doctor-appt-refresh"
                        onClick={fetchAppointments}
                        disabled={loading}
                    >
                        <span>↻</span>
                        Refresh
                    </button>
                </header>

                {/* Alerts */}
                {error && (
                    <div className="mq-doctor-appt-alert error">
                        <span>!</span>
                        <p>{error}</p>

                        <button
                            type="button"
                            onClick={fetchAppointments}
                        >
                            Retry
                        </button>

                        <button
                            type="button"
                            className="mq-doctor-appt-dismiss"
                            onClick={() => setError('')}
                            aria-label="Dismiss error"
                        >
                            ×
                        </button>
                    </div>
                )}

                {success && (
                    <div className="mq-doctor-appt-alert success">
                        <span>✓</span>
                        <p>{success}</p>

                        <button
                            type="button"
                            className="mq-doctor-appt-dismiss"
                            onClick={() => setSuccess('')}
                            aria-label="Dismiss success"
                        >
                            ×
                        </button>
                    </div>
                )}

                {/* Statistics */}
                <div className="mq-doctor-appt-stats">
                    {statCards.map(card => (
                        <div
                            className="mq-doctor-appt-stat-card"
                            key={card.type}
                        >
                            <div className={`mq-doctor-appt-stat-icon ${card.type}`}>
                                {card.icon}
                            </div>

                            <div>
                                <span>{card.label}</span>
                                <h2>{card.value}</h2>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Toolbar */}
                <section className="mq-doctor-appt-toolbar">

                    <div className="mq-doctor-appt-toolbar-heading">
                        <div>
                            <h2>Patient Appointments</h2>
                            <p>
                                Search and manage your appointment requests.
                            </p>
                        </div>
                    </div>

                    <div className="mq-doctor-appt-search">
                        <span>⌕</span>

                        <input
                            type="text"
                            placeholder="Search patient name or email..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />

                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch('')}
                                aria-label="Clear search"
                            >
                                ×
                            </button>
                        )}
                    </div>

                    <div className="mq-doctor-appt-filters">
                        {FILTERS.map(status => {
                            const count = status === 'All'
                                ? stats.total
                                : appointments.filter(
                                    a => a.status === status
                                ).length;

                            return (
                                <button
                                    type="button"
                                    key={status}
                                    className={filter === status ? 'active' : ''}
                                    onClick={() => setFilter(status)}
                                >
                                    {status}
                                    <span>{count}</span>
                                </button>
                            );
                        })}
                    </div>
                </section>

                {/* Appointment Results */}
                {loading ? (
                    <div className="mq-doctor-appt-state">
                        <span className="mq-doctor-appt-spinner"></span>
                        <p>Loading appointments...</p>
                    </div>
                ) : filteredAppointments.length === 0 ? (
                    <div className="mq-doctor-appt-state">
                        <div className="mq-doctor-appt-empty-icon">▦</div>

                        <h3>No appointments found</h3>

                        <p>
                            {search
                                ? 'Try another patient name or email.'
                                : `You don't have any ${filter.toLowerCase()} appointments.`}
                        </p>

                        {(search || filter !== 'All') && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch('');
                                    setFilter('All');
                                }}
                            >
                                Clear filters
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="mq-doctor-appt-results">
                            <h3>Appointment Records</h3>

                            <span>
                                Showing {filteredAppointments.length} of {appointments.length}
                            </span>
                        </div>

                        <div className="mq-doctor-appt-list">
                            {filteredAppointments.map(appointment => {
                                const isUpdating =
                                    updatingId === appointment._id;

                                return (
                                    <article
                                        className="mq-doctor-appt-card"
                                        key={appointment._id}
                                    >
                                        {/* Patient information */}
                                        <div className="mq-doctor-appt-card-header">
                                            <div className="mq-doctor-appt-patient">
                                                <div className="mq-doctor-appt-avatar">
                                                    {(appointment.patient?.name || 'P')
                                                        .charAt(0)
                                                        .toUpperCase()}
                                                </div>

                                                <div>
                                                    <h3>
                                                        {appointment.patient?.name || 'Patient'}
                                                    </h3>

                                                    <p>
                                                        <span>✉</span>
                                                        {appointment.patient?.email || 'Email unavailable'}
                                                    </p>
                                                </div>
                                            </div>

                                            <span className={`mq-doctor-appt-status ${getStatusClass(appointment.status)}`}>
                                                {appointment.status}
                                            </span>
                                        </div>

                                        <div className="mq-doctor-appt-divider"></div>

                                        {/* Appointment details */}
                                        <div className="mq-doctor-appt-details">

                                            <div className="mq-doctor-appt-detail">
                                                <span className="mq-doctor-appt-detail-icon">
                                                    ▦
                                                </span>

                                                <div>
                                                    <small>Appointment date</small>
                                                    <strong>
                                                        {formatDate(appointment.appointmentDate)}
                                                    </strong>
                                                </div>
                                            </div>

                                            <div className="mq-doctor-appt-detail">
                                                <span className="mq-doctor-appt-detail-icon">
                                                    ◷
                                                </span>

                                                <div>
                                                    <small>Appointment time</small>
                                                    <strong>
                                                        {formatTime(appointment.appointmentTime)}
                                                    </strong>
                                                </div>
                                            </div>

                                            <div className="mq-doctor-appt-detail">
                                                <span className="mq-doctor-appt-detail-icon">
                                                    #
                                                </span>

                                                <div>
                                                    <small>Token number</small>
                                                    <strong>
                                                        #{appointment.tokenNumber ?? 'N/A'}
                                                    </strong>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Reason */}
                                        {appointment.reason && (
                                            <div className="mq-doctor-appt-reason">
                                                <span>Reason for visit</span>
                                                <p>{appointment.reason}</p>
                                            </div>
                                        )}

                                        {/* Actions */}
                                        <div className="mq-doctor-appt-footer">

                                            {appointment.status === 'Pending' && (
                                                <div className="mq-doctor-appt-actions">
                                                    <button
                                                        type="button"
                                                        className="mq-doctor-appt-confirm"
                                                        disabled={isUpdating}
                                                        onClick={() => updateStatus(
                                                            appointment._id,
                                                            'Confirmed'
                                                        )}
                                                    >
                                                        {isUpdating
                                                            ? 'Updating...'
                                                            : '✓ Confirm appointment'}
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="mq-doctor-appt-reject"
                                                        disabled={isUpdating}
                                                        onClick={() => updateStatus(
                                                            appointment._id,
                                                            'Cancelled'
                                                        )}
                                                    >
                                                        × Reject
                                                    </button>
                                                </div>
                                            )}

                                            {appointment.status === 'Confirmed' && (
                                                <button
                                                    type="button"
                                                    className="mq-doctor-appt-complete"
                                                    disabled={isUpdating}
                                                    onClick={() => updateStatus(
                                                        appointment._id,
                                                        'Completed'
                                                    )}
                                                >
                                                    {isUpdating
                                                        ? 'Updating...'
                                                        : '✓ Mark as completed'}
                                                </button>
                                            )}

                                            {appointment.status === 'Completed' && (
                                                <div className="mq-doctor-appt-final completed">
                                                    ✓ Appointment completed
                                                </div>
                                            )}

                                            {appointment.status === 'Cancelled' && (
                                                <div className="mq-doctor-appt-final cancelled">
                                                    × Appointment cancelled
                                                </div>
                                            )}
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

export default DoctorAppointments;
