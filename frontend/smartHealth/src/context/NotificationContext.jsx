
import {
    createContext,
    useContext,
    useEffect,
    useState
} from 'react';

import axios from 'axios';
import { useAuth } from './AuthContext';
import { useSocket } from './SocketContext';

const NotificationContext = createContext(null);

const API = axios.create({
    baseURL: import.meta.env.MEDIQUEUE_API_URL || 'http://localhost:3000',
    withCredentials: true
});

export function NotificationProvider({ children }) {

    const { user } = useAuth();
    const socket = useSocket();

    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(false);

    // FETCH NOTIFICATIONS
    const fetchNotifications = async () => {
        try {
            setLoading(true);

            const [notificationsRes, countRes] = await Promise.all([
                API.get('/notifications'),
                API.get('/notifications/unread-count')
            ]);

            setNotifications(notificationsRes.data.notifications);
            setUnreadCount(countRes.data.count);

        } catch (error) {
            console.error(
                'Failed to fetch notifications:',
                error.message
            );
        } finally {
            setLoading(false);
        }
    };

    // LOAD NOTIFICATIONS WHEN USER LOGS IN
    useEffect(() => {
        if (!user) {
            setNotifications([]);
            setUnreadCount(0);
            return;
        }

        fetchNotifications();
    }, [user]);

    // RECEIVE LIVE NOTIFICATIONS
    useEffect(() => {
        if (!socket) return;

        const handleNewNotification = (notification) => {
            setNotifications(prev => [
                notification,
                ...prev.filter(item => item._id !== notification._id)
            ]);

            if (!notification.isRead) {
                setUnreadCount(prev => prev + 1);
            }
        };

        socket.on('notification:new', handleNewNotification);

        return () => {
            socket.off('notification:new', handleNewNotification);
        };
    }, [socket]);

    // MARK ONE NOTIFICATION AS READ
    const markAsRead = async (notificationId) => {
        try {
            const notification = notifications.find(
                item => item._id === notificationId
            );

            if (!notification || notification.isRead) return;

            const response = await API.patch(
                `/notifications/${notificationId}/read`
            );

            setNotifications(prev =>
                prev.map(item =>
                    item._id === notificationId
                        ? response.data.notification
                        : item
                )
            );

            setUnreadCount(prev => Math.max(0, prev - 1));

        } catch (error) {
            console.error(
                'Failed to mark notification as read:',
                error.message
            );
        }
    };

    // MARK ALL NOTIFICATIONS AS READ
    const markAllAsRead = async () => {
        try {
            await API.patch('/notifications/read-all');

            setNotifications(prev =>
                prev.map(item => ({
                    ...item,
                    isRead: true
                }))
            );

            setUnreadCount(0);

        } catch (error) {
            console.error(
                'Failed to mark all as read:',
                error.message
            );
        }
    };

    return (
        <NotificationContext.Provider
            value={{
                notifications,
                unreadCount,
                loading,
                fetchNotifications,
                markAsRead,
                markAllAsRead
            }}
        >
            {children}
        </NotificationContext.Provider>
    );
}

export function useNotifications() {
    return useContext(NotificationContext);
}
