import User from "../models/user.model.js";
import property from "../models/property.models.js";
import Inquiry from "../models/inquiry.model.js";

// view all users
export const getAllUsers = async (req, res) => {
    try {
        const users = await User.find().select("-password");
        res.status(200).json({
            success: true,
            count: users.length,
            users
        });
    }
    
    catch (err) {
        res.status(500).json({
            success: false,
            message: err.message,
        });
    }
}

// block a property user
export const blockUser = async (req, res) => {
    try {
       const user = await User.findById(req.params.id);
       user.isBlocked = !user.isBlocked;
        await user.save();
        res.status(200).json({
            success: true,
            message:user.isBlocked ? "User blocked" : "User unblocked successfully" ,
            isBlocked: user.isBlocked
        });
    } 
    
    catch (err) {
        res.status(500).json({
            success: false,
            message: err.message,
        });
    }
}

// to delete a particular user
export const deleteUser = async (req, res) => {
    try {
       await User.findByIdAndDelete(req.params.id);
       res.json ({
        success: true,
        message: "User deleted successfully"
       }) 
    } 
    
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
}

// view all properties
export const getAllProperties = async (req, res) => {
    try {
        const properties = await property.find().populate("seller", "name email");
        res.json({
            success: true,
            count: properties.length,
            properties
        });
    } 
    
    catch (err) {
        res.status(500).json({
            success: false,
            message: err.message,
        });
    }
}

// to delete a particular property
export const deleteProperty = async (req, res) => {
    try {
        await property.findByIdAndDelete(req.params.id);
        res.json({
            success: true,
            message: "Property deleted successfully"
        });
    } 
    
    catch (err) {
        res.status(500).json({
            success: false,
            message: err.message,
        });
    }
}

// to view all inquiries
export const getAllInquiries = async (req, res) => {
    try {
    const inquiries = await Inquiry.find()
    .populate("buyer", "name email")
    .populate("seller", "name email")
    .populate("property", "title price")
    .sort({ createdAt: -1 });
    
    res.json({
        success: true,
        count: inquiries.length,
        inquiries
    });
    } 
    
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
}

// dashboard analytics
export const getDashboardStats = async (req, res) => {
    try {
       const totalUsers = await User.countDocuments();
       const totalProperties = await property.countDocuments();
       const activeListings = await property.countDocuments({
        status: "sale"
       });
       
       const soldProperties = await property.countDocuments({
        status: "sold"
       });

       res.json({
        success: true,
        stats: {
            totalUsers,
            totalProperties,
            activeListings,
            soldProperties
        }
       });
    } 
    
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
}

// to get panding seller account
export const getPendingSellers = async (req, res) => {
    try {
        const pendingSellers = await User.find({
            role: "seller",
            isApproved: false
        }).select("-password");
        // if you are a seller you will get approval from admin panel

        res.json({
            success: true,
            count: pendingSellers.length,
            pendingSellers
        });
    } 
    
    catch (err) {
        res.status(500).json({
            success: false,
            message: err.message,
        });
    }
}

// to approve a seller 
export const approveSeller = async (req, res) => {
    try {
           const seller = await User.findById(req.params.id);    
           if (!seller || seller.role !== "seller") {
            return res.status(404).json({
                success: false,
                message: "You are not a seller or seller not found"
           });
           }

            seller.isApproved = true;
            await seller.save();

            res.json({
                success: true,
                message: "Seller approved successfully",
                seller
            });
    }
    
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
}