import express from 'express';

import dotenv from "dotenv";
import http from 'http';
import { Server } from 'socket.io';

import { connectDB } from './config/db.js';
import authRouter from './routes/auth.routes.js';
import userRouter from './routes/user.routes.js';
import propertyRouter from './routes/property.routes.js';
import inquiryRouter from './routes/inquiry.routes.js';
import wishlistRouter from './routes/wishlist.routes.js';
import contactRouter from './routes/contact.routes.js';
import adminRouter from './routes/admin.routes.js';
import chatRouter from './routes/chat.routes.js';
import conversationRouter from './routes/conversation.routes.js';
import { Socket } from 'dgram';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

import cors from 'cors';

const allowedOrigins = [
    'https://sameergurjar.in',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:3000',
    'http://127.0.0.1:3000'
];

const isDevelopment = process.env.NODE_ENV !== 'production';

app.use(cors({
    origin: function (origin, callback) {
        // Allow requests with no origin (like mobile apps, curl, or Postman)
        if (!origin) return callback(null, true);

        // Allow all local development origins in dev mode
        if (isDevelopment) return callback(null, true);

        // Allow file:// origins when loading the frontend locally from disk
        if (origin.startsWith('file://')) return callback(null, true);

        if (!allowedOrigins.includes(origin)) {
            const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
            return callback(new Error(msg), false);
        }
        return callback(null, true);
    },
    credentials: true
}));

app.use(express.json());

// Routes
app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);
app.use("/api/property", propertyRouter);
app.use("/api/inquiry", inquiryRouter);
app.use("/api/wishlist", wishlistRouter);
app.use("/api/contact", contactRouter);
app.use("/api/admin", adminRouter);
app.use("/api/chat", chatRouter);
app.use("/api/conversations", conversationRouter);

app.get('/', (req, res) => {
    res.send("API WORKING");
});

const server = http.createServer(app);
// socket.io setup

const io = new Server(server, {
    cors: {
        origin: allowedOrigins,
        methods: ["Get", "Post"],
    },
});

io.on("connection", (socket)=> {
    socket.on("joinChat", (chatId) => {
        socket.join(chatId);
    });

    socket.on("sendMessage", (data) => {
        socket.to(data.chatId).emit("receiveMessage", data);
    });

    socket.on("disconnect", () => {
        
    })
})

const startServer = async () => {
    await connectDB();
    server.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
};

startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
});