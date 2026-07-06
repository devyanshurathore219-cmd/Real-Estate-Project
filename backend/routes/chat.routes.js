import express from 'express';
import {
  startConversation,
  getConversations,
  getConversation,
  sendMessage,
} from '../controllers/conversation.controller.js';
import { protect } from '../middlewares/auth.middleware.js';

const chatRouter = express.Router();

chatRouter.use(protect);

chatRouter.post('/start', startConversation);
chatRouter.post('/send', sendMessage);
chatRouter.get('/user', getConversations);
chatRouter.get('/:id', getConversation);

chatRouter.delete('/:chatId', async (req, res) => {
  res.status(405).json({
    message: 'Deletion of chats is disabled in the new conversation workflow.',
  });
});

chatRouter.delete('/:chatId/message/:message', async (req, res) => {
  res.status(405).json({
    message: 'Legacy message deletion is disabled in the new conversation workflow.',
  });
});

export default chatRouter;
