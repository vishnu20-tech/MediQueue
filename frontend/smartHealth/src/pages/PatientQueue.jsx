
import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { useSocket } from '../context/SocketContext';

const API = axios.create({
    baseURL: import.meta.env.MEDIQUEUE_API_URL || 'http://localhost:3000',
    withCredentials: true
});

function PatientQueue() {
    const { appointmentId } = useParams();
    const socket = useSocket();

    const [queue, setQueue] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Fetch queue details
    const fetchQueue = useCallback(async () => {
        try {
            const response = await API.get(
                `/patient/queue/${appointmentId}`
            );

            // Backend returns queue inside response.data.queue
            setQueue(response.data.queue);
            setError('');

        } catch (error) {
            console.error('Fetch queue error:', error);

            setError(
                error.response?.data?.message ||
                'Unable to load queue details.'
            );
        } finally {
            setLoading(false);
        }
    }, [appointmentId]);

    // Initial queue fetch
    useEffect(() => {
        fetchQueue();
    }, [fetchQueue]);

    // Listen for live queue updates
    useEffect(() => {
        if (!socket) return;

        const handleQueueUpdate = (data) => {
            if (
                String(data.appointmentId) === String(appointmentId)
            ) {
                fetchQueue();
            }
        };

        socket.on('queue:update', handleQueueUpdate);

        return () => {
            socket.off('queue:update', handleQueueUpdate);
        };
    }, [socket, appointmentId, fetchQueue]);

    // Loading state
    if (loading) {
        return (
            <div className="mq-page">
                <p>Loading queue details...</p>
            </div>
        );
    }

    // Error state
    if (error) {
        return (
            <div className="mq-page">
                <h2>Unable to load queue</h2>

                <p>{error}</p>

                <button onClick={fetchQueue}>
                    Retry
                </button>

                <Link to="/patient/appointments">
                    Back to Appointments
                </Link>
            </div>
        );
    }

    if (!queue) return null;

    const isServing = queue.queueStatus === 'Serving';
    const isCompleted = queue.queueStatus === 'Served';
    const isSkipped = queue.queueStatus === 'Skipped';

    // Queue status heading
    const getQueueMessage = () => {
        if (isServing) {
            return 'Your Turn!';
        }

        if (isCompleted) {
            return 'Consultation Completed';
        }

        if (isSkipped) {
            return 'Appointment Cancelled or Skipped';
        }

        if (queue.appointmentStatus === 'Cancelled') {
            return 'Appointment Cancelled';
        }

        return 'Waiting for Your Turn';
    };

    // Queue status description
    const getQueueDescription = () => {
        if (isServing) {
            return 'The doctor is ready to see you. Please proceed to the consultation room.';
        }

        if (isCompleted) {
            return 'Your consultation has been completed successfully.';
        }

        if (isSkipped || queue.appointmentStatus === 'Cancelled') {
            return 'This appointment is no longer active.';
        }

        return 'Please wait. You will be notified when your turn arrives.';
    };

    return (
        <main className="mq-page">

            {/* Page Header */}
            <div className="mq-page-header">

                <div>
                    <h1>Live Queue Status</h1>

                    <p>
                        Track your appointment in real time.
                    </p>
                </div>

                <Link to="/patient/appointments">
                    My Appointments
                </Link>

            </div>

            {/* Queue Card */}
            <div className="mq-queue-card">

                {/* Token Number */}
                <p>Your Token Number</p>

                <h1>
                    #{queue.tokenNumber ?? '--'}
                </h1>

                {/* Queue Statistics */}
                <div className="mq-queue-details">

                    <div>
                        <span>Currently Serving</span>

                        <h2>
                            {queue.currentServingToken > 0
                                ? `#${queue.currentServingToken}`
                                : '--'}
                        </h2>
                    </div>

                    <div>
                        <span>Patients Ahead</span>

                        <h2>
                            {queue.patientsAhead ?? 0}
                        </h2>
                    </div>

                    <div>
                        <span>Estimated Waiting</span>

                        <h2>
                            {queue.estimatedWaitMinutes ?? 0} min
                        </h2>
                    </div>

                </div>

                {/* Queue Status */}
                <h3>Queue Status</h3>

                <h2>
                    {getQueueMessage()}
                </h2>

                <p>
                    {getQueueDescription()}
                </p>

                {/* Doctor Information */}
                {queue.doctor && (
                    <p>
                        Doctor: Dr. {queue.doctor.name}
                        {queue.doctor.specialization
                            ? ` · ${queue.doctor.specialization}`
                            : ''}
                    </p>
                )}

                {/* Refresh Button */}
                {!isCompleted && !isSkipped &&
                    queue.appointmentStatus !== 'Cancelled' && (
                        <button onClick={fetchQueue}>
                            Refresh Queue
                        </button>
                    )}

            </div>

        </main>
    );
}

export default PatientQueue;
