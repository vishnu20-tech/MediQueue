
import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';

const API = axios.create({
    baseURL: import.meta.env.MEDIQUEUE_API_URL || 'http://localhost:3000',
    withCredentials: true
});

function DoctorQueue() {
    const [schedules, setSchedules] = useState([]);
    const [selectedSchedule, setSelectedSchedule] = useState('');
    const [queue, setQueue] = useState(null);

    const [loading, setLoading] = useState(true);
    const [queueLoading, setQueueLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    // Load doctor's schedules
    const fetchSchedules = useCallback(async () => {
        try {
            setLoading(true);
            setError('');

            const response = await API.get('/doctor/schedules');

            const scheduleList =
                response.data.schedules ||
                response.data.data ||
                [];

            setSchedules(scheduleList);

            if (scheduleList.length > 0) {
                setSelectedSchedule(previous =>
                    scheduleList.some(item => item._id === previous)
                        ? previous
                        : scheduleList[0]._id
                );
            } else {
                setSelectedSchedule('');
                setQueue(null);
            }
        } catch (error) {
            console.error('Fetch schedules error:', error);
            setError(
                error.response?.data?.message ||
                'Unable to load schedules.'
            );
        } finally {
            setLoading(false);
        }
    }, []);

    // Load queue for selected schedule
    const fetchQueue = useCallback(async () => {
        if (!selectedSchedule) {
            setQueue(null);
            return;
        }

        try {
            setQueueLoading(true);
            setError('');

            const response = await API.get(
                `/doctor/queue/${selectedSchedule}`
            );

            setQueue(response.data);
            console.log('Queue API:', response.data);
        } catch (error) {
            console.error('Fetch queue error:', error);
            setError(
                error.response?.data?.message ||
                'Unable to load queue details.'
            );
        } finally {
            setQueueLoading(false);
        }
    }, [selectedSchedule]);

    useEffect(() => {
        fetchSchedules();
    }, [fetchSchedules]);

    useEffect(() => {
        fetchQueue();
    }, [fetchQueue]);

    // Call next patient
    const handleCallNext = async () => {
        if (!selectedSchedule) return;

        try {
            setActionLoading(true);
            setMessage('');
            setError('');

            const response = await API.post(
                `/doctor/queue/${selectedSchedule}/next`
            );

            setMessage(
                response.data.message || 'Next patient called successfully.'
            );

            await fetchQueue();
        } catch (error) {
            setError(
                error.response?.data?.message ||
                'Unable to call the next patient.'
            );
        } finally {
            setActionLoading(false);
        }
    };

    // Complete or skip current patient
    const handlePatientAction = async (appointmentId, action) => {
        const confirmed = window.confirm(
            action === 'complete'
                ? 'Mark this consultation as completed?'
                : 'Are you sure you want to skip this patient?'
        );

        if (!confirmed) return;

        try {
            setActionLoading(true);
            setMessage('');
            setError('');

            const endpoint =
                action === 'complete'
                    ? `/doctor/queue/${appointmentId}/complete`
                    : `/doctor/queue/${appointmentId}/skip`;

            const response = await API.patch(endpoint);

            setMessage(
                response.data.message ||
                `Patient ${action === 'complete' ? 'completed' : 'skipped'} successfully.`
            );

            await fetchQueue();
        } catch (error) {
            setError(
                error.response?.data?.message ||
                'Unable to update patient queue status.'
            );
        } finally {
            setActionLoading(false);
        }
    };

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

    if (loading) {
        return (
            <div className="mq-page">
                <p className="mq-loading-text">Loading doctor schedules...</p>
            </div>
        );
    }

    const currentPatient = queue?.currentPatient || null;
    const waitingPatients = queue?.waitingPatients || [];
    const totalWaiting =
        queue?.totalWaiting ?? waitingPatients.length;

    return (
        <div className="mq-page mq-doctor-queue">

            <div className="mq-page-header">
                <div>
                    <span className="mq-eyebrow">QUEUE MANAGEMENT</span>
                    <h1>Live Patient Queue</h1>
                    <p>Manage consultations and call patients in token order.</p>
                </div>

                <button
                    className="mq-secondary-btn"
                    onClick={fetchQueue}
                    disabled={!selectedSchedule || queueLoading}
                >
                    {queueLoading ? 'Refreshing...' : '↻ Refresh Queue'}
                </button>
            </div>

            {error && (
                <div className="mq-alert mq-alert-error">
                    {error}
                </div>
            )}

            {message && (
                <div className="mq-alert mq-alert-success">
                    {message}
                </div>
            )}

            {schedules.length === 0 ? (
                <div className="mq-empty-state">
                    <h3>No schedules available</h3>
                    <p>Create an active schedule before managing the queue.</p>
                </div>
            ) : (
                <>
                    <div className="mq-queue-schedule">
                        <label htmlFor="queueSchedule">
                            Select appointment schedule
                        </label>

                        <select
                            id="queueSchedule"
                            value={selectedSchedule}
                            onChange={event => setSelectedSchedule(event.target.value)}
                        >
                            {schedules.map(schedule => (
                                <option
                                    key={schedule._id}
                                    value={schedule._id}
                                >
                                    {formatDate(schedule.date)} —{' '}
                                    {formatTime(schedule.startTime)} to{' '}
                                    {formatTime(schedule.endTime)}
                                </option>
                            ))}
                        </select>
                    </div>

                    {queueLoading && !queue ? (
                        <p className="mq-loading-text">Loading queue...</p>
                    ) : (
                        <>
                            <div className="mq-queue-stats">
                                <div className="mq-queue-stat">
                                    <span>Waiting Patients</span>
                                    <strong>{totalWaiting}</strong>
                                </div>

                                <div className="mq-queue-stat">
                                    <span>Currently Serving</span>
                                    <strong>
                                        {currentPatient
                                            ? `#${currentPatient.tokenNumber}`
                                            : '—'}
                                    </strong>
                                </div>

                                <div className="mq-queue-stat">
                                    <span>Schedule Capacity</span>
                                    <strong>
                                        {queue?.schedule?.bookedCount ?? '—'}
                                        {' / '}
                                        {queue?.schedule?.maxAppointments ?? '—'}
                                    </strong>
                                </div>
                            </div>

                            <section className="mq-current-patient">
                                <div className="mq-section-heading">
                                    <div>
                                        <span className="mq-eyebrow">NOW SERVING</span>
                                        <h2>Current Patient</h2>
                                    </div>
                                    <span className="mq-status-badge mq-status-serving">
                                        {currentPatient ? 'Serving' : 'No active patient'}
                                    </span>
                                </div>

                                {currentPatient ? (
                                    <div className="mq-current-patient-details">
                                        <div className="mq-token-circle">
                                            #{currentPatient.tokenNumber}
                                        </div>

                                        <div className="mq-current-patient-info">
                                            <h3>
                                                {currentPatient.patient?.name || 'Patient'}
                                            </h3>
                                            <p>
                                                {currentPatient.patient?.email || ''}
                                            </p>
                                            <span>
                                                Token number {currentPatient.tokenNumber}
                                            </span>
                                        </div>

                                        <div className="mq-patient-actions">
                                            <button
                                                className="mq-complete-btn"
                                                onClick={() =>
                                                    handlePatientAction(
                                                        currentPatient._id,
                                                        'complete'
                                                    )
                                                }
                                                disabled={actionLoading}
                                            >
                                                Complete
                                            </button>

                                            <button
                                                className="mq-skip-btn"
                                                onClick={() =>
                                                    handlePatientAction(
                                                        currentPatient._id,
                                                        'skip'
                                                    )
                                                }
                                                disabled={actionLoading}
                                            >
                                                Skip Patient
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="mq-no-current-patient">
                                        <p>No patient is currently being served.</p>

                                        <button
                                            className="mq-primary-btn"
                                            onClick={handleCallNext}
                                            disabled={
                                                actionLoading ||
                                                totalWaiting === 0
                                            }
                                        >
                                            {actionLoading
                                                ? 'Calling...'
                                                : 'Call Next Patient →'}
                                        </button>
                                    </div>
                                )}
                            </section>

                            {currentPatient && (
                                <div className="mq-call-next-row">
                                    <button
                                        className="mq-primary-btn"
                                        onClick={() => {
                                            setError('Complete or skip the current patient before calling the next one.');
                                        }}
                                        disabled
                                    >
                                        Complete or skip current patient first
                                    </button>
                                </div>
                            )}

                            <section className="mq-waiting-section">
                                <div className="mq-section-heading">
                                    <div>
                                        <span className="mq-eyebrow">UPCOMING</span>
                                        <h2>Waiting Patients</h2>
                                    </div>
                                    <span className="mq-waiting-count">
                                        {waitingPatients.length} waiting
                                    </span>
                                </div>

                                {waitingPatients.length === 0 ? (
                                    <div className="mq-empty-state">
                                        <h3>Queue is empty</h3>
                                        <p>There are no patients waiting for this schedule.</p>
                                    </div>
                                ) : (
                                    <div className="mq-queue-table-wrapper">
                                        <table className="mq-queue-table">
                                            <thead>
                                                <tr>
                                                    <th>Token</th>
                                                    <th>Patient</th>
                                                    <th>Email</th>
                                                    <th>Status</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {waitingPatients.map(patient => (
                                                    <tr key={patient._id}>
                                                        <td>
                                                            <strong>
                                                                #{patient.tokenNumber}
                                                            </strong>
                                                        </td>
                                                        <td>
                                                            {patient.patient?.name || 'Patient'}
                                                        </td>
                                                        <td>
                                                            {patient.patient?.email || '—'}
                                                        </td>
                                                        <td>
                                                            <span className="mq-status-badge mq-status-waiting">
                                                                Waiting
                                                            </span>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </section>
                        </>
                    )}
                </>
            )}
        </div>
    );
}

export default DoctorQueue;
