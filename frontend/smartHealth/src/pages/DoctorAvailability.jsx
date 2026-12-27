
import { useEffect, useState } from 'react';
import axios from 'axios';

const API = axios.create({
    baseURL: import.meta.env.MEDIQUEUE_API_URL || 'http://localhost:3000',
    withCredentials: true
});

function DoctorAvailability() {
    const [schedules, setSchedules] = useState([]);
    const [calendarDate, setCalendarDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(() => {
        const today = new Date();
        return [
            today.getFullYear(),
            String(today.getMonth() + 1).padStart(2, '0'),
            String(today.getDate()).padStart(2, '0')
        ].join('-');
    });

    const [formData, setFormData] = useState({
        date: '',
        startTime: '',
        endTime: '',
        maxAppointments: 10
    });

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [updatingId, setUpdatingId] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const today = new Date();
    const minDate = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, '0'),
        String(today.getDate()).padStart(2, '0')
    ].join('-');

    const fetchSchedules = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await API.get('/doctor/schedules');
            setSchedules(response.data.schedules || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to fetch schedules'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSchedules();
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!formData.date) {
            setError('Please select a date');
            return;
        }

        if (formData.date < minDate) {
            setError('Cannot select a past date');
            return;
        }

        if (!formData.startTime || !formData.endTime) {
            setError('Please select start and end times');
            return;
        }

        if (formData.startTime >= formData.endTime) {
            setError('End time must be after start time');
            return;
        }

        if (
            !Number.isInteger(Number(formData.maxAppointments)) ||
            Number(formData.maxAppointments) < 1
        ) {
            setError('Maximum appointments must be at least 1');
            return;
        }

        try {
            setSubmitting(true);

            const response = await API.post('/doctor/schedules', {
                ...formData,
                maxAppointments: Number(formData.maxAppointments)
            });

            setSuccess(
                response.data.message ||
                'Availability added successfully'
            );

            setSelectedDate(formData.date);

            const [year, month] = formData.date.split('-');
            setCalendarDate(
                new Date(Number(year), Number(month) - 1, 1)
            );

            setFormData({
                date: '',
                startTime: '',
                endTime: '',
                maxAppointments: 10
            });

            await fetchSchedules();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to add availability'
            );
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeactivate = async (schedule) => {
        if (schedule.bookedCount > 0) {
            setError('Cannot deactivate a schedule with existing bookings');
            return;
        }

        if (!window.confirm('Are you sure you want to deactivate this availability?')) {
            return;
        }

        try {
            setError('');
            setSuccess('');
            setUpdatingId(schedule._id);

            const response = await API.patch(
                `/doctor/schedules/${schedule._id}`
            );

            setSuccess(
                response.data.message ||
                'Schedule deactivated successfully'
            );

            await fetchSchedules();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to deactivate schedule'
            );
        } finally {
            setUpdatingId('');
        }
    };

    const handleDelete = async (schedule) => {
        if (schedule.bookedCount > 0) {
            setError('Cannot delete a schedule with existing bookings');
            return;
        }

        if (!window.confirm('Are you sure you want to delete this schedule?')) {
            return;
        }

        try {
            setError('');
            setSuccess('');
            setUpdatingId(schedule._id);

            const response = await API.delete(
                `/doctor/schedules/${schedule._id}`
            );

            setSuccess(
                response.data.message ||
                'Schedule deleted successfully'
            );

            await fetchSchedules();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to delete schedule'
            );
        } finally {
            setUpdatingId('');
        }
    };

    const getDateKey = (date) => {
        return new Date(date).toISOString().slice(0, 10);
    };

    const getLocalDateKey = (date) => {
        return [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, '0'),
            String(date.getDate()).padStart(2, '0')
        ].join('-');
    };

    const getSchedulesForDate = (dateKey) => {
        return schedules.filter(
            schedule => getDateKey(schedule.date) === dateKey
        );
    };

    const getDateStatus = (dateKey) => {
        const dateSchedules = getSchedulesForDate(dateKey);

        return dateSchedules.some(schedule =>
            schedule.isActive &&
            schedule.bookedCount < schedule.maxAppointments
        ) ? 'available' : 'unavailable';
    };

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const emptyDays = (firstDay + 6) % 7;

    const selectedSchedules = getSchedulesForDate(selectedDate);

    const changeMonth = (direction) => {
        setCalendarDate(new Date(year, month + direction, 1));
    };

    const formatSelectedDate = (date) => {
        return new Date(`${date}T00:00:00`).toLocaleDateString(
            'en-IN',
            {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric'
            }
        );
    };

    const formatTime = (time) => {
        if (!time) return '';
        const [hours, minutes] = time.split(':');
        const date = new Date();
        date.setHours(Number(hours), Number(minutes));
        return date.toLocaleTimeString('en-IN', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        });
    };

    return (
        <div className="mq-availability-page">
            <div className="mq-availability-container">

                <header className="mq-availability-header">
                    <div>
                        <span className="mq-availability-eyebrow">
                            DOCTOR PORTAL / SCHEDULES
                        </span>
                        <h1>Manage availability</h1>
                        <p>
                            Set your consultation hours and manage appointment slots.
                        </p>
                    </div>

                    <div className="mq-availability-total">
                        <span>Total schedules</span>
                        <strong>{schedules.length}</strong>
                    </div>
                </header>

                {error && (
                    <div className="mq-availability-alert error">
                        <span className="mq-alert-symbol">!</span>
                        <p>{error}</p>
                        <button onClick={() => setError('')} aria-label="Close error">
                            ×
                        </button>
                    </div>
                )}

                {success && (
                    <div className="mq-availability-alert success">
                        <span className="mq-alert-symbol">✓</span>
                        <p>{success}</p>
                        <button onClick={() => setSuccess('')} aria-label="Close success">
                            ×
                        </button>
                    </div>
                )}

                <div className="mq-availability-layout">

                    {/* Add schedule */}
                    <section className="mq-availability-panel mq-availability-form-panel">
                        <div className="mq-availability-panel-heading">
                            <div>
                                <span className="mq-availability-section-label">
                                    NEW SCHEDULE
                                </span>
                                <h2>Add availability</h2>
                                <p>Create a new consultation schedule.</p>
                            </div>
                            <div className="mq-availability-heading-icon">＋</div>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="mq-availability-field">
                                <label htmlFor="availability-date">Available date</label>
                                <input
                                    id="availability-date"
                                    type="date"
                                    name="date"
                                    min={minDate}
                                    value={formData.date}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="mq-availability-time-fields">
                                <div className="mq-availability-field">
                                    <label htmlFor="availability-start">Start time</label>
                                    <input
                                        id="availability-start"
                                        type="time"
                                        name="startTime"
                                        value={formData.startTime}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="mq-availability-field">
                                    <label htmlFor="availability-end">End time</label>
                                    <input
                                        id="availability-end"
                                        type="time"
                                        name="endTime"
                                        value={formData.endTime}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="mq-availability-field">
                                <label htmlFor="availability-capacity">
                                    Maximum appointments
                                </label>
                                <input
                                    id="availability-capacity"
                                    type="number"
                                    name="maxAppointments"
                                    min="1"
                                    value={formData.maxAppointments}
                                    onChange={handleChange}
                                    required
                                />
                                <small>
                                    Maximum patients allowed in this schedule.
                                </small>
                            </div>

                            <div className="mq-availability-info">
                                <span>i</span>
                                <p>
                                    Patients can book while the schedule is active
                                    and has remaining capacity.
                                </p>
                            </div>

                            <button
                                type="submit"
                                className="mq-availability-submit"
                                disabled={submitting}
                            >
                                {submitting ? 'Adding schedule...' : '+ Add availability'}
                            </button>
                        </form>
                    </section>

                    {/* Calendar */}
                    <section className="mq-availability-panel mq-availability-calendar-panel">
                        <div className="mq-availability-panel-heading">
                            <div>
                                <span className="mq-availability-section-label">
                                    SCHEDULE OVERVIEW
                                </span>
                                <h2>Availability calendar</h2>
                                <p>Select a date to view and manage schedules.</p>
                            </div>
                        </div>

                        {loading ? (
                            <div className="mq-availability-loading">
                                <span className="mq-availability-spinner"></span>
                                <p>Loading schedules...</p>
                            </div>
                        ) : (
                            <>
                                <div className="mq-calendar">
                                    <div className="mq-calendar-month">
                                        <button
                                            type="button"
                                            onClick={() => changeMonth(-1)}
                                            aria-label="Previous month"
                                        >
                                            ‹
                                        </button>

                                        <h3>
                                            {calendarDate.toLocaleDateString('en-IN', {
                                                month: 'long',
                                                year: 'numeric'
                                            })}
                                        </h3>

                                        <button
                                            type="button"
                                            onClick={() => changeMonth(1)}
                                            aria-label="Next month"
                                        >
                                            ›
                                        </button>
                                    </div>

                                    <div className="mq-calendar-grid">
                                        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
                                            <div className="mq-calendar-weekday" key={day}>
                                                {day}
                                            </div>
                                        ))}

                                        {Array.from({ length: emptyDays }).map((_, index) => (
                                            <div key={`empty-${index}`} />
                                        ))}

                                        {Array.from({ length: daysInMonth }).map((_, index) => {
                                            const day = index + 1;
                                            const date = new Date(year, month, day);
                                            const dateKey = getLocalDateKey(date);
                                            const isPast = dateKey < minDate;
                                            const isSelected = dateKey === selectedDate;
                                            const status = getDateStatus(dateKey);

                                            let className = 'mq-calendar-day';

                                            if (isPast) {
                                                className += ' past';
                                            } else if (isSelected) {
                                                className += ' selected';
                                            } else {
                                                className += ` ${status}`;
                                            }

                                            return (
                                                <button
                                                    key={dateKey}
                                                    type="button"
                                                    className={className}
                                                    disabled={isPast}
                                                    onClick={() => setSelectedDate(dateKey)}
                                                    title={
                                                        isPast ? 'Past date' :
                                                        status === 'available' ? 'Available' :
                                                        'Unavailable'
                                                    }
                                                >
                                                    <span>{day}</span>
                                                    {!isPast && (
                                                        <span className="mq-calendar-day-dot"></span>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>

                                    <div className="mq-calendar-legend">
                                        <span><i className="available"></i> Available</span>
                                        <span><i className="unavailable"></i> Unavailable</span>
                                        <span><i className="selected"></i> Selected</span>
                                        <span><i className="past"></i> Past</span>
                                    </div>
                                </div>

                                <div className="mq-selected-schedules">
                                    <div className="mq-selected-date-header">
                                        <div>
                                            <span className="mq-availability-section-label">
                                                DAILY SCHEDULES
                                            </span>
                                            <h3>{formatSelectedDate(selectedDate)}</h3>
                                        </div>
                                        <span className="mq-date-count">
                                            {selectedSchedules.length} {
                                                selectedSchedules.length === 1
                                                    ? 'schedule'
                                                    : 'schedules'
                                            }
                                        </span>
                                    </div>

                                    {selectedSchedules.length === 0 ? (
                                        <div className="mq-no-schedules">
                                            <div className="mq-no-schedules-icon">▦</div>
                                            <h4>No schedules for this date</h4>
                                            <p>
                                                Add availability using the form to make
                                                this date bookable.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="mq-schedule-list">
                                            {selectedSchedules.map(schedule => {
                                                const remaining = Math.max(
                                                    0,
                                                    schedule.maxAppointments - schedule.bookedCount
                                                );

                                                const available =
                                                    schedule.isActive && remaining > 0;

                                                const isUpdating =
                                                    updatingId === schedule._id;

                                                return (
                                                    <article
                                                        className="mq-schedule-card"
                                                        key={schedule._id}
                                                    >
                                                        <div className="mq-schedule-top">
                                                            <div className="mq-schedule-time">
                                                                <div className="mq-schedule-clock">◷</div>
                                                                <div>
                                                                    <h4>
                                                                        {formatTime(schedule.startTime)}
                                                                        {' – '}
                                                                        {formatTime(schedule.endTime)}
                                                                    </h4>
                                                                    <span>
                                                                        {schedule.isActive
                                                                            ? 'Consultation hours'
                                                                            : 'Schedule inactive'}
                                                                    </span>
                                                                </div>
                                                            </div>

                                                            <span className={`mq-schedule-badge ${
                                                                available ? 'available' : 'unavailable'
                                                            }`}>
                                                                {available ? '✓ Available' : '× Unavailable'}
                                                            </span>
                                                        </div>

                                                        <div className="mq-schedule-capacity">
                                                            <div>
                                                                <span>Capacity</span>
                                                                <strong>{schedule.maxAppointments}</strong>
                                                            </div>
                                                            <div>
                                                                <span>Booked</span>
                                                                <strong>{schedule.bookedCount}</strong>
                                                            </div>
                                                            <div>
                                                                <span>Remaining</span>
                                                                <strong className={
                                                                    remaining > 0
                                                                        ? 'mq-remaining-positive'
                                                                        : 'mq-remaining-zero'
                                                                }>
                                                                    {remaining}
                                                                </strong>
                                                            </div>
                                                        </div>

                                                        <div className="mq-schedule-footer">
                                                            <span className={`mq-active-label ${
                                                                schedule.isActive ? 'active' : 'inactive'
                                                            }`}>
                                                                <i></i>
                                                                {schedule.isActive ? 'Active' : 'Inactive'}
                                                            </span>

                                                            <div className="mq-schedule-actions">
                                                                {schedule.isActive &&
                                                                    schedule.bookedCount === 0 && (
                                                                    <button
                                                                        type="button"
                                                                        className="mq-deactivate-btn"
                                                                        disabled={isUpdating}
                                                                        onClick={() => handleDeactivate(schedule)}
                                                                    >
                                                                        {isUpdating ? 'Updating...' : 'Pause'}
                                                                    </button>
                                                                )}

                                                                {schedule.isActive &&
                                                                    schedule.bookedCount > 0 && (
                                                                    <span className="mq-booking-restriction">
                                                                        Bookings exist
                                                                    </span>
                                                                )}

                                                                {schedule.bookedCount === 0 && (
                                                                    <button
                                                                        type="button"
                                                                        className="mq-delete-btn"
                                                                        disabled={isUpdating}
                                                                        onClick={() => handleDelete(schedule)}
                                                                    >
                                                                        Delete
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </article>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
}

export default DoctorAvailability;
