
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useState } from 'react';
import { useNotifications } from '../context/NotificationContext';

function Navbar() {
    const { user, logout, loading } = useAuth();
    const navigate = useNavigate();

    const [menuOpen, setMenuOpen] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);

    const {
        notifications,
        unreadCount,
        loading: notificationLoading,
        markAsRead,
        markAllAsRead
    } = useNotifications();

    const handleLogout = async () => {
        try {
            await logout();
            setMenuOpen(false);
            setShowNotifications(false);
            navigate('/login');
        } catch (error) {
            console.error('Logout failed:', error);
        }
    };

    const closeMenu = () => setMenuOpen(false);

    const navLinkClass = ({ isActive }) =>
        `mq-nav-link ${isActive ? 'active' : ''}`;

    return (
        <nav className="mq-navbar">
            <div className="mq-nav-container">

                {/* Brand */}
                <Link to="/" className="mq-brand" onClick={closeMenu}>
                    <span className="mq-brand-icon">M</span>
                    <span>MediQueue</span>
                </Link>

                {/* Mobile Menu Button */}
                <button
                    className="mq-menu-toggle"
                    onClick={() => setMenuOpen(!menuOpen)}
                    aria-label="Toggle navigation"
                    aria-expanded={menuOpen}
                >
                    {menuOpen ? '✕' : '☰'}
                </button>

                {/* Navigation */}
                <div className={`mq-nav-content ${menuOpen ? 'show' : ''}`}>

                    <div className="mq-nav-links">

                        <NavLink to="/" end className={navLinkClass} onClick={closeMenu}>
                            Home
                        </NavLink>

                        <NavLink to="/doctors" className={navLinkClass} onClick={closeMenu}>
                            Find Doctors
                        </NavLink>

                        {/* Doctor Links */}
                        {!loading && user?.role === 'doctor' && (
                            <>
                                <NavLink to="/doctor/availability" className={navLinkClass} onClick={closeMenu}>
                                    Availability
                                </NavLink>

                                <NavLink to="/doctor/appointments" className={navLinkClass} onClick={closeMenu}>
                                    Appointments
                                </NavLink>
                            </>
                        )}

                        {/* Admin Links */}
                        {!loading && user?.role === 'admin' && (
                            <>
                                <NavLink to="/admin/doctors" className={navLinkClass} onClick={closeMenu}>
                                    Manage Doctors
                                </NavLink>

                                <NavLink to="/admin/doctor-accounts" className={navLinkClass} onClick={closeMenu}>
                                    Doctor Accounts
                                </NavLink>
                            </>
                        )}

                        {/* Patient Links */}
                        {!loading && user?.role === 'patient' && (
                            <NavLink to="/patient/appointments" className={navLinkClass} onClick={closeMenu}>
                                My Appointments
                            </NavLink>
                        )}

                        {/* Dashboard */}
                        {!loading && user && (
                            <NavLink
                                to={`/${user.role}/dashboard`}
                                className={navLinkClass}
                                onClick={closeMenu}
                            >
                                Dashboard
                            </NavLink>
                        )}

                    </div>

                    {/* Right Actions */}
                    {!loading && (
                        <div className="mq-nav-actions">

                            {user && (
                                <div className="mq-notification-wrapper">

                                    <button
                                        className="mq-notification-btn"
                                        onClick={() => setShowNotifications(prev => !prev)}
                                        aria-label="Notifications"
                                        aria-expanded={showNotifications}
                                    >
                                        <span>♧</span>

                                        {unreadCount > 0 && (
                                            <span className="mq-notification-badge">
                                                {unreadCount > 99 ? '99+' : unreadCount}
                                            </span>
                                        )}
                                    </button>

                                    {showNotifications && (
                                        <div className="mq-notification-dropdown">

                                            <div className="mq-notification-header">
                                                <div>
                                                    <h3>Notifications</h3>
                                                    <span>{unreadCount} unread</span>
                                                </div>

                                                {unreadCount > 0 && (
                                                    <button
                                                        onClick={markAllAsRead}
                                                        className="mq-mark-all-btn"
                                                    >
                                                        Mark all read
                                                    </button>
                                                )}
                                            </div>

                                            <div className="mq-notification-list">

                                                {notificationLoading ? (
                                                    <p className="mq-notification-empty">
                                                        Loading notifications...
                                                    </p>
                                                ) : notifications.length === 0 ? (
                                                    <p className="mq-notification-empty">
                                                        You're all caught up!
                                                    </p>
                                                ) : (
                                                    notifications.map(notification => (
                                                        <button
                                                            key={notification._id}
                                                            className={`mq-notification-item ${
                                                                notification.isRead ? '' : 'unread'
                                                            }`}
                                                            onClick={() => markAsRead(notification._id)}
                                                        >
                                                            <span className="mq-notification-dot">
                                                                •
                                                            </span>

                                                            <span className="mq-notification-content">
                                                                <strong>{notification.title}</strong>

                                                                <span>{notification.message}</span>

                                                                <small>
                                                                    {new Date(notification.createdAt).toLocaleString()}
                                                                </small>
                                                            </span>
                                                        </button>
                                                    ))
                                                )}

                                            </div>
                                        </div>
                                    )}

                                </div>
                            )}

                            {!user ? (
                                <>
                                    <Link to="/login" className="mq-login-btn" onClick={closeMenu}>
                                        Login
                                    </Link>

                                    <Link to="/register" className="mq-primary-btn" onClick={closeMenu}>
                                        Get Started
                                    </Link>
                                </>
                            ) : (
                                <>
                                    <span className="mq-user-name">
                                        {user.name}
                                    </span>

                                    <button className="mq-logout-btn" onClick={handleLogout}>
                                        Logout
                                    </button>
                                </>
                            )}

                            <Link to="/doctors" className="mq-book-btn" onClick={closeMenu}>
                                Book Appointment
                            </Link>

                        </div>
                    )}

                </div>
            </div>
        </nav>
    );
}

export default Navbar;
