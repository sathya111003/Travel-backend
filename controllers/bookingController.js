const Booking = require('../models/Booking');
const nodemailer = require('nodemailer');

// @desc    Create new booking
// @route   POST /api/bookings
// @access  Private
const addBookingItems = async (req, res) => {
    try {
        const { packageId, travelDate, persons, totalPrice } = req.body;

        if (!packageId || !travelDate || !totalPrice) {
            res.status(400).json({ message: 'Missing booking details' });
            return;
        }

        const booking = new Booking({
            user: req.user._id,
            package: packageId,
            travelDate,
            persons,
            totalPrice,
            bookingDate: new Date()
        });

        const createdBooking = await booking.save();
        res.status(201).json(createdBooking);

        // Handle Booking Email Notifications in Background (non-blocking)
        (async () => {
            try {
                // Populate package details
                const populatedBooking = await Booking.findById(createdBooking._id).populate('package');
                if (!populatedBooking) return;

                const pkgTitle = populatedBooking.package ? populatedBooking.package.title : 'Selected Tour Package';
                const pkgDuration = populatedBooking.package ? populatedBooking.package.duration : 'N/A';

                let transporter;
                if (process.env.EMAIL_USER && process.env.EMAIL_PASS && process.env.EMAIL_PASS !== 'the_16_letter_password_here') {
                    transporter = nodemailer.createTransport({
                        service: 'gmail',
                        auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
                    });
                } else {
                    console.log('No valid EMAIL_PASS found. Using Ethereal test account for Booking...');
                    let testAccount = await nodemailer.createTestAccount();
                    transporter = nodemailer.createTransport({
                        host: "smtp.ethereal.email",
                        port: 587,
                        secure: false,
                        auth: { user: testAccount.user, pass: testAccount.pass },
                    });
                }

                // 1. Send confirmation email to the Customer
                const userMailOptions = {
                    from: `"Ravana Holidays" <${process.env.EMAIL_USER || 'no-reply@ravanaholidays.com'}>`,
                    to: req.user.email,
                    subject: `Trip Confirmed: ${pkgTitle}! ✈️🌍`,
                    html: `
                        <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333; line-height: 1.6; border: 1px solid #eee; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
                            <div style="background: linear-gradient(135deg, #10B981, #34D399); color: white; padding: 30px 20px; text-align: center;">
                                <div style="font-size: 40px; margin-bottom: 10px;">🎉</div>
                                <h1 style="margin: 0; font-size: 26px; font-weight: bold; letter-spacing: 0.5px;">Your Booking is Confirmed!</h1>
                                <p style="margin: 5px 0 0 0; opacity: 0.9; font-size: 16px;">Thank you for booking with Ravana Holidays</p>
                            </div>
                            <div style="padding: 30px 25px; background-color: #ffffff;">
                                <p style="font-size: 16px; margin-top: 0;">Hello <strong>${req.user.name}</strong>,</p>
                                <p style="font-size: 16px;">We are excited to confirm your upcoming journey to <strong>${pkgTitle}</strong>! We are currently making all the necessary arrangements to ensure you have a wonderful and memorable experience.</p>
                                
                                <div style="background-color: #F9FAFB; padding: 20px; border-radius: 8px; margin: 25px 0; border: 1px solid #E5E7EB;">
                                    <h3 style="margin-top: 0; color: #10B981; font-size: 16px; border-bottom: 1px solid #E5E7EB; padding-bottom: 8px;">Booking Summary:</h3>
                                    <table style="width: 100%; border-collapse: collapse; font-size: 15px;">
                                        <tr>
                                            <td style="padding: 6px 0; font-weight: bold; width: 150px; vertical-align: top; color: #6B7280;">Booking ID:</td>
                                            <td style="padding: 6px 0; color: #1F2937; font-family: monospace;">#${createdBooking._id}</td>
                                        </tr>
                                        <tr>
                                            <td style="padding: 6px 0; font-weight: bold; vertical-align: top; color: #6B7280;">Tour Package:</td>
                                            <td style="padding: 6px 0; color: #1F2937; font-weight: 500;">${pkgTitle}</td>
                                        </tr>
                                        <tr>
                                            <td style="padding: 6px 0; font-weight: bold; vertical-align: top; color: #6B7280;">Duration:</td>
                                            <td style="padding: 6px 0; color: #1F2937;">${pkgDuration}</td>
                                        </tr>
                                        <tr>
                                            <td style="padding: 6px 0; font-weight: bold; vertical-align: top; color: #6B7280;">Travel Date:</td>
                                            <td style="padding: 6px 0; color: #1F2937;">${new Date(travelDate).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</td>
                                        </tr>
                                        <tr>
                                            <td style="padding: 6px 0; font-weight: bold; vertical-align: top; color: #6B7280;">Persons:</td>
                                            <td style="padding: 6px 0; color: #1F2937;">${persons} ${persons > 1 ? 'Travelers' : 'Traveler'}</td>
                                        </tr>
                                        <tr style="border-top: 1px dashed #E5E7EB;">
                                            <td style="padding: 10px 0 6px 0; font-weight: bold; vertical-align: top; color: #10B981; font-size: 16px;">Total Paid:</td>
                                            <td style="padding: 10px 0 6px 0; color: #10B981; font-weight: bold; font-size: 16px;">₹${totalPrice.toLocaleString()}</td>
                                        </tr>
                                    </table>
                                </div>
                                
                                <p style="font-size: 16px;">A dedicated travel coordinator will contact you shortly via email/phone (<span style="color: #4B5563;">${req.user.phone || 'N/A'}</span>) to finalize the itinerary details, hotel check-ins, and transport pickups.</p>
                                
                                <p style="font-size: 16px;">If you have any questions or would like to make modifications, feel free to reply directly to this email or call us at <a href="tel:+919361571902" style="color: #10B981; text-decoration: none; font-weight: bold;">+91-9361571902</a>.</p>
                                
                                <div style="text-align: center; margin: 35px 0 15px 0;">
                                    <a href="https://www.instagram.com/_ravana_holidays_official_?igsh=ZjU3Z3JuZjF6ZDJ3&utm_source=qr" style="background-color: #10B981; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 15px; display: inline-block; box-shadow: 0 4px 6px rgba(16, 185, 129, 0.2);">View Instagram Inspiration</a>
                                </div>
                                
                                <hr style="border: 0; border-top: 1px solid #E5E7EB; margin: 30px 0;" />
                                <p style="font-size: 14px; color: #9CA3AF; margin-bottom: 0;">Warm Regards,</p>
                                <p style="font-size: 15px; font-weight: bold; color: #10B981; margin-top: 5px;">The Ravana Holidays Team</p>
                            </div>
                        </div>
                    `
                };

                let userInfo = await transporter.sendMail(userMailOptions);
                if (!process.env.EMAIL_PASS || process.env.EMAIL_PASS === 'the_16_letter_password_here') {
                    console.log("Customer Booking Email URL: %s", nodemailer.getTestMessageUrl(userInfo));
                }

                // 2. Send booking alert to the Admin
                const adminMailOptions = {
                    from: `"Ravana Holidays System" <${process.env.EMAIL_USER || 'system@ravanaholidays.com'}>`,
                    to: process.env.EMAIL_USER || 'ravanaholidaysofficial@gmail.com',
                    subject: `🚨 Alert: New Booking from ${req.user.name} - ${pkgTitle}`,
                    html: `
                        <div style="font-family: Arial, sans-serif; padding: 20px;">
                            <h2 style="color: #EF4444;">New Tour Booking Received!</h2>
                            <p>An order has been placed on the website. Here are the details:</p>
                            
                            <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
                                <tr>
                                    <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold; width: 180px;">Booking ID:</td>
                                    <td style="padding: 8px; border: 1px solid #ddd;">${createdBooking._id}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Customer Name:</td>
                                    <td style="padding: 8px; border: 1px solid #ddd;">${req.user.name}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Customer Email:</td>
                                    <td style="padding: 8px; border: 1px solid #ddd;"><a href="mailto:${req.user.email}">${req.user.email}</a></td>
                                </tr>
                                <tr>
                                    <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Customer Phone:</td>
                                    <td style="padding: 8px; border: 1px solid #ddd;">${req.user.phone || 'N/A'}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Package Booked:</td>
                                    <td style="padding: 8px; border: 1px solid #ddd;">${pkgTitle}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Travel Date:</td>
                                    <td style="padding: 8px; border: 1px solid #ddd;">${new Date(travelDate).toLocaleDateString()}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Persons:</td>
                                    <td style="padding: 8px; border: 1px solid #ddd;">${persons}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">Total Price:</td>
                                    <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold; color: #EF4444;">₹${totalPrice.toLocaleString()}</td>
                                </tr>
                            </table>
                            <p style="margin-top: 20px;">Please log into your Admin Panel to view and process this booking.</p>
                        </div>
                    `
                };

                let adminInfo = await transporter.sendMail(adminMailOptions);
                if (!process.env.EMAIL_PASS || process.env.EMAIL_PASS === 'the_16_letter_password_here') {
                    console.log("Admin Booking Alert Email URL: %s", nodemailer.getTestMessageUrl(adminInfo));
                }
            } catch (emailError) {
                console.error('Background Email Error (Booking):', emailError);
            }
        })();
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get logged in user bookings
// @route   GET /api/bookings/mybookings
// @access  Private
const getMyBookings = async (req, res) => {
    try {
        const bookings = await Booking.find({ user: req.user._id }).populate('package');
        res.json(bookings);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all bookings
// @route   GET /api/bookings
// @access  Private/Admin
const getBookings = async (req, res) => {
    try {
        const bookings = await Booking.find({}).populate('user', 'id name').populate('package', 'id title');
        res.json(bookings);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { addBookingItems, getMyBookings, getBookings };
