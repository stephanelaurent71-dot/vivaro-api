const express = require('express');
const app = express();
app.use(express.json());

function getParisMinutesOfDay(date = new Date()) {
  const parts = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).formatToParts(date);

  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 0);
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
  return hour * 60 + minute;
}

function parseHhMmToMinutes(hhmm) {
  if (typeof hhmm !== 'string') return null;
  const match = hhmm.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 24 || m < 0 || m > 59) return null;
  const total = h * 60 + m;
  return total <= 1440 ? total : null;
}

function isNowInProgRange(rangeStr, active, nowMin) {
  if (!active || typeof rangeStr !== 'string') return false;
  const parts = rangeStr.split('-');
  if (parts.length !== 2) return false;
  const startMin = parseHhMmToMinutes(parts[0]);
  const endMin = parseHhMmToMinutes(parts[1]);
  if (startMin === null || endMin === null || startMin === endMin) return false;

  if (startMin < endMin) {
    return nowMin >= startMin && nowMin < endMin;
  }
  return nowMin >= startMin || nowMin < endMin;
}

function refreshChannelScheduleState(channel, nowMin = getParisMinutesOfDay()) {
  const timerRunning = Number(channel.timerSeconds || 0) > 0;
  const inProg = isNowInProgRange(channel.progRange, Boolean(channel.progActive), nowMin);
  const autoActive = timerRunning || inProg;

  if (autoActive) {
    channel.wasAutoOn = true;
    channel.isOn = true;
  } else if (channel.wasAutoOn) {
    channel.wasAutoOn = false;
    channel.manualOn = false;
    channel.isOn = false;
  } else {
    channel.isOn = Boolean(channel.manualOn);
  }

  return channel;
}

let state = {
  temperatureC: '--.-',
  channels: [
    { index: 0, isOn: false, manualOn: false, wasAutoOn: false, timerSeconds: 0, progRange: '06:30-07:15', progActive: false },
    { index: 1, isOn: false, manualOn: false, wasAutoOn: false, timerSeconds: 0, progRange: '06:30-07:15', progActive: false },
    { index: 2, isOn: false, manualOn: false, wasAutoOn: false, timerSeconds: 0, progRange: '06:30-07:15', progActive: false },
    { index: 3, isOn: false, manualOn: false, wasAutoOn: false, timerSeconds: 0, progRange: '06:30-07:15', progActive: false }
  ]
};

function refreshAllChannels() {
  const nowMin = getParisMinutesOfDay();
  for (const ch of state.channels) {
    refreshChannelScheduleState(ch, nowMin);
  }
}

app.get('/api', (req, res) => {
  refreshAllChannels();
  res.json(state);
});

app.post('/api', (req, res) => {
  const body = req.body || {};
  const { action } = body;

  if (action === 'power') {
    const ch = Number(body.channel);
    if (ch >= 0 && ch <= 3) {
      const turnOn = Boolean(body.on);
      state.channels[ch].manualOn = turnOn;
      if (!turnOn) {
        state.channels[ch].wasAutoOn = false;
        state.channels[ch].timerSeconds = 0;
        state.channels[ch].isOn = false;
      } else {
        state.channels[ch].isOn = true;
      }
    }
  } else if (action === 'timer') {
    const ch = Number(body.channel);
    if (ch >= 0 && ch <= 3) {
      const secs = Math.max(0, Number(body.seconds || 0));
      state.channels[ch].timerSeconds = secs;
      if (secs <= 0) {
        state.channels[ch].wasAutoOn = false;
        state.channels[ch].manualOn = false;
        state.channels[ch].isOn = false;
      } else {
        state.channels[ch].wasAutoOn = true;
        state.channels[ch].isOn = true;
      }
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
          if (item.timerSeconds !== undefined) {
            state.channels[idx].timerSeconds = Math.max(0, Number(item.timerSeconds));
          }
          if (item.progRange !== undefined) {
            state.channels[idx].progRange = String(item.progRange);
          }
          if (item.progActive !== undefined) {
            state.channels[idx].progActive = Boolean(item.progActive);
          }
          if (item.isOn === false && state.channels[idx].timerSeconds === 0) {
            state.channels[idx].manualOn = false;
          }
        }
      }
    }
  }

  refreshAllChannels();
  res.json(state);
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Vivaro API running on ${port}`));
