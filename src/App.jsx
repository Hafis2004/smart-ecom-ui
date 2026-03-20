import { useState, useEffect, useCallback } from "react";
import "./App.css";

// ─── Mock API layer (replace fetch() URLs once Docker is running) ───────────
const API = {
  cart:     "http://localhost:3001",
  payment:  "http://localhost:3002",
  inventory:"http://localhost:3003",
  discount: "http://localhost:3000",
};

const PRODUCTS = [
  { id: 1, name: "Wireless Headphones", price: 2499, img: "🎧", category: "Electronics" },
  { id: 2, name: "Mechanical Keyboard", price: 3999, img: "⌨️", category: "Electronics" },
  { id: 3, name: "Running Shoes",        price: 1899, img: "👟", category: "Fashion"     },
  { id: 4, name: "Coffee Maker",         price: 4299, img: "☕", category: "Appliances"  },
  { id: 5, name: "Yoga Mat",             price: 899,  img: "🧘", category: "Sports"      },
  { id: 6, name: "Smartwatch",           price: 6999, img: "⌚", category: "Electronics" },
];

async function apiGetInventory() {
  // Real: const r = await fetch(`${API.inventory}/products`); return r.json();
  return new Promise(res => setTimeout(() => res(PRODUCTS), 400));
}

async function apiAddToCart(item) {
  // Real: const r = await fetch(`${API.cart}/add`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({item}) }); return r.json();
  return new Promise(res => setTimeout(() => res({ cart: [item] }), 300));
}

async function apiApplyDiscount(code, total) {
  // Real: const r = await fetch(`${API.discount}/apply`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({code}) }); return r.json();
  const codes = { NEWYEAR: 0.20, SAVE10: 0.10, FLASH15: 0.15 };
  const discount = codes[code.toUpperCase()] ?? null;
  return new Promise((res, rej) =>
    setTimeout(() => discount !== null ? res({ discount }) : rej(new Error("Invalid code")), 500)
  );
}

async function apiProcessPayment(payload) {
  // Real: const r = await fetch(`${API.payment}/process`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload) }); return r.json();
  return new Promise(res =>
    setTimeout(() => res({ success: true, orderId: "ORD-" + Math.random().toString(36).slice(2,8).toUpperCase(), pipeline: [
      { step: "UI",               status: "✅", note: "Order submitted" },
      { step: "Cart Service",     status: "✅", note: "Cart validated (port 3001)" },
      { step: "Discount Fn",      status: "✅", note: "Promo code applied (port 3000)" },
      { step: "Payment Service",  status: "✅", note: "Payment processed (port 3002)" },
      { step: "RabbitMQ",         status: "✅", note: "Event published to queue" },
      { step: "Inventory Service",status: "✅", note: "Stock decremented (port 3003)" },
    ]}), 1200)
  );
}

// ─── Toast ───────────────────────────────────────────────────────────────────
function Toast({ toasts }) {
  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`toast toast--${t.type}`}>{t.msg}</div>
      ))}
    </div>
  );
}

// ─── Steps ────────────────────────────────────────────────────────────────────
const STEPS = ["Shop", "Cart", "Discount", "Payment", "Confirm"];

function StepBar({ current }) {
  return (
    <div className="stepbar">
      {STEPS.map((s, i) => (
        <div key={s} className={`stepbar__item ${i === current ? "active" : i < current ? "done" : ""}`}>
          <div className="stepbar__dot">{i < current ? "✓" : i + 1}</div>
          <span className="stepbar__label">{s}</span>
          {i < STEPS.length - 1 && <div className="stepbar__line" />}
        </div>
      ))}
    </div>
  );
}

