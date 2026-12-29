require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { GoogleGenAI } = require('@google/genai');
const Expense = require('./models/Expense');

const app = express();
app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB Connected Successfully!'))
  .catch((err) => console.error('MongoDB Connection Error:', err));

// Gemini AI Setup
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Test Route
app.get('/', (req, res) => {
  res.send('AI Expense Tracker Server + DB is Running!');
});

// 1. AI Parse & Save to Database Route
app.post('/api/parse-expense', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'Please provide expense text' });
    }

    const prompt = `
      Extract all expenses from this text: "${text}".
      Return ONLY a JSON array of objects. Each object must have:
      - "title": short description (string)
      - "amount": numeric value (number)
      - "category": one of ["Food", "Transport", "Shopping", "Bills", "Entertainment", "Other"]
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsedData = JSON.parse(response.text);

    // Database ma save karva mate
    const savedExpenses = await Expense.insertMany(parsedData);

    res.json({ success: true, data: savedExpenses });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ success: false, error: 'Failed to parse and save expense' });
  }
});

// 2. Get All Saved Expenses Route
app.get('/api/expenses', async (req, res) => {
  try {
    const expenses = await Expense.find().sort({ date: -1 });
    res.json({ success: true, data: expenses });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch expenses' });
  }
});

// 3. Delete Expense Route
app.delete('/api/expenses/:id', async (req, res) => {
  try {
    await Expense.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Expense deleted' });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to delete expense' });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
// 4. AI Smart Financial Advisor Route
app.post('/api/ai-advice', async (req, res) => {
  try {
    const { budget } = req.body;
    const expenses = await Expense.find();

    if (expenses.length === 0) {
      return res.json({
        success: true,
        advice: ['First, incur some expenses, and then Ai will provide you with budget tips!'],
      });
    }

    const totalSpent = expenses.reduce((sum, item) => sum + item.amount, 0);
    const summary = expenses
      .map((e) => `${e.title} (${e.category}): ₹${e.amount}`)
      .join(', ');

    const prompt = `
      You are a smart personal finance advisor for a young professional in India.
      Monthly Budget: ₹${budget}
      Total Spent so far: ₹${totalSpent}
      Remaining Budget: ₹${budget - totalSpent}
      Expenses list: ${summary}

      Analyze these exact expenses and give 3 short, practical, actionable money-saving tips.
      Return ONLY a JSON array of 3 strings (e.g., ["Tip 1...", "Tip 2...", "Tip 3..."]).
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const tips = JSON.parse(response.text);
    res.json({ success: true, advice: tips });
  } catch (error) {
    console.error('AI Advice Error:', error);
    res.status(500).json({ success: false, error: 'Failed to generate advice' });
  }
});