import express from 'express';
import dotenv from 'dotenv';
import { createApi } from './api.ts';
import { createAnalyzer } from './gemini.ts';

dotenv.config({ path: ['.env.local', '.env'] });
const app = createApi(createAnalyzer(process.env.GEMINI_API_KEY));
app.use(express.static('dist'));
const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`AI Replacement Index đang chạy trên cổng ${port}`));
