import Inquiry from "../models/inquiry.model.js";
import Property from "../models/property.models.js";
import Conversation from "../models/conversation.model.js";
import Message from "../models/message.model.js";
import JoinRequest from "../models/joinRequest.model.js";

const findOrCreateConversationForInquiry = async (buyerId, property) => {
  const sellerId = property.seller?._id || property.seller;
  if (!sellerId) {
    throw new Error("Property seller is not assigned.");
  }

  let conversation = await Conversation.findOne({
    property: property._id,
    buyer: buyerId,
    seller: sellerId,
    conversationType: "property_mediated",
  });

  if (!conversation) {
    conversation = await Conversation.create({
      property: property._id,
      buyer: buyerId,
      seller: sellerId,
      createdBy: buyerId,
      conversationType: "property_mediated",
      participants: [
        {
          user: buyerId,
          role: "buyer",
          addedBy: buyerId,
          status: "active",
        },
        {
          role: "admin",
          status: "active",
        },
      ],
    });

    await Message.create({
      conversation: conversation._id,
      text: "Admin will assist you regarding this property.",
      messageType: "system",
    });
  }

  return conversation;
};

// buyer sends inquiry
export const sendInquiry = async (req, res) => {
    try {
        const { propertyId, message } = req.body;
        const property = await Property.findById(propertyId).populate("seller");

        if (!property) {
            return res.status(404).json({ 
                success: false,
                message: "Property not found" 
            });
        }

        const conversation = await findOrCreateConversationForInquiry(req.user._id, property);

        const inquiry = await Inquiry.create({
            property: property._id,
            buyer: req.user._id,
            seller: property.seller._id,
            conversation: conversation._id,
            message,
        });

        await Message.create({
          conversation: conversation._id,
          sender: req.user._id,
          text: message,
          messageType: "text",
        });

        res.status(201).json({ 
            success: true,
            message: "Inquiry sent successfully!",
            inquiry
        });
    } 
    
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

// buyer view inquiries
export const getBuyerInquiries = async (req, res) => {
  try {
    const inquiries = await Inquiry.find({ buyer: req.user._id })
      .populate("property", "title price image city seller")
      .populate("seller", "name email phone profilePic");

    res.json({ success: true, count: inquiries.length, inquiries });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// seller view inquiries
export const getSellerInquiries = async (req, res) => {
    try {
        const inquiries = await Inquiry.find({
            seller: req.user._id
        })
        .populate("buyer", "name email phone")
        .populate("property", "title price image city")
        .populate("conversation", "participants seller buyer")
        .sort({ createdAt: -1 });

        const conversationIds = inquiries
          .map((inq) => inq.conversation)
          .filter(Boolean)
          .map((conversation) => conversation._id || conversation);

        const joinRequests = await JoinRequest.find({
          seller: req.user._id,
          conversation: { $in: conversationIds },
        });

        const requestMap = joinRequests.reduce((acc, request) => {
          acc[request.conversation.toString()] = request;
          return acc;
        }, {});

        const enrichedInquiries = inquiries.map((inquiry) => {
          const conversationId = inquiry.conversation?._id?.toString() || inquiry.conversation?.toString();
          const joinRequest = requestMap[conversationId] || null;
          return {
            ...inquiry.toObject(),
            joinRequest: joinRequest
              ? {
                  _id: joinRequest._id,
                  status: joinRequest.status,
                }
              : null,
          };
        });

        res.json({
            success: true,
            count: enrichedInquiries.length,
            inquiries: enrichedInquiries,
        });
    } 
    
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
}

//mark inquiries read
export const markAsRead = async (req, res) => {
    try {
        const inquiry = await Inquiry.findById(req.params.id);
        if (!inquiry) {
            return res.status(404).json({
                success: false,
                message: "Inquiry not found"
            });
        }
        inquiry.isRead = true;
        await inquiry.save();

        res.json({
            success: true,
            message: "Inquiry marked as read"
        });
    } 
    
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
}