import { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate, useSearchParams } from 'react-router-dom';

const API = axios.create({
   baseURL: import.meta.env.MEDIQUEUE_API_URL || 'http://localhost:3000',
    withCredentials: true
});

const formatDate = (value) => {
    const date = new Date(value);

    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0')
    ].join('-');
};

function BookAppointment() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const [doctors, setDoctors] = useState([]);
    const [schedules, setSchedules] = useState([]);

    const [doctorId, setDoctorId] = useState(
        searchParams.get('doctorId') || ''
    );
    const [appointmentDate, setAppointmentDate] = useState('');
    const [scheduleId, setScheduleId] = useState('');
    const [reason, setReason] = useState('');

    const [fetchingDoctors, setFetchingDoctors] = useState(true);
    const [fetchingSchedules, setFetchingSchedules] = useState(false);
    const [loading, setLoading] = useState(false);

    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const today = formatDate(new Date());

    const [calendarMonth, setCalendarMonth] = useState(() => {
        const date = new Date();
        return new Date(date.getFullYear(), date.getMonth(), 1);
    });

    // Fetch doctors
    useEffect(() => {
        const fetchDoctors = async () => {
            try {
                const response = await API.get('/doctors');
                setDoctors(response.data.doctors || []);
            } catch (err) {
                console.error('Fetch doctors error:', err);
                setError(
                    err.response?.data?.message || 'Unable to load doctors.'
                );
            } finally {
                setFetchingDoctors(false);
            }
        };

        fetchDoctors();
    }, []);

    // Fetch selected doctor's schedules
    useEffect(() => {
        const fetchSchedules = async () => {
            if (!doctorId) {
                setSchedules([]);
                setAppointmentDate('');
                setScheduleId('');
                setFetchingSchedules(false);
                return;
            }

            try {
                setFetchingSchedules(true);
                setError('');
                setSchedules([]);
                setAppointmentDate('');
                setScheduleId('');

                const response = await API.get(
                    `/doctors/${doctorId}/schedules`
                );

                setSchedules(response.data.schedules || []);
            } catch (err) {
                console.error('Fetch schedules error:', err);
                setError(
                    err.response?.data?.message ||
                    'Unable to load schedules.'
                );
            } finally {
                setFetchingSchedules(false);
            }
        };

        fetchSchedules();
    }, [doctorId]);

    // Reset calendar when doctor changes
    useEffect(() => {
        const date = new Date();
        setCalendarMonth(
            new Date(date.getFullYear(), date.getMonth(), 1)
        );
    }, [doctorId]);

    // Dates with available slots
    const availableDates = new Set(
        schedules
            .filter(schedule =>
                schedule.isActive &&
                schedule.maxAppointments > schedule.bookedCount &&
                formatDate(schedule.date) >= today
            )
            .map(schedule => formatDate(schedule.date))
    );

    // Calendar calculations
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const calendarDays = [
        ...Array(firstDay).fill(null),
        ...Array.from({ length: daysInMonth }, (_, index) => index + 1)
    ];

    const changeMonth = (direction) => {
        setCalendarMonth(new Date(year, month + direction, 1));
    };

    const isCurrentMonth = (
        year === Number(today.slice(0, 4)) &&
        month === Number(today.slice(5, 7)) - 1
    );

    const getDateStatus = (day) => {
        if (!day) return 'empty';

        const date = formatDate(new Date(year, month, day));

        if (date < today) return 'past';

        return availableDates.has(date) ? 'available' : 'unavailable';
    };

    // Schedules for selected date
    const dateSchedules = schedules.filter(schedule =>
        formatDate(schedule.date) === appointmentDate &&
        schedule.isActive
    );

    const selectedSchedule = schedules.find(schedule =>
        schedule._id === scheduleId &&
        schedule.isActive &&
        formatDate(schedule.date) === appointmentDate &&
        schedule.bookedCount < schedule.maxAppointments
    );

    const selectedDoctor = doctors.find(
        doctor => doctor._id === doctorId
    );

    const formattedSelectedDate = appointmentDate
        ? new Date(`${appointmentDate}T00:00:00`).toLocaleDateString(
            'en-IN',
            {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric'
            }
        )
        : 'Not selected';

    // Submit booking
    const handleSubmit = async (e) => {
        e.preventDefault();

        setError('');
        setSuccess('');

        if (!doctorId || !appointmentDate || !scheduleId) {
            setError(
                'Please select a doctor, appointment date and time slot.'
            );
            return;
        }

        if (!selectedSchedule) {
            setError(
                'This time slot is no longer available. Please select another slot.'
            );
            setScheduleId('');
            return;
        }

        try {
            setLoading(true);

            const response = await API.post('/appointments', {
                doctorId,
                appointmentDate,
                appointmentTime: selectedSchedule.startTime,
                scheduleId,
                reason
            });

            setSuccess(
                response.data.message || 'Appointment booked successfully!'
            );

            setTimeout(() => {
                navigate('/patient/appointments');
            }, 1500);
        } catch (err) {
            console.error('Booking appointment error:', err);
            setError(
                err.response?.data?.message ||
                'Appointment booking failed.'
            );
        } finally {
            setLoading(false);
        }
    };

    const completedSteps = [
        !!selectedDoctor,
        !!appointmentDate,
        !!selectedSchedule
    ].filter(Boolean).length;

    return (
        <div className="mq-booking-page">
            <div className="mq-booking-container">

                {/* Header */}
                <div className="mq-booking-page-header">
                    <div>
                        <span className="mq-booking-eyebrow">
                            PATIENT PORTAL / NEW BOOKING
                        </span>
                        <h2>Book an appointment</h2>
                        <p>
                            Find a suitable time and schedule your consultation.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="mq-booking-back-link"
                        onClick={() => navigate('/doctors')}
                    >
                        <span>←</span> Browse doctors
                    </button>
                </div>

                {/* Alerts */}
                {error && (
                    <div className="mq-booking-alert error">
                        <span className="mq-alert-icon">!</span>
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
                    <div className="mq-booking-alert success">
                        <span className="mq-alert-icon">✓</span>
                        <span>{success}</span>
                    </div>
                )}

                <div className="mq-booking-layout">

                    {/* Main form */}
                    <div className="mq-booking-main">
                        <div className="mq-booking-card">

                            <div className="mq-booking-card-heading">
                                <div>
                                    <span className="mq-booking-eyebrow">
                                        APPOINTMENT FORM
                                    </span>
                                    <h3>Schedule your visit</h3>
                                    <p>
                                        Follow the steps to complete your booking.
                                    </p>
                                </div>

                                <div className="mq-booking-heading-icon">
                                    ▦
                                </div>
                            </div>

                            <form onSubmit={handleSubmit}>

                                {/* Step 1: Doctor */}
                                <section className="mq-booking-section">
                                    <div className="mq-booking-section-heading">
                                        <span className="mq-booking-step-number">
                                            01
                                        </span>
                                        <div>
                                            <h4>Select a doctor</h4>
                                            <p>
                                                Choose the specialist you want to consult.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mq-booking-field">
                                        <label htmlFor="bookingDoctor">
                                            Available doctors
                                        </label>

                                        <select
                                            id="bookingDoctor"
                                            value={doctorId}
                                            onChange={e => {
                                                setDoctorId(e.target.value);
                                                setAppointmentDate('');
                                                setScheduleId('');
                                                setError('');
                                                setSuccess('');
                                            }}
                                            disabled={fetchingDoctors || loading}
                                            required
                                        >
                                            <option value="">
                                                {fetchingDoctors
                                                    ? 'Loading doctors...'
                                                    : 'Choose a doctor'}
                                            </option>

                                            {doctors.map(doctor => (
                                                <option
                                                    key={doctor._id}
                                                    value={doctor._id}
                                                >
                                                    {doctor.name} - {doctor.specialization}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {selectedDoctor && (
                                        <div className="mq-selected-doctor">
                                            <div className="mq-selected-doctor-avatar">
                                                {selectedDoctor.name?.charAt(0)?.toUpperCase() || 'D'}
                                            </div>

                                            <div className="mq-selected-doctor-details">
                                                <strong>
                                                    Dr. {selectedDoctor.name}
                                                </strong>
                                                <span>
                                                    {selectedDoctor.specialization}
                                                </span>
                                            </div>

                                            <span className="mq-doctor-selected-label">
                                                ✓ Selected
                                            </span>
                                        </div>
                                    )}

                                    {doctorId && fetchingSchedules && (
                                        <div className="mq-booking-loading">
                                            <span className="mq-booking-spinner"></span>
                                            Checking doctor's availability...
                                        </div>
                                    )}

                                    {doctorId && !fetchingSchedules &&
                                        schedules.length === 0 && (
                                            <div className="mq-booking-inline-message">
                                                <span>ⓘ</span>
                                                No schedules have been published by this doctor yet.
                                            </div>
                                        )}
                                </section>

                                {/* Step 2: Date */}
                                {doctorId && !fetchingSchedules && (
                                    <section className="mq-booking-section">
                                        <div className="mq-booking-section-heading">
                                            <span className="mq-booking-step-number">
                                                02
                                            </span>
                                            <div>
                                                <h4>Select a date</h4>
                                                <p>
                                                    Highlighted dates have available appointment slots.
                                                </p>
                                            </div>
                                        </div>

                                        <div className="mq-calendar">
                                            <div className="mq-calendar-header">
                                                <button
                                                    type="button"
                                                    onClick={() => changeMonth(-1)}
                                                    disabled={isCurrentMonth}
                                                    aria-label="Previous month"
                                                >
                                                    ‹
                                                </button>

                                                <h5>
                                                    {calendarMonth.toLocaleDateString(
                                                        'en-IN',
                                                        {
                                                            month: 'long',
                                                            year: 'numeric'
                                                        }
                                                    )}
                                                </h5>

                                                <button
                                                    type="button"
                                                    onClick={() => changeMonth(1)}
                                                    aria-label="Next month"
                                                >
                                                    ›
                                                </button>
                                            </div>

                                            <div className="mq-calendar-grid">
                                                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                                                    <div
                                                        className="mq-calendar-weekday"
                                                        key={day}
                                                    >
                                                        {day}
                                                    </div>
                                                ))}

                                                {calendarDays.map((day, index) => {
                                                    const status = getDateStatus(day);
                                                    const date = day
                                                        ? formatDate(new Date(year, month, day))
                                                        : '';
                                                    const selected = date === appointmentDate;

                                                    return (
                                                        <button
                                                            key={index}
                                                            type="button"
                                                            disabled={
                                                                !day ||
                                                                status === 'past' ||
                                                                status === 'unavailable'
                                                            }
                                                            className={`mq-calendar-day ${status} ${
                                                                selected ? 'selected' : ''
                                                            }`}
                                                            onClick={() => {
                                                                if (status === 'available') {
                                                                    setAppointmentDate(date);
                                                                    setScheduleId('');
                                                                    setError('');
                                                                    setSuccess('');
                                                                }
                                                            }}
                                                        >
                                                            {day || ''}
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            <div className="mq-calendar-legend">
                                                <span>
                                                    <i className="available"></i>
                                                    Available
                                                </span>
                                                <span>
                                                    <i className="unavailable"></i>
                                                    Unavailable
                                                </span>
                                                <span>
                                                    <i className="selected"></i>
                                                    Selected
                                                </span>
                                            </div>
                                        </div>
                                    </section>
                                )}

                                {/* Step 3: Time */}
                                {appointmentDate && (
                                    <section className="mq-booking-section">
                                        <div className="mq-booking-section-heading">
                                            <span className="mq-booking-step-number">
                                                03
                                            </span>
                                            <div>
                                                <h4>Select a time slot</h4>
                                                <p>{formattedSelectedDate}</p>
                                            </div>
                                        </div>

                                        {dateSchedules.length === 0 ? (
                                            <div className="mq-booking-inline-message">
                                                <span>ⓘ</span>
                                                No time slots are available for this date.
                                            </div>
                                        ) : (
                                            <div className="mq-time-slots-grid">
                                                {dateSchedules.map(schedule => {
                                                    const remaining =
                                                        schedule.maxAppointments -
                                                        schedule.bookedCount;

                                                    const available = remaining > 0;
                                                    const selected = scheduleId === schedule._id;

                                                    return (
                                                        <button
                                                            key={schedule._id}
                                                            type="button"
                                                            disabled={!available}
                                                            onClick={() => {
                                                                setScheduleId(schedule._id);
                                                                setError('');
                                                                setSuccess('');
                                                            }}
                                                            className={`mq-time-slot ${
                                                                selected
                                                                    ? 'selected'
                                                                    : available
                                                                        ? 'available'
                                                                        : 'unavailable'
                                                            }`}
                                                        >
                                                            <span className="mq-time-slot-icon">
                                                                ◷
                                                            </span>

                                                            <span className="mq-time-slot-content">
                                                                <strong>
                                                                    {schedule.startTime}
                                                                </strong>
                                                                <small>
                                                                    to {schedule.endTime}
                                                                </small>
                                                                <span className="mq-time-slot-availability">
                                                                    {available
                                                                        ? `${remaining} seats left`
                                                                        : 'Fully booked'}
                                                                </span>
                                                            </span>

                                                            <span className="mq-time-slot-check">
                                                                {selected ? '✓' : available ? '○' : '×'}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </section>
                                )}

                                {/* Step 4: Reason */}
                                <section className="mq-booking-section mq-reason-section">
                                    <div className="mq-booking-section-heading">
                                        <span className="mq-booking-step-number">
                                            04
                                        </span>
                                        <div>
                                            <h4>Reason for consultation</h4>
                                            <p>
                                                Briefly describe the reason for your visit.
                                            </p>
                                        </div>
                                    </div>

                                    <textarea
                                        className="mq-reason-input"
                                        rows="4"
                                        placeholder="Example: Regular check-up, headache, fever..."
                                        value={reason}
                                        onChange={e => setReason(e.target.value)}
                                        maxLength={500}
                                    />

                                    <div className="mq-character-count">
                                        {reason.length}/500 characters
                                    </div>
                                </section>

                                {/* Submit */}
                                <button
                                    type="submit"
                                    className="mq-confirm-booking-btn"
                                    disabled={
                                        loading ||
                                        fetchingDoctors ||
                                        fetchingSchedules ||
                                        !selectedSchedule ||
                                        !!success
                                    }
                                >
                                    {loading ? (
                                        <>
                                            <span className="mq-booking-spinner"></span>
                                            Booking appointment...
                                        </>
                                    ) : (
                                        <>
                                            Confirm appointment
                                            <span>→</span>
                                        </>
                                    )}
                                </button>

                                <p className="mq-booking-form-note">
                                    <span>✓</span>
                                    Please review your appointment details before confirming.
                                </p>
                            </form>
                        </div>
                    </div>

                    {/* Summary sidebar */}
                    <div className="mq-booking-sidebar-column">
                        <aside className="mq-booking-sidebar">
                            <div className="mq-sidebar-heading">
                                <div className="mq-sidebar-icon">▤</div>
                                <div>
                                    <h4>Booking summary</h4>
                                    <p>Your appointment at a glance</p>
                                </div>
                            </div>

                            <div className="mq-summary-divider"></div>

                            <div className="mq-summary-item">
                                <span>Doctor</span>
                                <strong>
                                    {selectedDoctor
                                        ? `Dr. ${selectedDoctor.name}`
                                        : 'Not selected'}
                                </strong>
                                {selectedDoctor && (
                                    <small>{selectedDoctor.specialization}</small>
                                )}
                            </div>

                            <div className="mq-summary-item">
                                <span>Appointment date</span>
                                <strong>
                                    {appointmentDate
                                        ? formattedSelectedDate
                                        : 'Not selected'}
                                </strong>
                            </div>

                            <div className="mq-summary-item">
                                <span>Time slot</span>
                                <strong>
                                    {selectedSchedule
                                        ? `${selectedSchedule.startTime} - ${selectedSchedule.endTime}`
                                        : 'Not selected'}
                                </strong>
                            </div>

                            <div className="mq-summary-item">
                                <span>Availability</span>
                                <strong className={
                                    selectedSchedule ? 'mq-summary-available' : ''
                                }>
                                    {selectedSchedule
                                        ? `${selectedSchedule.maxAppointments - selectedSchedule.bookedCount} seats remaining`
                                        : 'Awaiting selection'}
                                </strong>
                            </div>

                            <div className="mq-summary-divider"></div>

                            <div className="mq-summary-progress">
                                <span>Booking progress</span>

                                <div className="mq-summary-progress-track">
                                    <div
                                        className="mq-summary-progress-fill"
                                        style={{
                                            width: `${completedSteps / 3 * 100}%`
                                        }}
                                    ></div>
                                </div>

                                <small>
                                    {completedSteps} of 3 selections completed
                                </small>
                            </div>

                            <div className="mq-sidebar-note">
                                <span>ⓘ</span>
                                <p>
                                    Your booking will be submitted after you
                                    confirm the appointment.
                                </p>
                            </div>

                            <div className="mq-sidebar-security">
                                <span>✓</span>
                                Your appointment details are handled securely.
                            </div>
                        </aside>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default BookAppointment;