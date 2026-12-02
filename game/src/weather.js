// Garden Bloom — weather and the season calendar.
// One clear job: roll the 20-day forecast once per game and describe each day.

import { SEASONS, TOTAL_DAYS, WEATHERS, seasonOfDay } from './config.js';
import { makeRng, pick } from './random.js';

const WEATHER_TABLE = ['sunny', 'sunny', 'cloudy', 'cloudy', 'rainy', 'breezy', 'sunny'];

// Roll the whole 20-day forecast from one seed, so the calendar is honest:
// what the strip shows for a future day is the weather that day will have.
export function rollForecast(seed) {
  const rng = makeRng(seed);
  const days = [];
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    let w = pick(rng, WEATHER_TABLE);
    // Winter never gets a heatwave sun: soften sunny winter days into cloudy ones.
    if (seasonOfDay(d) === 3 && w === 'sunny' && rng() < 0.5) w = 'cloudy';
    days.push(w);
  }
  return days;
}

export function weatherOf(forecast, day) {
  return forecast[day - 1];
}

export function weatherInfo(id) {
  return WEATHERS[id];
}

// One-line forecast text for the season box.
export function seasonBlurb(day) {
  const s = SEASONS[seasonOfDay(day)];
  const star = s.star;
  return { season: s, star };
}