// ─── Step 0: Shop ─────────────────────────────────────────────────────────────
function ShopStep({ cart, onAdd, addToast }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGetInventory().then(p => { setProducts(p); setLoading(false); });
  }, []);

  const handleAdd = async (p) => {
    await apiAddToCart(p);
    onAdd(p);
    addToast(`${p.name} added to cart`, "success");
  };

  const inCart = id => cart.some(c => c.id === id);

  return (
    <div className="step-content">
      <h2 className="step-heading">Browse Products</h2>
      <p className="step-sub">Select items to add to your cart</p>
      {loading ? (
        <div className="loader-wrap"><div className="loader" /></div>
      ) : (
        <div className="product-grid">
          {products.map(p => (
            <div key={p.id} className={`product-card ${inCart(p.id) ? "product-card--added" : ""}`}>
              <div className="product-card__emoji">{p.img}</div>
              <div className="product-card__category">{p.category}</div>
              <h3 className="product-card__name">{p.name}</h3>
              <div className="product-card__price">₹{p.price.toLocaleString()}</div>
              <button
                className={`btn ${inCart(p.id) ? "btn--ghost" : "btn--primary"}`}
                onClick={() => !inCart(p.id) && handleAdd(p)}
              >
                {inCart(p.id) ? "✓ Added" : "Add to Cart"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Step 1: Cart ─────────────────────────────────────────────────────────────
function CartStep({ cart, onRemove }) {
  const total = cart.reduce((s, i) => s + i.price, 0);
  return (
    <div className="step-content">
      <h2 className="step-heading">Your Cart</h2>
      {cart.length === 0 ? (
        <div className="empty-state">🛒<br/>Your cart is empty.<br/>Go back and add some products!</div>
      ) : (
        <>
          <div className="cart-list">
            {cart.map((item, idx) => (
              <div key={idx} className="cart-row">
                <span className="cart-row__emoji">{item.img}</span>
                <div className="cart-row__info">
                  <span className="cart-row__name">{item.name}</span>
                  <span className="cart-row__cat">{item.category}</span>
                </div>
                <span className="cart-row__price">₹{item.price.toLocaleString()}</span>
                <button className="btn-icon" onClick={() => onRemove(idx)}>✕</button>
              </div>
            ))}
          </div>
          <div className="cart-total">
            <span>Subtotal</span>
            <strong>₹{total.toLocaleString()}</strong>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Step 2: Discount ─────────────────────────────────────────────────────────
function DiscountStep({ cart, discount, onApply }) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const subtotal = cart.reduce((s, i) => s + i.price, 0);
  const saving = Math.round(subtotal * (discount || 0));
  const total = subtotal - saving;

  const handleApply = async () => {
    if (!code.trim()) return;
    setLoading(true); setError("");
    try {
      const res = await apiApplyDiscount(code.trim(), subtotal);
      onApply(res.discount, code.trim());
    } catch {
      setError("Invalid promo code. Try NEWYEAR, SAVE10, or FLASH15");
      onApply(0, "");
    } finally { setLoading(false); }
  };

  return (
    <div className="step-content">
      <h2 className="step-heading">Apply Discount</h2>
      <div className="promo-codes-hint">
        Available codes: <code>NEWYEAR</code> 20% · <code>SAVE10</code> 10% · <code>FLASH15</code> 15%
      </div>
      <div className="discount-row">
        <input
          className="input"
          placeholder="Enter promo code"
          value={code}
          onChange={e => setCode(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleApply()}
        />
        <button className="btn btn--primary" onClick={handleApply} disabled={loading}>
          {loading ? <span className="loader-sm" /> : "Apply"}
        </button>
      </div>
      {error && <div className="error-msg">{error}</div>}
      {discount > 0 && (
        <div className="discount-badge">🎉 {(discount * 100).toFixed(0)}% off applied!</div>
      )}
      <div className="order-summary">
        <div className="summary-row"><span>Subtotal</span><span>₹{subtotal.toLocaleString()}</span></div>
        {discount > 0 && <div className="summary-row summary-row--green"><span>Discount</span><span>−₹{saving.toLocaleString()}</span></div>}
        <div className="summary-row summary-row--total"><span>Total</span><strong>₹{total.toLocaleString()}</strong></div>
      </div>
    </div>
  );
}

// ─── Step 3: Payment ──────────────────────────────────────────────────────────
function PaymentStep({ cart, discount, onPay, addToast }) {
  const [method, setMethod] = useState("card");
  const [cardNum, setCardNum] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [upi, setUpi] = useState("");
  const [loading, setLoading] = useState(false);

  const subtotal = cart.reduce((s, i) => s + i.price, 0);
  const total = Math.round(subtotal * (1 - (discount || 0)));

  const handlePay = async () => {
    setLoading(true);
    try {
      const result = await apiProcessPayment({ method, total, cart });
      onPay(result);
    } catch {
      addToast("Payment failed. Try again.", "error");
    } finally { setLoading(false); }
  };

  return (
    <div className="step-content">
      <h2 className="step-heading">Payment</h2>
      <div className="method-tabs">
        {["card","upi","netbanking"].map(m => (
          <button key={m} className={`method-tab ${method===m?"active":""}`} onClick={() => setMethod(m)}>
            {m === "card" ? "💳 Card" : m === "upi" ? "📱 UPI" : "🏦 Net Banking"}
          </button>
        ))}
      </div>

      {method === "card" && (
        <div className="payment-form">
          <label>Card Number</label>
          <input className="input" placeholder="1234 5678 9012 3456" maxLength={19}
            value={cardNum} onChange={e => setCardNum(e.target.value.replace(/\D/g,"").replace(/(.{4})/g,"$1 ").trim())} />
          <div className="payment-row">
            <div>
              <label>Expiry</label>
              <input className="input" placeholder="MM/YY" maxLength={5} value={expiry}
                onChange={e => setExpiry(e.target.value)} />
            </div>
            <div>
              <label>CVV</label>
              <input className="input" placeholder="•••" maxLength={3} type="password" value={cvv}
                onChange={e => setCvv(e.target.value)} />
            </div>
          </div>
        </div>
      )}
      {method === "upi" && (
        <div className="payment-form">
          <label>UPI ID</label>
          <input className="input" placeholder="yourname@upi" value={upi}
            onChange={e => setUpi(e.target.value)} />
        </div>
      )}
      {method === "netbanking" && (
        <div className="payment-form">
          <label>Select Bank</label>
          <select className="input">
            {["SBI","HDFC","ICICI","Axis","Kotak"].map(b => <option key={b}>{b} Bank</option>)}
          </select>
        </div>
      )}

      <div className="pay-total">Amount to Pay: <strong>₹{total.toLocaleString()}</strong></div>
      <button className="btn btn--pay" onClick={handlePay} disabled={loading}>
        {loading ? <><span className="loader-sm" /> Processing…</> : `Pay ₹${total.toLocaleString()}`}
      </button>
    </div>
  );
}

// ─── Step 4: Confirm ──────────────────────────────────────────────────────────
function ConfirmStep({ result, cart, discount }) {
  const subtotal = cart.reduce((s, i) => s + i.price, 0);
  const total = Math.round(subtotal * (1 - (discount || 0)));
  return (
    <div className="step-content confirm-step">
      <div className="confirm-icon">🎉</div>
      <h2 className="step-heading">Order Confirmed!</h2>
      <p className="step-sub">Order ID: <strong>{result?.orderId}</strong></p>

      <div className="pipeline-box">
        <h3 className="pipeline-title">Microservice Pipeline Trace</h3>
        {result?.pipeline?.map((p, i) => (
          <div key={i} className="pipeline-row">
            <span className="pipeline-status">{p.status}</span>
            <span className="pipeline-step">{p.step}</span>
            <span className="pipeline-note">{p.note}</span>
          </div>
        ))}
      </div>

      <div className="order-summary" style={{marginTop:"1.5rem"}}>
        <div className="summary-row"><span>Items</span><span>{cart.length}</span></div>
        <div className="summary-row"><span>Subtotal</span><span>₹{subtotal.toLocaleString()}</span></div>
        {discount > 0 && <div className="summary-row summary-row--green"><span>Discount</span><span>−₹{Math.round(subtotal*discount).toLocaleString()}</span></div>}
        <div className="summary-row summary-row--total"><span>Total Paid</span><strong>₹{total.toLocaleString()}</strong></div>
      </div>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [step, setStep] = useState(0);
  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState(0);
  const [promoCode, setPromoCode] = useState("");
  const [payResult, setPayResult] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);

  const addToast = useCallback((msg, type = "info") => {
    const id = Date.now();
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3000);
  }, []);

  const addToCart = item => setCart(c => [...c, item]);
  const removeFromCart = idx => setCart(c => c.filter((_, i) => i !== idx));
  const applyDiscount = (d, code) => { setDiscount(d); setPromoCode(code); if (d > 0) addToast(`Code applied: ${(d*100).toFixed(0)}% off!`, "success"); };

  const canNext = () => {
    if (step === 0) return cart.length > 0;
    if (step === 3) return false;
    return true;
  };

  const handleNext = () => {
    if (step === 0 && cart.length === 0) { addToast("Add at least one product", "error"); return; }
    setStep(s => s + 1);
  };

  const handlePay = (result) => { setPayResult(result); setStep(4); };

  return (
    <div className="app">
      <header className="header">
        <div className="header__brand">
          <span className="header__logo">⚡</span>
          <span className="header__title">SmartEcom</span>
        </div>
        <button className="cart-btn" onClick={() => setCartOpen(o => !o)}>
          🛒 {cart.length > 0 && <span className="cart-badge">{cart.length}</span>}
        </button>
      </header>

      {/* Cart Sidebar */}
      {cartOpen && (
        <div className="sidebar-overlay" onClick={() => setCartOpen(false)}>
          <div className="sidebar" onClick={e => e.stopPropagation()}>
            <div className="sidebar__head">
              <h3>Cart ({cart.length})</h3>
              <button className="btn-icon" onClick={() => setCartOpen(false)}>✕</button>
            </div>
            {cart.length === 0 ? <p className="sidebar__empty">No items yet</p> : (
              cart.map((item, i) => (
                <div key={i} className="cart-row">
                  <span>{item.img}</span>
                  <span className="cart-row__name">{item.name}</span>
                  <span className="cart-row__price">₹{item.price.toLocaleString()}</span>
                  <button className="btn-icon" onClick={() => removeFromCart(i)}>✕</button>
                </div>
              ))
            )}
            {cart.length > 0 && (
              <div className="cart-total">
                <span>Total</span>
                <strong>₹{cart.reduce((s,i)=>s+i.price,0).toLocaleString()}</strong>
              </div>
            )}
          </div>
        </div>
      )}

      <main className="main">
        <StepBar current={step} />

        <div className="card">
          {step === 0 && <ShopStep cart={cart} onAdd={addToCart} addToast={addToast} />}
          {step === 1 && <CartStep cart={cart} onRemove={removeFromCart} />}
          {step === 2 && <DiscountStep cart={cart} discount={discount} onApply={applyDiscount} />}
          {step === 3 && <PaymentStep cart={cart} discount={discount} onPay={handlePay} addToast={addToast} />}
          {step === 4 && <ConfirmStep result={payResult} cart={cart} discount={discount} />}

          <div className="nav-row">
            {step > 0 && step < 4 && (
              <button className="btn btn--ghost" onClick={() => setStep(s => s - 1)}>← Back</button>
            )}
            {step < 3 && (
              <button className="btn btn--primary" onClick={handleNext} disabled={!canNext()}>
                {step === 2 ? "Continue to Payment" : "Next →"}
              </button>
            )}
            {step === 4 && (
              <button className="btn btn--primary" onClick={() => { setStep(0); setCart([]); setDiscount(0); setPromoCode(""); setPayResult(null); }}>
                Shop Again
              </button>
            )}
          </div>
        </div>
      </main>

      <Toast toasts={toasts} />
    </div>
  );
}
