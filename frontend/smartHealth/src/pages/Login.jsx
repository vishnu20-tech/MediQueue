
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Login() {
    const { login } = useAuth();
    const navigate = useNavigate();

    const [role, setRole] = useState('patient');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError('');
        setLoading(true);

        try {
            const response = await login(email, password, role);
            const user = response.user;

            if (user.role === 'admin') {
                navigate('/admin/dashboard');
            } else if (user.role === 'doctor') {
                navigate('/doctor/dashboard');
            } else {
                navigate('/patient/dashboard');
            }
        } catch (err) {
            setError(
                err.response?.data?.message || 'Login failed. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mq-auth-page">
            <div className="mq-auth-card">

                <div className="mq-auth-heading">
                    <div className="mq-auth-logo">M</div>

                    <p className="mq-auth-eyebrow">
                        MEDIQUEUE HEALTHCARE
                    </p>

                    <h1>Welcome back</h1>

                    <p>
                        Sign in to continue managing your healthcare.
                    </p>
                </div>

                {error && (
                    <div className="mq-auth-error">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>

                    <div className="mq-auth-field">
                        <label htmlFor="login-role">Login as</label>

                        <select
                            id="login-role"
                            value={role}
                            onChange={(e) => setRole(e.target.value)}
                        >
                            <option value="patient">Patient</option>
                            <option value="doctor">Doctor</option>
                            <option value="admin">Administrator</option>
                        </select>
                    </div>

                    <div className="mq-auth-field">
                        <label htmlFor="login-email">Email address</label>

                        <input
                            id="login-email"
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div className="mq-auth-field">
                        <label htmlFor="login-password">Password</label>

                        <input
                            id="login-password"
                            type="password"
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="mq-auth-submit"
                        disabled={loading}
                    >
                        {loading ? 'Signing in...' : 'Sign in'}
                    </button>

                </form>

                <div className="mq-auth-footer">
                    Don't have an account?{' '}
                    <Link to="/register">Create an account</Link>
                </div>

                <div className="mq-auth-security">
                    <span>🔒</span>
                    Your account information is securely protected.
                </div>

            </div>
        </div>
    );
}

export default Login;
