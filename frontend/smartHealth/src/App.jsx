
import { Routes, Route } from 'react-router-dom';

import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

import Doctors from './pages/Doctors';
import DoctorDetails from './pages/DoctorDetails';

import Login from './pages/Login';
import Register from './pages/Register';

import PatientDashboard from './pages/PatientDashboard';
import PatientAppointments from './pages/PatientAppointments';
import BookAppointment from './pages/BookingAppointment';

import DoctorDashboard from './pages/DoctorDashboard';
import DoctorAvailability from './pages/DoctorAvailability';
import DoctorAppointments from './pages/DoctorAppointments';

import AdminDashboard from './pages/AdminDashboard';
import AdminDoctors from './pages/AdminDoctors';
import AdminDoctorAccounts from './pages/AdminDoctorAccounts';
import AdminAppointments from './pages/AdminAppointments';
import PatientQueue from './pages/PatientQueue';
import DoctorQueue from './pages/DoctorQueue';

function App() {
    return (
        <div className="mq-app">
            <Navbar />

            <main className="mq-main">
                <Routes>
                    {/* Public Routes */}
                    <Route path="/" element={<Doctors />} />
                    <Route path="/doctors" element={<Doctors />} />
                    <Route path="/doctors/:id" element={<DoctorDetails />} />

                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />

                    {/* Patient Routes */}
                    <Route element={<ProtectedRoute allowedRoles={['patient']} />}>
                        <Route path="/patient/dashboard" element={<PatientDashboard />} />
                        <Route path="/patient/book-appointment" element={<BookAppointment />} />
                        <Route path="/patient/appointments" element={<PatientAppointments />} />
                        <Route
    path="/patient/queue/:appointmentId"
    element={<PatientQueue />}
/>
                    </Route>

                    {/* Doctor Routes */}
                    <Route element={<ProtectedRoute allowedRoles={['doctor']} />}>
                        <Route path="/doctor/dashboard" element={<DoctorDashboard />} />
                        <Route path="/doctor/availability" element={<DoctorAvailability />} />
                        <Route path="/doctor/appointments" element={<DoctorAppointments />} />

                         {/* Add this route */}
    <Route
        path="/doctor/queue"
        element={<DoctorQueue />}
    />
                    </Route>

                   {/* Admin Routes */}
<Route element={<ProtectedRoute allowedRoles={['admin']} />}>
    <Route path="/admin/dashboard" element={<AdminDashboard />} />
    <Route path="/admin/doctors" element={<AdminDoctors />} />
    <Route path="/admin/doctor-accounts" element={<AdminDoctorAccounts />} />
    <Route path="/admin/appointments" element={<AdminAppointments />} />
</Route>
                </Routes>
            </main>
        </div>
    );
}

export default App;
