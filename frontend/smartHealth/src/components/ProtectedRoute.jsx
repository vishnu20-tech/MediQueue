
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function ProtectedRoute({ allowedRoles }) {
    const { user, loading } = useAuth();

    // Wait until authentication check finishes
    if (loading) {
        return (
            <div className="text-center mt-5">
                <div className="spinner-border text-primary"></div>
                <p>Checking authentication...</p>
            </div>
        );
    }

    // User is not logged in
    if (!user) {
        return <Navigate to="/login" replace />;
    }

    // User does not have permission
    if (allowedRoles && !allowedRoles.includes(user.role)) {
        return <Navigate to="/" replace />;
    }

    return <Outlet />;
}

export default ProtectedRoute;
