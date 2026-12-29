import { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Wallet,
  Sparkles,
  Trash2,
  IndianRupee,
  PieChart,
  AlertCircle,
  Edit3,
  Check,
  Lightbulb,
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function App() {
  const [expenses, setExpenses] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // AI Financial Advisor states
  const [advice, setAdvice] = useState([]);
  const [adviceLoading, setAdviceLoading] = useState(false);

  // Monthly Budget
  const [budget, setBudget] = useState(() => {
    const saved = localStorage.getItem('monthly_budget');
    return saved ? Number(saved) : 15000;
  });
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [tempBudget, setTempBudget] = useState(budget);

  useEffect(() => {
    fetchExpenses();
  }, []);

  const fetchExpenses = async () => {
    try {
      const res = await axios.get(`${API_URL}/expenses`);
      if (res.data.success) {
        setExpenses(res.data.data);
      }
    } catch {
      setError('Could not connect to the server. Check whether the backend is running.');
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    setLoading(true);
    setError('');

    try {
      const res = await axios.post(`${API_URL}/parse-expense`, {
        text: inputText,
      });

      if (res.data.success) {
        setExpenses((prev) => [...res.data.data, ...prev]);
        setInputText('');
      }
    } catch {
      setError('An error occurred while processing the expense. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await axios.delete(`${API_URL}/expenses/${id}`);
      if (res.data.success) {
        setExpenses((prev) => prev.filter((item) => item._id !== id));
      }
    } catch {
      setError('The expense has not been deleted..');
    }
  };

  // AI Budget Advice lavva mate
  const handleGetAdvice = async () => {
    setAdviceLoading(true);
    setError('');
    try {
      const res = await axios.post(`${API_URL}/ai-advice`, { budget });
      if (res.data.success) {
        setAdvice(res.data.advice);
      }
    } catch {
      setError('An error occurred while generating the AI advice.');
    } finally {
      setAdviceLoading(false);
    }
  };

  const saveBudget = () => {
    if (tempBudget > 0) {
      setBudget(Number(tempBudget));
      localStorage.setItem('monthly_budget', Number(tempBudget));
    }
    setIsEditingBudget(false);
  };

  const totalSpent = expenses.reduce((sum, item) => sum + item.amount, 0);
  const remaining = budget - totalSpent;
  const spentPercent = Math.min((totalSpent / budget) * 100, 100);

  const categoryTotals = expenses.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + item.amount;
    return acc;
  }, {});

  return (
    <div className="container">
      {/* Header */}
      <header className="header">
        <div className="logo">
          <Wallet size={32} color="#38bdf8" />
          <h1>AI Expense & Budget Tracker</h1>
        </div>
        <span className="badge">Powered by Gemini AI + MERN</span>
      </header>

      {/* AI Input Box */}
      <div className="ai-card">
        <form onSubmit={handleAddExpense}>
          <label>
            <Sparkles size={18} color="#818cf8" />
            
Enter your expense in plain language (the system will automatically separate the category and the amount).
          </label>
          <div className="input-group">
            <input
              type="text"
              placeholder="Ex: Zomato 320 pizza and 150 auto rent..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={loading}
            />
            <button type="submit" className="ai-btn" disabled={loading}>
              <Sparkles size={18} />
              {loading ? 'AI Analyzing...' : 'Add with AI'}
            </button>
          </div>
          <p className="hint">
            Tip: You can also write multiple expenses at once (such as: "500 petrol, 1200 shoes and 90 chai snacks").").
          </p>
        </form>

        {error && (
          <div className="error-msg">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Budget & Summary Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-top">
            <span>Monthly Budget</span>
            {!isEditingBudget ? (
              <button
                className="icon-btn"
                onClick={() => {
                  setTempBudget(budget);
                  setIsEditingBudget(true);
                }}
                title="Edit Budget"
              >
                <Edit3 size={16} />
              </button>
            ) : (
              <button className="icon-btn" onClick={saveBudget} title="Save Budget">
                <Check size={18} color="#10b981" />
              </button>
            )}
          </div>
          {!isEditingBudget ? (
            <div className="stat-value">₹{budget.toLocaleString('en-IN')}</div>
          ) : (
            <div className="budget-edit">
              <input
                type="number"
                value={tempBudget}
                onChange={(e) => setTempBudget(e.target.value)}
              />
            </div>
          )}
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span>Total Kharcho (Spent)</span>
            <IndianRupee size={16} color="#f87171" />
          </div>
          <div className="stat-value" style={{ color: '#f87171' }}>
            ₹{totalSpent.toLocaleString('en-IN')}
          </div>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{
                width: `${spentPercent}%`,
                backgroundColor: spentPercent > 85 ? '#ef4444' : '#38bdf8',
              }}
            />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span>Baki Budget (Remaining)</span>
            <Wallet size={16} color="#10b981" />
          </div>
          <div
            className="stat-value"
            style={{ color: remaining >= 0 ? '#10b981' : '#ef4444' }}
          >
            ₹{remaining.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* AI Smart Financial Advisor */}
      <div className="advisor-card">
        <div className="advisor-header">
          <div className="advisor-title">
            <Lightbulb size={22} color="#facc15" />
            <span>AI Smart Budget Advisor</span>
          </div>
          <button
            className="advice-btn"
            onClick={handleGetAdvice}
            disabled={adviceLoading}
          >
            <Sparkles size={16} />
            {adviceLoading ? 'Analyzing Habits...' : 'Get AI Saving Tips'}
          </button>
        </div>

        {advice.length > 0 && (
          <div className="advice-list">
            {advice.map((tip, index) => (
              <div key={index} className="advice-item">
                {tip}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Grid: Expense List & Category Summary */}
      <div className="main-grid">
        <div className="section-card">
          <h3 className="section-title">Recent Expenses ({expenses.length})</h3>
          {expenses.length === 0 ? (
            <p style={{ color: '#94a3b8', fontSize: '0.95rem' }}>
              No expense has been entered yet. Please enter it in the box above!
            </p>
          ) : (
            <div className="expense-list">
              {expenses.map((item) => (
                <div key={item._id} className="expense-item">
                  <div className="expense-info">
                    <h4>{item.title}</h4>
                    <div className="expense-meta">
                      <span className="cat-tag">{item.category}</span>
                      <span>
                        {new Date(item.date).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                  </div>
                  <div className="expense-right">
                    <span className="expense-amount">-₹{item.amount}</span>
                    <button
                      className="delete-btn"
                      onClick={() => handleDelete(item._id)}
                      title="Delete"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="section-card">
          <h3 className="section-title">
            <PieChart size={18} color="#38bdf8" />
            Category-wise Kharcho
          </h3>
          {Object.keys(categoryTotals).length === 0 ? (
            <p style={{ color: '#94a3b8', fontSize: '0.95rem' }}>No data available</p>
          ) : (
            <div>
              {Object.entries(categoryTotals).map(([cat, amt]) => (
                <div key={cat} className="cat-row">
                  <span>{cat}</span>
                  <strong>₹{amt.toLocaleString('en-IN')}</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;