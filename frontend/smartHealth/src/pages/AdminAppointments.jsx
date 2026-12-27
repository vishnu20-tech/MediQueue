
import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';


const API = axios.create({
    baseURL: import.meta.env.MEDIQUEUE_API_URL || 'http://localhost:3000',
    withCredentials: true
});

function AdminAppointments() {
    const [appointments, setAppointments] = useState([]);
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('All');
    const [loading, setLoading] = useState(true);
    const [cancellingId, setCancellingId] = useState(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const fetchAppointments = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await API.get('/admin/appointments');

            setAppointments(response.data.appointments || []);
        } catch (err) {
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

    const handleCancel = async (id) => {
        if (!window.confirm('Are you sure you want to cancel this appointment?')) {
            return;
        }

        try {
            setCancellingId(id);
            setError('');
            setSuccess('');

            await API.patch(`/admin/appointments/${id}/cancel`);

            setAppointments(prev =>
                prev.map(appointment =>
                    appointment._id === id
                        ? { ...appointment, status: 'Cancelled' }
                        : appointment
                )
            );

            setSuccess('Appointment cancelled successfully.');
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to cancel appointment.'
            );
        } finally {
            setCancellingId(null);
        }
    };

    const filteredAppointments = useMemo(() => {
        return appointments.filter(appointment => {
            const patient = appointment.patient?.name || '';
            const doctor = appointment.doctor?.name || '';

            const matchesSearch =
                patient.toLowerCase().includes(search.toLowerCase()) ||
                doctor.toLowerCase().includes(search.toLowerCase());

            const matchesStatus =
                filter === 'All' || appointment.status === filter;

            return matchesSearch && matchesStatus;
        });
    }, [appointments, search, filter]);

    const stats = {
        total: appointments.length,
        pending: appointments.filter(a => a.status === 'Pending').length,
        confirmed: appointments.filter(a => a.status === 'Confirmed').length,
        completed: appointments.filter(a => a.status === 'Completed').length,
        cancelled: appointments.filter(a => a.status === 'Cancelled').length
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

    const statusClass = (status) => {
        return status?.toLowerCase() || 'pending';
    };

    return (
        <div className="mq-admin-appt-page">

            <div className="mq-admin-appt-header">
                <div>
                    <span className="mq-admin-appt-eyebrow">
                        ADMINISTRATION
                    </span>

                    <h1>Appointments</h1>

                    <p>
                        Monitor and manage all hospital appointments.
                    </p>
                </div>

                <button
                    className="mq-admin-appt-refresh"
                    onClick={fetchAppointments}
                    disabled={loading}
                >
                    ↻ Refresh
                </button>
            </div>

            {error && (
                <div className="mq-admin-appt-alert error">
                    {error}
                </div>
            )}

            {success && (
                <div className="mq-admin-appt-alert success">
                    {success}
                </div>
            )}

            <div className="mq-admin-appt-stats">

                <div className="mq-admin-appt-stat">
                    <span>Total Appointments</span>
                    <h2>{stats.total}</h2>
                </div>

                <div className="mq-admin-appt-stat">
                    <span>Pending</span>
                    <h2>{stats.pending}</h2>
                </div>

                <div className="mq-admin-appt-stat">
                    <span>Confirmed</span>
                    <h2>{stats.confirmed}</h2>
                </div>

                <div className="mq-admin-appt-stat">
                    <span>Completed</span>
                    <h2>{stats.completed}</h2>
                </div>

                <div className="mq-admin-appt-stat">
                    <span>Cancelled</span>
                    <h2>{stats.cancelled}</h2>
                </div>

            </div>

            <div className="mq-admin-appt-toolbar">

                <input
                    type="text"
                    placeholder="Search patient or doctor..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                />

                <select
                    value={filter}
                    onChange={e => setFilter(e.target.value)}
                >
                    <option value="All">All Statuses</option>
                    <option value="Pending">Pending</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                </select>

            </div>

            <div className="mq-admin-appt-list">

                {loading ? (
                    <div className="mq-admin-appt-empty">
                        Loading appointments...
                    </div>
                ) : filteredAppointments.length === 0 ? (
                    <div className="mq-admin-appt-empty">
                        <h3>No appointments found</h3>
                        <p>Try changing your search or filters.</p>
                    </div>
                ) : (
                    filteredAppointments.map(appointment => (
                        <div
                            className="mq-admin-appt-card"
                            key={appointment._id}
                        >

                            <div className="mq-admin-appt-card-top">

                                <div>
                                    <span className="mq-admin-appt-label">
                                        PATIENT
                                    </span>

                                    <h3>
                                        {appointment.patient?.name || 'Unknown Patient'}
                                    </h3>

                                    <p>
                                        {appointment.patient?.email || '—'}
                                    </p>
                                </div>

                                <span className={`mq-admin-appt-status ${statusClass(appointment.status)}`}>
                                    {appointment.status}
                                </span>

                            </div>

                            <div className="mq-admin-appt-details">

                                <div>
                                    <span>Doctor</span>
                                    <strong>
                                        Dr. {appointment.doctor?.name || 'Unknown'}
                                    </strong>
                                    <small>
                                        {appointment.doctor?.specialization || '—'}
                                    </small>
                                </div>

                                <div>
                                    <span>Date</span>
                                    <strong>
                                        {formatDate(appointment.appointmentDate)}
                                    </strong>
                                </div>

                                <div>
                                    <span>Time</span>
                                    <strong>
                                        {formatTime(appointment.appointmentTime)}
                                    </strong>
                                </div>

                                <div>
                                    <span>Token Number</span>
                                    <strong>
                                        #{appointment.tokenNumber ?? '—'}
                                    </strong>
                                </div>

                            </div>

                            {appointment.reason && (
                                <div className="mq-admin-appt-reason">
                                    <span>Reason:</span> {appointment.reason}
                                </div>
                            )}

                            <div className="mq-admin-appt-footer">

                                <span>
                                    Appointment ID: {appointment._id.slice(-8)}
                                </span>

                                {['Pending', 'Confirmed'].includes(appointment.status) && (
                                    <button
                                        className="mq-admin-appt-cancel"
                                        onClick={() => handleCancel(appointment._id)}
                                        disabled={cancellingId === appointment._id}
                                    >
                                        {cancellingId === appointment._id
                                            ? 'Cancelling...'
                                            : 'Cancel Appointment'}
                                    </button>
                                )}

                            </div>

                        </div>
                    ))
                )}

            </div>

            {!loading && filteredAppointments.length > 0 && (
                <p className="mq-admin-appt-count">
                    Showing {filteredAppointments.length} of {appointments.length} appointments
                </p>
            )}

        </div>
    );
}

export default AdminAppointments;
