import Contact from '../models/contact.model.js';
import sendEmail from '../utils/sendEmail.js';

// CREATE CONTACT
export const createContact = async (req, res) => {
    try {
        const { name, email, phone, role, message } = req.body;

        // ✅ FIX: use different variable name
        const newContact = new Contact({
            name,
            email,
            phone,
            role,
            message
        });

        await newContact.save();

        // Send email to admin
        const adminEmail = process.env.EMAIL_USER;

        const adminMessage = `
            <h2>New Contact Request</h2>
            <p><strong>Name:</strong> ${name}</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Phone:</strong> ${phone || 'N/A'}</p>
            <p><strong>Role:</strong> ${role}</p>
            <p><strong>Message:</strong> ${message}</p>
        `;

        try {
            await sendEmail({
                email: adminEmail,
                subject: `New Contact Message from ${name}`,
                message: adminMessage
            });
        } catch (emailErr) {
            console.error("Email Error:", emailErr.message);
        }

        res.status(201).json({
            success: true,
            message: "Message sent successfully"
        });

    } catch (err) {
        console.error("Contact Error:", err);
        res.status(500).json({
            success: false,
            message: err.message || "Failed to send message"
        });
    }
};


// GET ALL CONTACTS
export const getAllContacts = async (req, res) => {
    try {
        const contacts = await Contact.find().sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            contacts
        });

    } catch (err) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch contacts"
        });
    }
};