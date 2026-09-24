/**
 * ============================================================
 * FILE: server/routes/smsTestRoutes.js
 * ============================================================
 *
 * WHAT IS THIS FILE?
 * Interactive Browser Verification Portal for MSG91 SMS Integration.
 * Allows the developer/evaluator to test real SMS delivery to physical
 * mobile phones directly from any web browser without needing Postman.
 * ============================================================
 */

const express = require('express');
const router = express.Router();
const smsService = require('../services/smsService');
const { smsLimiter } = require('../middleware/rateLimitMiddleware');

// ── GET /sms-test — Serves Interactive Browser UI ─────────────────────────────
router.get('/', (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>RapidFix — Live MSG91 SMS Dispatch Tester</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg: #0F172A;
      --card: #1E293B;
      --border: #334155;
      --accent: #F59E0B;
      --accent-hover: #D97706;
      --text: #F8FAFC;
      --muted: #94A3B8;
      --success: #10B981;
      --error: #EF4444;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--bg);
      color: var(--text);
      font-family: 'Outfit', sans-serif;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .container {
      width: 100%;
      max-width: 620px;
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 32px;
      box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5);
    }
    .header {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-bottom: 24px;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--border);
    }
    .logo-badge {
      width: 48px;
      height: 48px;
      background: linear-gradient(135deg, var(--accent), #B45309);
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
    }
    .title h1 {
      font-size: 20px;
      font-weight: 700;
      color: var(--text);
    }
    .title p {
      font-size: 13px;
      color: var(--muted);
      margin-top: 2px;
    }
    .form-group {
      margin-bottom: 20px;
    }
    label {
      display: block;
      font-size: 13px;
      font-weight: 600;
      color: var(--muted);
      margin-bottom: 8px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    input, select, textarea {
      width: 100%;
      padding: 12px 16px;
      background: #0B1120;
      border: 1px solid var(--border);
      border-radius: 8px;
      color: var(--text);
      font-size: 15px;
      font-family: inherit;
      transition: border-color 0.2s;
    }
    input:focus, select:focus, textarea:focus {
      outline: none;
      border-color: var(--accent);
    }
    .msg-preview {
      background: #0B1120;
      border: 1px dashed var(--border);
      border-radius: 8px;
      padding: 14px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px;
      color: #CBD5E1;
      white-space: pre-wrap;
      line-height: 1.5;
      margin-top: 8px;
    }
    button {
      width: 100%;
      padding: 14px;
      background: var(--accent);
      color: #0F172A;
      border: none;
      border-radius: 8px;
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      transition: background 0.2s, transform 0.1s;
    }
    button:hover { background: var(--accent-hover); }
    button:active { transform: scale(0.99); }
    button:disabled { opacity: 0.6; cursor: not-allowed; }
    .status-card {
      margin-top: 24px;
      padding: 16px;
      border-radius: 8px;
      display: none;
      font-size: 14px;
      line-height: 1.5;
    }
    .status-card.success {
      display: block;
      background: rgba(16, 185, 129, 0.1);
      border: 1px solid var(--success);
      color: #34D399;
    }
    .status-card.error {
      display: block;
      background: rgba(239, 68, 68, 0.1);
      border: 1px solid var(--error);
      color: #F87171;
    }
    .status-card pre {
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      margin-top: 8px;
      padding: 8px;
      background: #0B1120;
      border-radius: 4px;
      overflow-x: auto;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo-badge">📲</div>
      <div class="title">
        <h1>RapidFix — Real-Time SMS Dispatch Tester</h1>
        <p>Live MSG91 Cellular Gateway Testing Portal (Day 13)</p>
      </div>
    </div>

    <form id="smsForm">
      <div class="form-group">
        <label for="phone">Recipient Mobile Number</label>
        <input type="text" id="phone" name="phone" value="+91 79754 64020" placeholder="+91 XXXXXXXXXX" required>
        <span style="font-size: 12px; color: var(--muted); margin-top: 4px; display: block;">
          Tip: Enter your real phone number to see the actual SMS appear on your mobile screen.
        </span>
      </div>

      <div class="form-group">
        <label for="type">Message Dispatch Route</label>
        <select id="type" name="type" onchange="updatePreview()">
          <option value="custom" selected>💬 Live Gateway Test SMS (Direct Cellular Delivery — No Template Wait)</option>
          <option value="job_alert">🚨 Emergency Job Alert (MSG91 Flow Template: RapidFix_Dispatch)</option>
          <option value="live_otp">⚡ Live OTP Verification SMS (MSG91 Official OTP Route)</option>
          <option value="arrival_otp">🔑 Arrival OTP SMS (Customer 4-Digit Arrival Code)</option>
        </select>
      </div>

      <div class="form-group" id="customGroup">
        <label for="customText">Custom SMS Content</label>
        <textarea id="customText" rows="3" placeholder="Type custom message..." oninput="updatePreview()">RapidFix emergency breakdown service verification alert.</textarea>
      </div>

      <div class="form-group">
        <label>SMS Body Preview</label>
        <div id="preview" class="msg-preview">Loading preview...</div>
      </div>

      <button type="submit" id="sendBtn">
        <span>🚀 Send Live SMS Now</span>
      </button>
    </form>

    <div id="statusCard" class="status-card"></div>
  </div>

  <script>
    function updatePreview() {
      const type = document.getElementById('type').value;
      const customGroup = document.getElementById('customGroup');
      const preview = document.getElementById('preview');

      if (type === 'custom') {
        customGroup.style.display = 'block';
        const customVal = document.getElementById('customText').value.trim() || 'RapidFix emergency breakdown service verification alert.';
        preview.textContent = '[RAPIDFIX ALERT]\\n' + customVal + '\\n\\n(Note: Delivers immediately to your mobile phone inbox via MSG91 Cellular Gateway without waiting for DLT template approval)';
      } else if (type === 'job_alert') {
        customGroup.style.display = 'none';
        preview.textContent = '[RapidFix Alert] Emergency breakdown assistance needed: PUNCTURE REPAIR at Sony World Signal, Koramangala. Estimated Fare: Rs.350. Open RapidFix to accept.\\n\\n⚠️ Notice: Requires Template 6ab52c8a7b2d97cf9e0f96a2 to be approved in your MSG91 dashboard (currently Pending by MSG91).';
      } else if (type === 'live_otp') {
        customGroup.style.display = 'none';
        preview.textContent = 'Your RapidFix Verification / Arrival OTP is: 4921. Valid for 10 minutes. Do not share this code with anyone.';
      } else if (type === 'arrival_otp') {
        customGroup.style.display = 'none';
        const randomOtp = Math.floor(1000 + Math.random() * 9000);
        preview.textContent = [
          '[RAPIDFIX ARRIVAL ALERT]',
          'Hello Vehicle Owner, your assigned mechanic has arrived!',
          'Your Arrival OTP is: ' + randomOtp,
          'Share this 4-digit code with the mechanic ONLY after they arrive physically to begin repair.'
        ].join('\\n');
      }
    }

    updatePreview();

    document.getElementById('smsForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('sendBtn');
      const statusCard = document.getElementById('statusCard');
      const phone = document.getElementById('phone').value.trim();
      const type = document.getElementById('type').value;
      const customText = document.getElementById('customText').value.trim();

      btn.disabled = true;
      btn.innerHTML = '<span>⏳ Contacting MSG91 Gateway...</span>';
      statusCard.className = 'status-card';
      statusCard.style.display = 'none';

      try {
        const res = await fetch('/sms-test/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone, type, customText })
        });

        const data = await res.json();

        if (data.success) {
          statusCard.className = 'status-card success';
          statusCard.innerHTML = '<strong>✅ SMS Dispatched Successfully!</strong><br>' +
            (data.isMock
              ? '⚡ Development Mock Safeguard engaged (check your VS Code terminal to view the logged message).'
              : '📲 Live SMS sent through MSG91 cellular carrier network! Please check your mobile phone messages inbox now.') +
            '<pre>' + JSON.stringify(data, null, 2) + '</pre>';
        } else {
          statusCard.className = 'status-card error';
          statusCard.innerHTML = '<strong>❌ Delivery Note / Gateway Error:</strong><br>' +
            (data.error || 'Failed to dispatch SMS') +
            '<pre>' + JSON.stringify(data, null, 2) + '</pre>';
        }
      } catch (err) {
        statusCard.className = 'status-card error';
        statusCard.innerHTML = '<strong>❌ Network Error:</strong> ' + err.message;
      } finally {
        let cooldown = 10;
        btn.disabled = true;
        btn.innerHTML = '<span>⏳ Wait ' + cooldown + 's (Anti-Spam Cooldown)</span>';
        const interval = setInterval(() => {
          cooldown -= 1;
          if (cooldown <= 0) {
            clearInterval(interval);
            btn.disabled = false;
            btn.innerHTML = '<span>🚀 Send Live SMS Now</span>';
          } else {
            btn.innerHTML = '<span>⏳ Wait ' + cooldown + 's (Anti-Spam Cooldown)</span>';
          }
        }, 1000);
      }
    });
  </script>
</body>
</html>`);
});

// ── POST /sms-test/send — Triggers SMS Delivery via smsService ─────────────────
router.post('/send', smsLimiter, async (req, res) => {
  try {
    const { phone, type, customText } = req.body;

    if (!phone) {
      return res.status(400).json({ success: false, error: 'Recipient phone number is required' });
    }

    let result;

    if (type === 'live_otp') {
      const otp = Math.floor(1000 + Math.random() * 9000).toString();
      result = await smsService.sendDirectOtp({ to: phone, otp });
    } else if (type === 'job_alert') {
      const mockMechanic = { name: 'Raju Kumar', phone };
      const mockRequest = {
        issueType: 'puncture_repair',
        userLocation: {
          address: 'Sony World Signal, Koramangala',
          landmark: 'Shell Fuel Station',
        },
        vehicleSnapshot: {
          make: 'Honda',
          model: 'Activa 6G',
        },
        fare: { estimatedFare: 350 },
      };
      result = await smsService.sendJobAlert(mockMechanic, mockRequest);
    } else if (type === 'arrival_otp') {
      const mockUser = { name: 'Vehicle Owner', phone };
      const otp = Math.floor(1000 + Math.random() * 9000).toString();
      result = await smsService.sendArrivalOtp(mockUser, otp, {
        mechanicId: { name: 'Raju Kumar (Verified Mechanic)' },
      });
    } else {
      const uniqueRef = Math.floor(1000 + Math.random() * 9000);
      const msg = customText || 'RapidFix emergency breakdown service verification alert.';
      result = await smsService.sendSms({
        to: phone,
        message: `[RAPIDFIX ALERT #${uniqueRef}]\n${msg}`,
      });
    }

    return res.status(200).json(result);
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
