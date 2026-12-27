
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Register() {
    const { register } = useAuth();
    const navigate = useNavigate();

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (password.length < 8) {
            return setError('Password must contain at least 8 characters');
        }

        if (password !== confirmPassword) {
            return setError('Passwords do not match');
        }

        try {
            setLoading(true);

            await register(name, email, password);

            navigate('/patient/dashboard');
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Registration failed. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mq-auth-page">
            <div className="mq-auth-card mq-register-card">

                <div className="mq-auth-heading">
                    <div className="mq-auth-logo">M</div>

                    <p className="mq-auth-eyebrow">
                        MEDIQUEUE HEALTHCARE
                    </p>

                    <h1>Create your account</h1>

                    <p>
                        Join MediQueue and manage your healthcare appointments.
                    </p>
                </div>

                {error && (
                    <div className="mq-auth-error">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>

                    <div className="mq-auth-field">
                        <label htmlFor="register-name">Full name</label>

                        <input
                            id="register-name"
                            type="text"
                            placeholder="Enter your full name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                        />
                    </div>

                    <div className="mq-auth-field">
                        <label htmlFor="register-email">Email address</label>

                        <input
                            id="register-email"
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div className="mq-auth-field">
                        <label htmlFor="register-role">Register as</label>

                        <select id="register-role" value="patient" disabled>
                            <option value="patient">Patient</option>
                        </select>
                    </div>

                    <div className="mq-auth-field">
                        <label htmlFor="register-password">Password</label>

                        <input
                            id="register-password"
                            type="password"
                            placeholder="Minimum 8 characters"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            minLength={8}
                            required
                        />
                    </div>

                    <div className="mq-auth-field">
                        <label htmlFor="register-confirm-password">
                            Confirm password
                        </label>

                        <input
                            id="register-confirm-password"
                            type="password"
                            placeholder="Re-enter your password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="mq-auth-submit"
                        disabled={loading}
                    >
                        {loading ? 'Creating account...' : 'Create account'}
                    </button>

                </form>

                <div className="mq-auth-footer">
                    Already have an account?{' '}
                    <Link to="/login">Sign in</Link>
                </div>

                <div className="mq-auth-security">
                    <span>🔒</span>
                    Your personal information is securely protected.
                </div>

            </div>
        </div>
    );
}

export default Register;
