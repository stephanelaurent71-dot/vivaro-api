const express = require('express');
const app = express();
app.use(express.json());

let state = {
  temperatureC: '--.-',
  channels: [
    { index: 0, isOn: false, timerSeconds: 0, progRange: '06:30-07:15', progActive: false },
    { index: 1, isOn: false, timerSeconds: 0, progRange: '06:30-07:15', progActive: false },
    { index: 2, isOn: false, timerSeconds: 0, progRange: '06:30-07:15', progActive: false },
    { index: 3, isOn: false, timerSeconds: 0, progRange: '06:30-07:15', progActive: false }
  ]
};

app.get('/api', (req, res) => {
  res.json(state);
});

app.post('/api', (req, res) => {
  const { action } = req.body || {};

  if (action === 'power') {
    const ch = Number(req.body.channel);
    if (ch >= 0 && ch <= 3) {
      state.channels[ch].isOn = Boolean(req.body.on);
    }
  } else if (action === 'timer') {
    const ch = Number(req.body.channel);
    if (ch >= 0 && ch <= 3) {
      state.channels[ch].timerSeconds = Number(req.body.seconds || 0);
    }
  } else if (action === 'prog') {
    const ch = Number(req.body.channel);
    if (ch >= 0 && ch <= 3) {
      state.channels[ch].progRange = String(req.body.range || '06:30-07:15');
      state.channels[ch].progActive = Boolean(req.body.enabled);
    }
  } else if (action === 'telemetry') {
    if (req.body.temperatureC !== undefined) {
      state.temperatureC = String(req.body.temperatureC);
    }
    if (Array.isArray(req.body.channels)) {
      for (const item of req.body.channels) {
        const idx = Number(item.index);
        if (idx >= 0 && idx <= 3 && item.isOn !== undefined) {
          state.channels[idx].isOn = Boolean(item.isOn);
        }
      }
    }
  }

  res.json(state);
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Vivaro API running on ${port}`));