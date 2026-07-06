import mongoose from "mongoose";

export const connectDB = async () => {
    try {
        console.log("MONGO_URI:", process.env.MONGO_URI);

        await mongoose.connect(process.env.MONGO_URI);

        console.log("DB CONNECTED");
    } catch (error) {
        console.log("DB ERROR:", error.message);
        process.exit(1);
    }
};