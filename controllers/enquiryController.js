const Enquiry = require('../models/Enquiry');
const nodemailer = require('nodemailer');

// @desc    Create new enquiry
// @route   POST /api/enquiries
// @access  Public
const createEnquiry = async (req, res) => {
    try {
        const { name, email, phone, subject, message, destination } = req.body;
        // 1. Save to Database
        const enquiry = new Enquiry({ name, email, phone, subject, message, destination });
        const createdEnquiry = await enquiry.save();

        // 2. Respond immediately to the client
        res.status(201).json(createdEnquiry);

        // 3. Handle Email in Background (Completely non-blocking)
        (async () => {
            try {
                let transporter;
                if (process.env.EMAIL_USER && process.env.EMAIL_PASS && process.env.EMAIL_PASS !== 'the_16_letter_password_here') {
                    transporter = nodemailer.createTransport({
                        service: 'gmail',
                        auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
                    });
                } else {
                    console.log('No valid EMAIL_PASS found. Using Ethereal test account for Enquiry...');
                    let testAccount = await nodemailer.createTestAccount();
                    transporter = nodemailer.createTransport({
                        host: "smtp.ethereal.email",
                        port: 587,
                        secure: false,
                        auth: { user: testAccount.user, pass: testAccount.pass },
                    });
                }

                // A. Send email notification to the Admin
                const adminMailOptions = {
                    from: `"Ravana Holidays System" <${process.env.EMAIL_USER || 'system@ravanaholidays.com'}>`,
                    to: process.env.EMAIL_USER || 'ravanaholidaysofficial@gmail.com',
                    subject: `New Enquiry from ${name}: ${subject || 'Website Contact Form'}`,
                    html: `
                        <h3>New Contact Enquiry Received</h3>
                        <p><strong>Name:</strong> ${name}</p>
                        <p><strong>Email:</strong> ${email}</p>
                        <p><strong>Phone:</strong> ${phone}</p>
                        <p><strong>Subject:</strong> ${subject || 'N/A'}</p>
                        <p><strong>Message:</strong><br/> ${message}</p>
                        <p>Please log into your Admin Panel to manage this enquiry.</p>
                    `
                };

                let adminInfo = await transporter.sendMail(adminMailOptions);
                if (!process.env.EMAIL_PASS || process.env.EMAIL_PASS === 'the_16_letter_password_here') {
                    console.log("Admin Enquiry Email URL: %s", nodemailer.getTestMessageUrl(adminInfo));
                }

                // B. Send confirmation email to the Customer ("given mail id")
                const userMailOptions = {
                    from: `"Ravana Holidays" <${process.env.EMAIL_USER || 'no-reply@ravanaholidays.com'}>`,
                    to: email,
                    subject: `We received your enquiry! - Ravana Holidays ✈️🌍`,
                    html: `
                        <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333; line-height: 1.6; border: 1px solid #eee; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
                            <div style="background: linear-gradient(135deg, #EF4444, #F87171); color: white; padding: 30px 20px; text-align: center;">
                                <h1 style="margin: 0; font-size: 26px; font-weight: bold; letter-spacing: 0.5px;">Thank You for Reaching Out!</h1>
                                <p style="margin: 5px 0 0 0; opacity: 0.9; font-size: 16px;">We have received your enquiry</p>
                            </div>
                            <div style="padding: 30px 25px; background-color: #ffffff;">
                                <p style="font-size: 16px; margin-top: 0;">Hello <strong>${name}</strong>,</p>
                                <p style="font-size: 16px;">Thank you for contacting Ravana Holidays! We have successfully received your enquiry regarding <strong>${subject || 'General Inquiry'}</strong>. Our travel experts are already looking into your request and will get back to you within 24 hours.</p>
                                
                                <div style="background-color: #F9FAFB; padding: 20px; border-radius: 8px; margin: 25px 0; border: 1px solid #E5E7EB;">
                                    <h3 style="margin-top: 0; color: #EF4444; font-size: 16px; border-bottom: 1px solid #E5E7EB; padding-bottom: 8px;">Details Submitted:</h3>
                                    <table style="width: 100%; border-collapse: collapse; font-size: 15px;">
                                        <tr>
                                            <td style="padding: 6px 0; font-weight: bold; width: 100px; vertical-align: top; color: #6B7280;">Name:</td>
                                            <td style="padding: 6px 0; color: #1F2937;">${name}</td>
                                        </tr>
                                        <tr>
                                            <td style="padding: 6px 0; font-weight: bold; vertical-align: top; color: #6B7280;">Phone:</td>
                                            <td style="padding: 6px 0; color: #1F2937;">${phone}</td>
                                        </tr>
                                        <tr>
                                            <td style="padding: 6px 0; font-weight: bold; vertical-align: top; color: #6B7280;">Subject:</td>
                                            <td style="padding: 6px 0; color: #1F2937;">${subject || 'N/A'}</td>
                                        </tr>
                                        <tr style="border-top: 1px dashed #E5E7EB;">
                                            <td style="padding: 10px 0 6px 0; font-weight: bold; vertical-align: top; color: #6B7280;">Message:</td>
                                            <td style="padding: 10px 0 6px 0; color: #1F2937; white-space: pre-line;">${message}</td>
                                        </tr>
                                    </table>
                                </div>
                                
                                <p style="font-size: 16px;">If you have any immediate questions, feel free to reply directly to this email or call us at <a href="tel:+919361571902" style="color: #EF4444; text-decoration: none; font-weight: bold;">+91-9361571902</a>.</p>
                                
                                <div style="text-align: center; margin: 35px 0 15px 0;">
                                    <a href="https://www.instagram.com/_ravana_holidays_official_?igsh=ZjU3Z3JuZjF6ZDJ3&utm_source=qr" style="background-color: #EF4444; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 15px; display: inline-block; box-shadow: 0 4px 6px rgba(239, 68, 68, 0.2); transition: background-color 0.2s;">Follow us on Instagram</a>
                                </div>
                                
                                <hr style="border: 0; border-top: 1px solid #E5E7EB; margin: 30px 0;" />
                                <p style="font-size: 14px; color: #9CA3AF; margin-bottom: 0;">Warm Regards,</p>
                                <p style="font-size: 15px; font-weight: bold; color: #EF4444; margin-top: 5px;">The Ravana Holidays Team</p>
                            </div>
                        </div>
                    `
                };

                let userInfo = await transporter.sendMail(userMailOptions);
                if (!process.env.EMAIL_PASS || process.env.EMAIL_PASS === 'the_16_letter_password_here') {
                    console.log("Customer Enquiry Email URL: %s", nodemailer.getTestMessageUrl(userInfo));
                }
            } catch (emailError) {
                console.error('Background Email Error (Enquiry):', emailError);
            }
        })();

    } catch (error) {
        console.error('Enquiry Error:', error);
        if (!res.headersSent) {
            res.status(400).json({ message: error.message || 'Failed to submit enquiry' });
        }
    }
};

// @desc    Get all enquiries
// @route   GET /api/enquiries
// @access  Private/Admin
const getEnquiries = async (req, res) => {
    try {
        const enquiries = await Enquiry.find({}).sort({ createdAt: -1 });
        res.json(enquiries);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { createEnquiry, getEnquiries };
