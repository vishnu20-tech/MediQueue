
import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

function DoctorDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();

    const [doctor, setDoctor] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const controller = new AbortController();

        const fetchDoctor = async () => {
            try {
                setLoading(true);
                setError('');

                const response = await axios.get(
                    `${import.meta.env.MEDIQUEUE_API_URL || 'http://localhost:3000'}/doctors/${id}`,
                    { signal: controller.signal }
                );

                setDoctor(response.data.doctor);

            } catch (error) {
                if (error.code !== 'ERR_CANCELED') {
                    console.error(error);

                    setError(
                        error.response?.data?.message ||
                        'Unable to fetch doctor details. Please try again.'
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        fetchDoctor();

        return () => controller.abort();
    }, [id]);

    const getInitials = (name = '') => {
        return name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(word => word[0].toUpperCase())
            .join('');
    };

    const handleBooking = () => {
        if (!user) {
            navigate('/login');
        } else if (user.role === 'patient') {
            navigate(`/patient/book-appointment?doctorId=${doctor._id}`);
        } else if (user.role === 'doctor') {
            navigate('/doctor/availability');
        } else if (user.role === 'admin') {
            navigate('/admin/dashboard');
        }
    };

    // Loading
    if (loading) {
        return (
            <main className="mq-details-page">
                <div className="mq-details-container">
                    <div className="mq-details-loading">
                        <div className="mq-skeleton-avatar"></div>
                        <div className="mq-skeleton-info">
                            <div className="mq-skeleton-line short"></div>
                            <div className="mq-skeleton-line"></div>
                            <div className="mq-skeleton-line"></div>
                            <div className="mq-skeleton-line full"></div>
                        </div>
                    </div>
                </div>
            </main>
        );
    }

    // Error
    if (error || !doctor) {
        return (
            <main className="mq-details-page">
                <div className="mq-details-container">
                    <div className="mq-details-error">
                        <div className="mq-details-error-icon">!</div>

                        <h2>
                            {error ? 'Unable to load profile' : 'Doctor not found'}
                        </h2>

                        <p>
                            {error ||
                                'The requested doctor profile does not exist.'}
                        </p>

                        <Link to="/doctors" className="mq-details-back">
                            ← Back to doctors
                        </Link>
                    </div>
                </div>
            </main>
        );
    }

    const fee = doctor.consultationFee != null
        ? `₹${doctor.consultationFee}`
        : 'Not specified';

    return (
        <main className="mq-details-page">

            <div className="mq-details-container">

                {/* Breadcrumb */}
                <div className="mq-details-breadcrumb">
                    <Link to="/">Home</Link>
                    <span>/</span>
                    <Link to="/doctors">Doctors</Link>
                    <span>/</span>
                    <span>Doctor profile</span>
                </div>

                {/* Profile Header */}
                <section className="mq-details-profile">

                    <div className="mq-details-identity">

                        {/* DOCTOR PROFILE IMAGE */}
                        {doctor.profileImage ? (
                            <img
                                src={doctor.profileImage}
                                alt={`Dr. ${doctor.name}`}
                                className="mq-details-avatar"
                            />
                        ) : (
                            <div className="mq-details-avatar">
                                {getInitials(doctor.name)}
                            </div>
                        )}

                        <div>
                            <span className="mq-details-label">
                                VERIFIED MEDICAL PROFILE
                            </span>

                            <h1>Dr. {doctor.name}</h1>

                            <p>
                                {doctor.specialization || 'General Practitioner'}
                            </p>

                            {doctor.department && (
                                <span className="mq-details-department">
                                    {doctor.department}
                                </span>
                            )}
                        </div>

                    </div>

                    <div className="mq-details-header-fee">
                        <span>CONSULTATION FEE</span>
                        <strong>{fee}</strong>
                        <small>Per consultation</small>
                    </div>

                </section>

                {/* Main Content */}
                <div className="mq-details-layout">

                    {/* Left Content */}
                    <div className="mq-details-main">

                        {/* Professional Information */}
                        <section className="mq-details-section">

                            <div className="mq-details-section-heading">
                                <h2>Professional information</h2>
                                <p>Details about the doctor's practice.</p>
                            </div>

                            <div className="mq-details-information">

                                <div>
                                    <span>Specialization</span>
                                    <strong>
                                        {doctor.specialization || 'Not specified'}
                                    </strong>
                                </div>

                                <div>
                                    <span>Department</span>
                                    <strong>
                                        {doctor.department || 'Not specified'}
                                    </strong>
                                </div>

                                <div>
                                    <span>Experience</span>
                                    <strong>
                                        {doctor.experience != null
                                            ? `${doctor.experience} years`
                                            : 'Not specified'}
                                    </strong>
                                </div>

                                <div>
                                    <span>Consultation fee</span>
                                    <strong>{fee}</strong>
                                </div>

                            </div>

                        </section>

                        {/* About */}
                        <section className="mq-details-section">

                            <div className="mq-details-section-heading">
                                <h2>About the doctor</h2>
                                <p>Professional overview</p>
                            </div>

                            <p className="mq-doctor-about">
                                {doctor.about ||
                                    `Dr. ${doctor.name} is a healthcare professional specializing in ${doctor.specialization || 'medical care'}. Patients can explore available appointment schedules to arrange a consultation.`}
                            </p>

                        </section>

                    </div>

                    {/* Booking Sidebar */}
                    <aside className="mq-details-sidebar">

                        <div className="mq-sidebar-top">
                            <span className="mq-section-label">
                                APPOINTMENTS
                            </span>

                            <h2>Book a consultation</h2>

                            <p>
                                Schedule an appointment with this doctor.
                            </p>
                        </div>

                        <div className="mq-sidebar-fee">
                            <span>Consultation fee</span>
                            <strong>{fee}</strong>
                        </div>

                        <button
                            type="button"
                            className="mq-details-book-button"
                            onClick={handleBooking}
                        >
                            {user?.role === 'patient'
                                ? 'Book appointment'
                                : !user
                                    ? 'Login to book'
                                    : user.role === 'doctor'
                                        ? 'Manage availability'
                                        : 'Admin dashboard'}

                            <span>→</span>
                        </button>

                        <div className="mq-sidebar-note">
                            <span>ⓘ</span>
                            <p>
                                Appointment availability depends on the
                                doctor's published schedule.
                            </p>
                        </div>

                    </aside>

                </div>

                {/* Security Note */}
                <div className="mq-details-bottom-note">
                    <span>✓</span>
                    Your healthcare appointments are managed securely
                    through MediQueue.
                </div>

                <div className="mq-details-return">
                    <Link to="/doctors">← Return to doctor directory</Link>
                </div>

            </div>

        </main>
    );
}

export default DoctorDetails;
