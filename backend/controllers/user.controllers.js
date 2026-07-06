import User from "../models/user.model.js";
import { uploadToCloudinary } from "../utils/uploadToCloudinary.js";

// get profile
export const getProfile = async (req, res) => {
    try {
       // Using Capitalized 'User' for the model to avoid naming collisions
       const userDoc = await User.findById(req.user._id).select("-password");
       if (!userDoc) {
         return res.status(404).json({ success: false, message: "User not found" });
       }
       const user = userDoc.toObject({ getters: true });
       user.profilePic = user.profilePic || user.ProfilePic || null;
       res.status(200).json({
        success: true,
        user,
       });
    }
    catch (err) {
        res.status(500).json({
            success: false,
            message: err.message 
        });
    }
}             

// to get public profile
export const getPublicProfile = async (req, res) => {
    try {
        const userDoc = await User.findById(req.params.id).select("name profilePic role createdAt");
        if (!userDoc) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }
        const user = userDoc.toObject({ getters: true });
        user.profilePic = user.profilePic || user.ProfilePic || null;
        res.status(200).json({
            success: true,
            user
        });
    } 
    catch (err) {
        res.status(500).json({
            success: false,
            message: err.message 
        });
    }
}

// update a profile
export const updateProfile = async (req, res) => {
    try {
        const { name, phone, address, removeProfilePic} = req.body;
        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        // image handling
        if (req.file) {
            const result = await uploadToCloudinary(req.file.buffer, "profiles");
            user.profilePic = result.secure_url;
        } else if (removeProfilePic === "true" || removeProfilePic === true) {
            // Added boolean check in case it's sent as raw JSON instead of FormData
            user.profilePic = null;
        }

        if(name !== undefined) user.name = name;
        if(phone !== undefined) user.phone = phone;
        if(address !== undefined) user.address = address;

        const updatedUser = await user.save();
        res.json({
            success: true,
            message: "Profile updated",
            user: {
                ...updatedUser.toObject({ getters: true }),
                profilePic: updatedUser.profilePic || updatedUser.ProfilePic || null,
            },
        });
    } 
    catch (err) {
        res.status(500).json({
            success: false,
            message: err.message 
        });
    }
}