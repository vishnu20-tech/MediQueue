
import { useEffect, useState } from 'react';
import axios from 'axios';

const API = axios.create({
    baseURL: import.meta.env.MEDIQUEUE_API_URL || 'http://localhost:3000',
    withCredentials: true
});

function AdminDoctorAccounts() {
    const [doctors, setDoctors] = useState([]);
    const [doctorId, setDoctorId] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const fetchDoctors = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await API.get('/doctors');
            setDoctors(response.data.doctors || []);
        } catch (err) {
            setError(
                err.response?.data?.message || 'Failed to load doctors.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDoctors();
    }, []);

    const availableDoctors = doctors.filter(
        doctor => !doctor.hasAccount
    );

    const selectedDoctor = doctors.find(
        doctor => doctor._id === doctorId
    );

    const handleSubmit = async (e) => {
        e.preventDefault();

        setMessage('');
        setError('');

        const cleanEmail = email.trim().toLowerCase();

        if (!doctorId) {
            setError('Please select a doctor.');
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            setError('Please enter a valid email address.');
            return;
        }

        if (password.length < 8) {
            setError('Password must contain at least 8 characters.');
            return;
        }

        try {
            setCreating(true);

            const response = await API.post(
                `/admin/doctors/${doctorId}/account`,
                {
                    email: cleanEmail,
                    password
                }
            );

            setMessage(
                response.data.message ||
                'Doctor account created successfully.'
            );

            setDoctorId('');
            setEmail('');
            setPassword('');
            setShowPassword(false);

            await fetchDoctors();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Failed to create doctor account.'
            );
        } finally {
            setCreating(false);
        }
    };

    if (loading) {
        return (
            <div className="mq-account-loading">
                <div className="mq-account-spinner"></div>
                <p>Loading doctors...</p>
            </div>
        );
    }

    return (
        <div className="mq-account-page">
            <div className="mq-account-container">

                <div className="mq-account-header">
                    <span className="mq-account-eyebrow">
                        ADMINISTRATION
                    </span>

                    <h2>Create Doctor Account</h2>

                    <p>
                        Set up secure login credentials for an existing doctor.
                    </p>
                </div>

                <div className="mq-account-layout">

                    <section className="mq-account-card">

                        <div className="mq-account-card-heading">
                            <div className="mq-account-heading-icon">+</div>

                            <div>
                                <h3>Account Details</h3>
                                <p>Enter the doctor's login information.</p>
                            </div>
                        </div>

                        {message && (
                            <div className="mq-account-alert success">
                                <span>✓ {message}</span>
                                <button type="button" onClick={() => setMessage('')}>×</button>
                            </div>
                        )}

                        {error && (
                            <div className="mq-account-alert error">
                                <span>{error}</span>
                                <button type="button" onClick={() => setError('')}>×</button>
                            </div>
                        )}

                        <form onSubmit={handleSubmit}>

                            <div className="mq-account-field">
                                <label htmlFor="doctorId">Select Doctor</label>

                                <select
                                    id="doctorId"
                                    value={doctorId}
                                    onChange={e => setDoctorId(e.target.value)}
                                    required
                                >
                                    <option value="">Choose a doctor</option>

                                    {availableDoctors.map(doctor => (
                                        <option key={doctor._id} value={doctor._id}>
                                            {doctor.name} - {doctor.specialization}
                                        </option>
                                    ))}
                                </select>

                                <small>
                                    {availableDoctors.length} doctor profiles available for account creation.
                                </small>
                            </div>

                            <div className="mq-account-field">
                                <label htmlFor="doctorEmail">Doctor Email</label>

                                <input
                                    id="doctorEmail"
                                    type="email"
                                    placeholder="doctor@example.com"
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                    required
                                />

                                <small>This email will be used for login.</small>
                            </div>

                            <div className="mq-account-field">
                                <label htmlFor="doctorPassword">
                                    Temporary Password
                                </label>

                                <div className="mq-account-password">
                                    <input
                                        id="doctorPassword"
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder="Enter temporary password"
                                        value={password}
                                        onChange={e => setPassword(e.target.value)}
                                        minLength={8}
                                        required
                                    />

                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(prev => !prev)}
                                    >
                                        {showPassword ? 'Hide' : 'Show'}
                                    </button>
                                </div>

                                <small>Use at least 8 characters.</small>
                            </div>

                            <button
                                type="submit"
                                className="mq-account-submit"
                                disabled={!doctorId || !email.trim() || !password || creating}
                            >
                                {creating
                                    ? 'Creating Account...'
                                    : 'Create Doctor Account →'}
                            </button>

                        </form>
                    </section>

                    <aside className="mq-account-sidebar">

                        <div className="mq-account-preview">
                            <span className="mq-account-preview-label">
                                SELECTED DOCTOR
                            </span>

                            {selectedDoctor ? (
                                <>
                                    <div className="mq-account-doctor-avatar">
                                        {selectedDoctor.name
                                            ?.split(' ')
                                            .map(part => part[0])
                                            .join('')
                                            .slice(0, 2)
                                            .toUpperCase()}
                                    </div>

                                    <h3>Dr. {selectedDoctor.name}</h3>
                                    <p>{selectedDoctor.specialization}</p>

                                    <span className="mq-account-selected">
                                        ✓ Doctor selected
                                    </span>
                                </>
                            ) : (
                                <div className="mq-account-no-selection">
                                    <div>Dr</div>
                                    <p>Select a doctor to preview their profile.</p>
                                </div>
                            )}
                        </div>

                        <div className="mq-account-info">
                            <h4>Important Information</h4>

                            <ul>
                                <li><span>✓</span>Select an existing doctor profile.</li>
                                <li><span>✓</span>Use a unique email address.</li>
                                <li><span>✓</span>Share credentials securely.</li>
                                <li><span>✓</span>The doctor can use these credentials to log in.</li>
                            </ul>
                        </div>

                    </aside>

                </div>
            </div>
        </div>
    );
}

export default AdminDoctorAccounts;
