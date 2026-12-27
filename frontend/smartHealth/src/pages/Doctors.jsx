
import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = `${import.meta.env.MEDIQUEUE_API_URL || 'http://localhost:3000'}/doctors`;

function Doctors() {
    const { user } = useAuth();

    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [specialization, setSpecialization] = useState('All');

    const [doctors, setDoctors] = useState([]);
    const [specializations, setSpecializations] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [retryCount, setRetryCount] = useState(0);

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search.trim());
        }, 400);

        return () => clearTimeout(timer);
    }, [search]);

    // Fetch specializations
    useEffect(() => {
        const fetchSpecializations = async () => {
            try {
                const response = await axios.get(API_URL);

                const uniqueSpecializations = [
                    ...new Set(
                        (response.data.doctors || [])
                            .map(doctor => doctor.specialization)
                            .filter(Boolean)
                    )
                ].sort();

                setSpecializations(uniqueSpecializations);
            } catch (error) {
                console.error('Specialization fetch error:', error);
            }
        };

        fetchSpecializations();
    }, []);

    // Fetch doctors
    useEffect(() => {
        const controller = new AbortController();

        const fetchDoctors = async () => {
            try {
                setLoading(true);
                setError('');

                const response = await axios.get(API_URL, {
                    params: {
                        search: debouncedSearch,
                        specialization
                    },
                    signal: controller.signal
                });

                setDoctors(response.data.doctors || []);

            } catch (error) {
                if (error.code !== 'ERR_CANCELED') {
                    console.error('Doctor fetch error:', error);

                    setError(
                        error.response?.data?.message ||
                        'Unable to load doctors. Please try again.'
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        fetchDoctors();

        return () => controller.abort();
    }, [debouncedSearch, specialization, retryCount]);

    // Clear filters
    const clearFilters = () => {
        setSearch('');
        setDebouncedSearch('');
        setSpecialization('All');
    };

    const hasFilters = search.trim() !== '' || specialization !== 'All';

    // Doctor initials
    const getInitials = (name = '') => {
        return name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(part => part.charAt(0).toUpperCase())
            .join('');
    };

    // Loading skeleton
    const DoctorSkeleton = () => (
        <div className="mq-doctor-card mq-skeleton-card">
            <div className="mq-doctor-top">
                <div className="mq-skeleton-avatar"></div>
                <div className="mq-skeleton-info">
                    <div className="mq-skeleton-line short"></div>
                    <div className="mq-skeleton-line"></div>
                </div>
            </div>
            <div className="mq-skeleton-line full"></div>
            <div className="mq-skeleton-line"></div>
            <div className="mq-skeleton-line full"></div>
        </div>
    );

    return (
        <main className="mq-doctors-page">

            {/* Hero Section */}
            <section className="mq-doctors-hero">
                <div className="mq-doctors-hero-inner">

                    <div className="mq-hero-content">
                        <span className="mq-eyebrow">
                            YOUR HEALTH, OUR PRIORITY
                        </span>

                        <h1>
                            Find the right doctor.
                            <span> Get the right care.</span>
                        </h1>

                        <p>
                            Connect with experienced medical specialists
                            and book your healthcare appointments
                            with ease.
                        </p>

                        <div className="mq-hero-actions">
                            <a href="#doctor-list" className="mq-hero-button">
                                Explore Doctors →
                            </a>

                            <span className="mq-hero-note">
                                Quality care starts here.
                            </span>
                        </div>
                    </div>

                    <div className="mq-hero-visual">
                        <div className="mq-hero-symbol">+</div>
                        <div className="mq-hero-message">
                            <span>MEDIQUEUE</span>
                            <h3>Healthcare made simpler.</h3>
                            <p>Your care journey begins with us.</p>
                        </div>
                    </div>

                </div>
            </section>

            {/* Main Content */}
            <div className="mq-doctors-container" id="doctor-list">

                {/* Search Section */}
                <section className="mq-search-section">

                    <div className="mq-section-heading">
                        <div>
                            <span className="mq-section-label">
                                OUR SPECIALISTS
                            </span>
                            <h2>Find your specialist</h2>
                            <p>
                                Search for doctors by name or medical specialty.
                            </p>
                        </div>

                        {hasFilters && (
                            <button
                                className="mq-clear-button"
                                onClick={clearFilters}
                            >
                                Clear filters
                            </button>
                        )}
                    </div>

                    <div className="mq-filter-grid">

                        <div className="mq-filter-group">
                            <label htmlFor="doctorSearch">
                                Doctor name
                            </label>

                            <div className="mq-search-input">
                                <span>⌕</span>

                                <input
                                    id="doctorSearch"
                                    type="text"
                                    placeholder="Search doctors..."
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                />

                                {search && (
                                    <button
                                        onClick={() => setSearch('')}
                                        aria-label="Clear search"
                                    >
                                        ×
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="mq-filter-group">
                            <label htmlFor="doctorSpecialization">
                                Medical specialty
                            </label>

                            <select
                                id="doctorSpecialization"
                                value={specialization}
                                onChange={e => setSpecialization(e.target.value)}
                            >
                                <option value="All">All specialties</option>

                                {specializations.map(item => (
                                    <option key={item} value={item}>
                                        {item}
                                    </option>
                                ))}
                            </select>
                        </div>

                    </div>
                </section>

                {/* Results */}
                <section className="mq-doctor-results">

                    <div className="mq-results-heading">
                        <div>
                            <h2>Available doctors</h2>
                            <p>
                                {loading
                                    ? 'Loading doctors...'
                                    : `${doctors.length} ${doctors.length === 1 ? 'specialist' : 'specialists'} found`}
                            </p>
                        </div>
                    </div>

                    {/* Error */}
                    {error && (
                        <div className="mq-doctor-error">
                            <div>
                                <strong>Unable to load doctors</strong>
                                <p>{error}</p>
                            </div>

                            <button
                                onClick={() => setRetryCount(prev => prev + 1)}
                            >
                                Try again
                            </button>
                        </div>
                    )}

                    {/* Loading */}
                    {loading && !error && (
                        <div className="mq-doctor-grid">
                            {[1, 2, 3, 4, 5, 6].map(item => (
                                <DoctorSkeleton key={item} />
                            ))}
                        </div>
                    )}

                    {/* Doctor Cards */}
                    {!loading && !error && doctors.length > 0 && (
                        <div className="mq-doctor-grid">

                            {doctors.map(doctor => (
                                <article
                                    className="mq-doctor-card"
                                    key={doctor._id}
                                >

                                    <div className="mq-doctor-top">

                                        {doctor.profileImage ? (
                                            <img
                                                src={doctor.profileImage}
                                                alt={`Dr. ${doctor.name}`}
                                                className="mq-doctor-avatar"
                                                loading="lazy"
                                            />
                                        ) : (
                                            <div className="mq-doctor-avatar">
                                                {getInitials(doctor.name)}
                                            </div>
                                        )}

                                        <div className="mq-doctor-info">
                                            <span className="mq-doctor-tag">
                                                MEDICAL SPECIALIST
                                            </span>

                                            <h3>{doctor.name}</h3>

                                            <p>
                                                {doctor.specialization || 'General'}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mq-doctor-department">
                                        <span>Department</span>
                                        <strong>
                                            {doctor.department || 'Not specified'}
                                        </strong>
                                    </div>

                                    <div className="mq-doctor-details">

                                        <div>
                                            <span>Experience</span>
                                            <strong>
                                                {doctor.experience ?? 0} years
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Consultation fee</span>
                                            <strong>
                                                {doctor.consultationFee != null
                                                    ? `₹${doctor.consultationFee}`
                                                    : 'Not specified'}
                                            </strong>
                                        </div>

                                    </div>

                                    <div className="mq-doctor-actions">

                                        <Link
                                            to={`/doctors/${doctor._id}`}
                                            className="mq-profile-button"
                                        >
                                            View profile →
                                        </Link>

                                        {user?.role === 'patient' && (
                                            <Link
                                                to={`/patient/book-appointment?doctorId=${doctor._id}`}
                                                className="mq-book-button"
                                            >
                                                Book appointment
                                            </Link>
                                        )}

                                        {!user && (
                                            <Link
                                                to="/login"
                                                className="mq-book-button"
                                            >
                                                Login to book
                                            </Link>
                                        )}

                                        {user?.role === 'doctor' && (
                                            <Link
                                                to="/doctor/availability"
                                                className="mq-book-button"
                                            >
                                                Manage availability
                                            </Link>
                                        )}

                                        {user?.role === 'admin' && (
                                            <span className="mq-admin-message">
                                                Administrator access
                                            </span>
                                        )}

                                    </div>

                                </article>
                            ))}

                        </div>
                    )}

                    {/* Empty State */}
                    {!loading && !error && doctors.length === 0 && (
                        <div className="mq-doctor-empty">
                            <div className="mq-empty-icon">⌕</div>

                            <h3>No doctors found</h3>

                            <p>
                                No doctors match your current search.
                                Try another name or specialty.
                            </p>

                            <button
                                onClick={clearFilters}
                                className="mq-book-button"
                            >
                                Clear filters
                            </button>
                        </div>
                    )}

                </section>
            </div>

        </main>
    );
}

export default Doctors;
