
import { useEffect, useState } from 'react';
import axios from 'axios';

const API = axios.create({
    baseURL: import.meta.env.MEDIQUEUE_API_URL || 'http://localhost:3000',
    withCredentials: true
});

function AdminDoctors() {
    const [doctors, setDoctors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [deletingId, setDeletingId] = useState('');
    const [editingId, setEditingId] = useState('');
    const [search, setSearch] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState('');

    const [formData, setFormData] = useState({
        name: '',
        specialization: '',
        department: '',
        experience: '',
        consultationFee: ''
    });

    const fetchDoctors = async () => {
        try {
            setLoading(true);
            setError('');

            const res = await API.get('/doctors');
            setDoctors(res.data.doctors || []);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to load doctors.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDoctors();
    }, []);

    // Release temporary preview URLs when they change or component unmounts
    useEffect(() => {
        return () => {
            if (imagePreview.startsWith('blob:')) {
                URL.revokeObjectURL(imagePreview);
            }
        };
    }, [imagePreview]);

    const handleEdit = (doctor) => {
        setEditingId(doctor._id);

        setFormData({
            name: doctor.name || '',
            specialization: doctor.specialization || '',
            department: doctor.department || '',
            experience: doctor.experience ?? '',
            consultationFee: doctor.consultationFee ?? ''
        });

        setImageFile(null);
        setImagePreview(doctor.profileImage || '');

        setMessage('');
        setError('');
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];

        if (!file) return;

        const allowedTypes = [
            'image/jpeg',
            'image/png',
            'image/webp'
        ];

        if (!allowedTypes.includes(file.type)) {
            setError('Only JPG, PNG and WEBP images are allowed.');
            e.target.value = '';
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError('Image size must be less than 5 MB.');
            e.target.value = '';
            return;
        }

        setError('');
        setImageFile(file);
        setImagePreview(URL.createObjectURL(file));
    };

    // UPLOAD DOCTOR PROFILE IMAGE
    const handleImageUpload = async () => {
        if (!imageFile || !editingId) {
            setError('Please select an image first.');
            return;
        }

        try {
            setUploadingImage(true);
            setError('');
            setMessage('');

            const formData = new FormData();
            formData.append('image', imageFile);

            const res = await API.patch(
                `/admin/doctors/${editingId}/image`,
                formData
            );

            const updatedDoctor = res.data.doctor;

            setDoctors(prev =>
                prev.map(doctor =>
                    doctor._id === editingId
                        ? { ...doctor, ...updatedDoctor }
                        : doctor
                )
            );

            setImageFile(null);
            setImagePreview(updatedDoctor.profileImage || '');

            setMessage(
                res.data.message || 'Profile image uploaded successfully.'
            );

        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Failed to upload profile image.'
            );
        } finally {
            setUploadingImage(false);
        }
    };

    const handleUpdate = async (e) => {
        e.preventDefault();

        try {
            setSaving(true);
            setError('');
            setMessage('');

            const updatedData = {
                ...formData,
                experience: Number(formData.experience),
                consultationFee: Number(formData.consultationFee)
            };

            const res = await API.put(
                `/doctors/${editingId}`,
                updatedData
            );

            setDoctors(prev =>
                prev.map(doctor =>
                    doctor._id === editingId
                        ? { ...doctor, ...updatedData }
                        : doctor
                )
            );

            setMessage(res.data.message || 'Doctor updated successfully.');
            setEditingId('');
            setImageFile(null);
            setImagePreview('');

        } catch (err) {
            setError(err.response?.data?.message || 'Failed to update doctor.');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this doctor?')) return;

        try {
            setDeletingId(id);
            setError('');
            setMessage('');

            const res = await API.delete(`/admin/doctors/${id}`);

            setDoctors(prev => prev.filter(doctor => doctor._id !== id));
            setMessage(res.data.message || 'Doctor deleted successfully.');

            if (editingId === id) {
                setEditingId('');
                setImageFile(null);
                setImagePreview('');
            }

        } catch (err) {
            setError(err.response?.data?.message || 'Failed to delete doctor.');
        } finally {
            setDeletingId('');
        }
    };

    const filteredDoctors = doctors.filter(doctor => {
        const text = search.toLowerCase();

        return (
            doctor.name?.toLowerCase().includes(text) ||
            doctor.specialization?.toLowerCase().includes(text) ||
            doctor.department?.toLowerCase().includes(text)
        );
    });

    const getInitials = (name) =>
        name?.split(' ').map(part => part[0]).join('').slice(0, 2).toUpperCase() || 'DR';

    return (
        <div className="mq-admin-doctors">
            <div className="mq-admin-doctors-container">

                <div className="mq-admin-doctors-header">
                    <div>
                        <span className="mq-admin-doctors-eyebrow">
                            ADMINISTRATION
                        </span>
                        <h2>Manage Doctors</h2>
                        <p>View, update and manage registered medical professionals.</p>
                    </div>

                    <button
                        className="mq-admin-doctors-refresh"
                        onClick={fetchDoctors}
                        disabled={loading}
                    >
                        ↻ {loading ? 'Loading...' : 'Refresh'}
                    </button>
                </div>

                {message && (
                    <div className="mq-admin-doctors-alert success">
                        <span>✓ {message}</span>
                        <button onClick={() => setMessage('')}>×</button>
                    </div>
                )}

                {error && (
                    <div className="mq-admin-doctors-alert error">
                        <span>{error}</span>
                        <button onClick={() => setError('')}>×</button>
                    </div>
                )}

                {editingId && (
                    <section className="mq-admin-doctors-edit">

                        <div className="mq-admin-doctors-edit-heading">
                            <div>
                                <h3>Edit Doctor</h3>
                                <p>Update the doctor's professional information.</p>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    setEditingId('');
                                    setImageFile(null);
                                    setImagePreview('');
                                }}
                                className="mq-admin-doctors-close"
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleUpdate}>

                            <div className="mq-admin-doctors-form-grid">
                                {[
                                    ['name', 'Doctor Name', 'text'],
                                    ['specialization', 'Specialization', 'text'],
                                    ['department', 'Department', 'text'],
                                    ['experience', 'Experience (Years)', 'number'],
                                    ['consultationFee', 'Consultation Fee (₹)', 'number']
                                ].map(([key, label, type]) => (
                                    <div className="mq-admin-doctors-field" key={key}>
                                        <label>{label}</label>
                                        <input
                                            type={type}
                                            min={type === 'number' ? '0' : undefined}
                                            value={formData[key]}
                                            onChange={e =>
                                                setFormData(prev => ({
                                                    ...prev,
                                                    [key]: e.target.value
                                                }))
                                            }
                                            required
                                        />
                                    </div>
                                ))}
                            </div>

                            {/* DOCTOR PROFILE IMAGE */}
                            <div className="mq-admin-doctors-image-upload">
                                <h4>Doctor Profile Photo</h4>

                                {imagePreview && (
                                    <img
                                        src={imagePreview}
                                        alt="Doctor preview"
                                        className="mq-admin-doctors-image-preview"
                                    />
                                )}

                                <input
                                    type="file"
                                    accept=".jpg,.jpeg,.png,.webp"
                                    onChange={handleImageChange}
                                />

                                <p>
                                    JPG, PNG or WEBP. Maximum size: 5 MB.
                                </p>

                                <button
                                    type="button"
                                    onClick={handleImageUpload}
                                    disabled={!imageFile || uploadingImage}
                                    className="mq-admin-doctors-upload-btn"
                                >
                                    {uploadingImage
                                        ? 'Uploading...'
                                        : 'Upload Profile Photo'}
                                </button>
                            </div>

                            <div className="mq-admin-doctors-form-actions">
                                <button
                                    type="submit"
                                    className="mq-admin-doctors-save"
                                    disabled={saving}
                                >
                                    {saving ? 'Saving...' : 'Save Changes'}
                                </button>

                                <button
                                    type="button"
                                    className="mq-admin-doctors-cancel"
                                    onClick={() => {
                                        setEditingId('');
                                        setImageFile(null);
                                        setImagePreview('');
                                    }}
                                    disabled={saving || uploadingImage}
                                >
                                    Cancel
                                </button>
                            </div>

                        </form>
                    </section>
                )}

                <section className="mq-admin-doctors-list">

                    <div className="mq-admin-doctors-list-header">
                        <div>
                            <h3>Doctor Directory</h3>
                            <p>
                                {filteredDoctors.length} of {doctors.length} doctors
                            </p>
                        </div>

                        <div className="mq-admin-doctors-search">
                            <span>⌕</span>
                            <input
                                type="text"
                                placeholder="Search name, specialization or department..."
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                            />
                        </div>
                    </div>

                    {loading ? (
                        <div className="mq-admin-doctors-loading">
                            <div className="mq-admin-doctors-spinner"></div>
                            <p>Loading doctors...</p>
                        </div>
                    ) : filteredDoctors.length > 0 ? (
                        <div className="mq-admin-doctors-table-wrapper">

                            <table className="mq-admin-doctors-table">
                                <thead>
                                    <tr>
                                        <th>Doctor</th>
                                        <th>Specialization</th>
                                        <th>Department</th>
                                        <th>Experience</th>
                                        <th>Fee</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {filteredDoctors.map(doctor => (
                                        <tr key={doctor._id}>
                                            <td>
                                                <div className="mq-admin-doctors-person">

                                                    {doctor.profileImage ? (
                                                        <img
                                                            src={doctor.profileImage}
                                                            alt={doctor.name}
                                                            className="mq-admin-doctors-avatar"
                                                        />
                                                    ) : (
                                                        <div className="mq-admin-doctors-avatar">
                                                            {getInitials(doctor.name)}
                                                        </div>
                                                    )}

                                                    <div>
                                                        <strong>Dr. {doctor.name}</strong>
                                                        <span>Medical professional</span>
                                                    </div>
                                                </div>
                                            </td>

                                            <td>
                                                <span className="mq-admin-doctors-specialization">
                                                    {doctor.specialization || '—'}
                                                </span>
                                            </td>

                                            <td>{doctor.department || '—'}</td>
                                            <td>{doctor.experience ?? '—'} years</td>
                                            <td>₹{doctor.consultationFee ?? '—'}</td>

                                            <td>
                                                <div className="mq-admin-doctors-actions">
                                                    <button
                                                        className="mq-admin-doctors-edit-btn"
                                                        onClick={() => handleEdit(doctor)}
                                                        disabled={deletingId === doctor._id}
                                                    >
                                                        Edit
                                                    </button>

                                                    <button
                                                        className="mq-admin-doctors-delete-btn"
                                                        onClick={() => handleDelete(doctor._id)}
                                                        disabled={deletingId === doctor._id}
                                                    >
                                                        {deletingId === doctor._id ? 'Deleting...' : 'Delete'}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                        </div>
                    ) : (
                        <div className="mq-admin-doctors-empty">
                            <div>Dr</div>
                            <h4>{search ? 'No matching doctors' : 'No doctors found'}</h4>
                            <p>
                                {search
                                    ? 'Try another search term.'
                                    : 'There are currently no registered doctors.'}
                            </p>
                        </div>
                    )}

                </section>
            </div>
        </div>
    );
}

export default AdminDoctors;
