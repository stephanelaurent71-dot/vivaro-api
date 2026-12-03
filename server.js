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
  const body = req.body || {};
  const { action } = body;

  if (action === 'power') {
    const ch = Number(body.channel);
    if (ch >= 0 && ch <= 3) {
      state.channels[ch].isOn = Boolean(body.on);
    }
  } else if (action === 'timer') {
    const ch = Number(body.channel);
    if (ch >= 0 && ch <= 3) {
      state.channels[ch].timerSeconds = Number(body.seconds || 0);
    }
  } else if (action === 'prog') {
    const ch = Number(body.channel);
    if (ch >= 0 && ch <= 3) {
      state.channels[ch].progRange = String(body.range || '06:30-07:15');
      state.channels[ch].progActive = Boolean(body.enabled);
    }
  } else if (action === 'telemetry' || body.temperatureC !== undefined) {
    if (body.temperatureC !== undefined) {
      const cleanedTemp = String(body.temperatureC).trim();
      if (cleanedTemp !== '' && cleanedTemp !== '--.-') {
        state.temperatureC = cleanedTemp;
      }
    }
    if (Array.isArray(body.channels)) {
      for (const item of body.channels) {
        const idx = Number(item.index);
        if (idx >= 0 && idx <= 3) {
          if (item.isOn !== undefined) {
            state.channels[idx].isOn = Boolean(item.isOn);
          }
          if (item.timerSeconds !== undefined) {
            state.channels[idx].timerSeconds = Number(item.timerSeconds);
          }
          if (item.progRange !== undefined) {
            state.channels[idx].progRange = String(item.progRange);
          }
          if (item.progActive !== undefined) {
            state.channels[idx].progActive = Boolean(item.progActive);
          }
        }
      }
    }
  }

  res.json(state);
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Vivaro API running on ${port}`));
