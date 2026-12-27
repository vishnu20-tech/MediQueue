const mongoose = require('mongoose');
require('dotenv').config();

const Doctor = require('./models/doctor');

const doctors = [
    {
        name: "Dr. Ravi Kumar",
        specialization: "Cardiologist",
        department: "Cardiology",
        experience: 12,
        consultationFee: 600
    },
    {
        name: "Dr. Priya Sharma",
        specialization: "Dermatologist",
        department: "Dermatology",
        experience: 8,
        consultationFee: 500
    },
    {
        name: "Dr. Arjun Reddy",
        specialization: "Neurologist",
        department: "Neurology",
        experience: 15,
        consultationFee: 800
    },
    {
        name: "Dr. Sneha Rao",
        specialization: "Pediatrician",
        department: "Pediatrics",
        experience: 7,
        consultationFee: 400
    },
    {
        name: "Dr. Kiran Kumar",
        specialization: "Orthopedic",
        department: "Orthopedics",
        experience: 10,
        consultationFee: 550
    },
    {
        name: "Dr. Anjali Verma",
        specialization: "Gynecologist",
        department: "Gynecology",
        experience: 9,
        consultationFee: 500
    },
    {
        name: "Dr. Suresh Babu",
        specialization: "ENT Specialist",
        department: "ENT",
        experience: 14,
        consultationFee: 650
    },
    {
        name: "Dr. Meena Devi",
        specialization: "Ophthalmologist",
        department: "Ophthalmology",
        experience: 6,
        consultationFee: 450
    },
    {
        name: "Dr. Venkatesh Rao",
        specialization: "Psychiatrist",
        department: "Psychiatry",
        experience: 11,
        consultationFee: 700
    },
    {
        name: "Dr. Pooja Reddy",
        specialization: "Dentist",
        department: "Dental",
        experience: 5,
        consultationFee: 350
    },
    {
        name: "Dr. Mahesh Babu",
        specialization: "General Physician",
        department: "General Medicine",
        experience: 18,
        consultationFee: 500
    },
    {
        name: "Dr. Lakshmi Priya",
        specialization: "Endocrinologist",
        department: "Endocrinology",
        experience: 9,
        consultationFee: 750
    },
    {
        name: "Dr. Naveen Kumar",
        specialization: "Pulmonologist",
        department: "Pulmonology",
        experience: 13,
        consultationFee: 650
    },
    {
        name: "Dr. Divya Sharma",
        specialization: "Gastroenterologist",
        department: "Gastroenterology",
        experience: 8,
        consultationFee: 600
    },
    {
        name: "Dr. Rahul Varma",
        specialization: "Urologist",
        department: "Urology",
        experience: 16,
        consultationFee: 800
    },
    {
        name: "Dr. Swathi Reddy",
        specialization: "Oncologist",
        department: "Oncology",
        experience: 10,
        consultationFee: 900
    },
    {
        name: "Dr. Prakash Rao",
        specialization: "Nephrologist",
        department: "Nephrology",
        experience: 12,
        consultationFee: 750
    },
    {
        name: "Dr. Haritha Devi",
        specialization: "Rheumatologist",
        department: "Rheumatology",
        experience: 7,
        consultationFee: 650
    },
    {
        name: "Dr. Ajay Kumar",
        specialization: "General Surgeon",
        department: "General Surgery",
        experience: 14,
        consultationFee: 700
    },
    {
        name: "Dr. Nandini Rao",
        specialization: "Dietitian",
        department: "Nutrition",
        experience: 6,
        consultationFee: 400
    }
];

const seedDoctors = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB Connected");

        await Doctor.deleteMany({});
        console.log("Old doctors deleted");

        await Doctor.insertMany(doctors);

        console.log("20 Doctors Added Successfully");

    } catch (error) {
        console.log("Seeding Error:", error.message);

    } finally {
        await mongoose.connection.close();
    }
};

seedDoctors();