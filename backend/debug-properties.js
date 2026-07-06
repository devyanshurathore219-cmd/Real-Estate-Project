import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Property from './models/property.models.js';
import User from './models/user.model.js';

dotenv.config();

const checkDatabase = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        // Get all sellers
        const sellers = await User.find({ role: 'seller' });
        console.log('\n=== ALL SELLERS ===');
        sellers.forEach(seller => {
            console.log(`ID: ${seller._id}, Name: ${seller.name}, Email: ${seller.email}, Approved: ${seller.isApproved}, Verified: ${seller.isVerified}`);
        });

        // Get all properties
        const allProperties = await Property.find().populate('seller', 'name email role isApproved');
        console.log('\n=== ALL PROPERTIES ===');
        allProperties.forEach(prop => {
            console.log(`ID: ${prop._id}, Title: ${prop.title}, Seller: ${prop.seller?.name} (${prop.seller?.isApproved ? 'Approved' : 'NOT APPROVED'})`);
        });

        // Check properties for each seller
        console.log('\n=== PROPERTIES PER SELLER ===');
        for (const seller of sellers) {
            const props = await Property.find({ seller: seller._id });
            console.log(`${seller.name} (${seller._id}): ${props.length} properties`);
            props.forEach(p => console.log(`  - ${p.title}`));
        }

        await mongoose.connection.close();
        console.log('\nDatabase check complete!');
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

checkDatabase();
