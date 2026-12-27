
import { createContext, useContext, useEffect, useState } from 'react';
import axios from 'axios';

const AuthContext = createContext();

const API = axios.create({
    baseURL: import.meta.env.MEDIQUEUE_API_URL || 'http://localhost:3000',
    withCredentials: true
});

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // Check whether user is already logged in
    useEffect(() => {
        const checkAuth = async () => {
            try {
                const response = await API.get('/auth/me');
                setUser(response.data.user);
            } catch (error) {
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        checkAuth();
    }, []);

    // Login with role verification
    const login = async (email, password, role) => {
        const response = await API.post('/auth/login', {
            email,
            password,
            role
        });

        setUser(response.data.user);
        return response.data;
    };

    // Patient registration
    const register = async (name, email, password) => {
        const response = await API.post('/auth/register', {
            name,
            email,
            password
        });

        setUser(response.data.user);
        return response.data;
    };

    // Logout
    const logout = async () => {
        try {
            await API.post('/auth/logout');
        } finally {
            setUser(null);
        }
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                login,
                register,
                logout
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

// Custom hook
export const useAuth = () => useContext(AuthContext);
