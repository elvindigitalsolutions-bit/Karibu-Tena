// Made-up numbers for the demo. Nothing here is a real restaurant's data.

export const menu = [
  { id: 'goat', name: 'Goat stew', price: 650, special: true },
  { id: 'pilau', name: 'Beef pilau', price: 450 },
  { id: 'chicken', name: 'Grilled chicken 1/4', price: 550 },
  { id: 'fish', name: 'Fish and ugali', price: 700, soldOut: true },
  { id: 'chapati', name: 'Chapati (2)', price: 60 },
  { id: 'juice', name: 'Passion juice', price: 150 },
]

export const topDishes = [
  { name: 'Beef pilau', plates: 212, margin: 260 },
  { name: 'Chapati', plates: 198, margin: 38 },
  { name: 'Goat stew', plates: 141, margin: 340 },
  { name: 'Chicken 1/4', plates: 96, margin: 290 },
  { name: 'Passion juice', plates: 88, margin: 95 },
]

// Busy-ness by time slot (rows) and weekday (columns), 0 to 1
export const heat = {
  slots: ['8-10am', '10-12', '12-2pm', '2-4pm', '6-8pm', '8-10pm'],
  days: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
  values: [
    [0.15, 0.15, 0.15, 0.15, 0.2, 0.3, 0.4],
    [0.2, 0.2, 0.2, 0.2, 0.3, 0.5, 0.6],
    [0.8, 0.7, 0.8, 0.7, 0.9, 0.9, 0.8],
    [0.25, 0.25, 0.3, 0.3, 0.4, 0.6, 0.6],
    [0.5, 0.5, 0.5, 0.6, 0.8, 0.95, 0.7],
    [0.3, 0.3, 0.3, 0.4, 0.7, 0.8, 0.4],
  ],
}

export const slipping = [
  { name: 'Wanjiku K.', habit: 'Beef pilau, weekday lunch', days: 34, offer: 'Pilau 2-for-1, Thursday 12:30' },
  { name: 'Otieno J.', habit: 'Friday dinners with friends', days: 41, offer: 'Free soda for the table, Friday 7pm' },
  { name: 'Mary A.', habit: 'Tea and mandazi, mornings', days: 29, offer: 'Double points before 10am' },
  { name: 'Brian M.', habit: 'Goat stew, payday weekends', days: 38, offer: 'Goat stew + chapati KES 650 on payday' },
]

// 28 days of sales (KES thousands), with what happened that day
export const days = [
  52, 50, 55, 58, 70, 74, 60, 54, 52, 62, 57, 72, 76, 61, 56, 55, 58, 60, 82, 86, 70, 58, 56, 60, 66, 75, 79, 64,
].map((sales, i) => {
  const date = new Date(Date.UTC(2026, 10, 10 + i))
  const label = date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
  const rain = [2, 9, 10, 24, 25].includes(i)
  const payday = [18, 19, 20].includes(i)
  const offer = i === 24
  let why = 'A normal day for this weekday.'
  if (payday) why = 'Payday weekend: dinner sales well above a usual Friday or Saturday.'
  else if (offer && rain) why = 'Rain all afternoon, and the "rainy lunch" push went to 120 guests: soup and tea sold out.'
  else if (rain) why = 'Rainy day: fewer walk-ins at lunch, but soup and tea up.'
  else if (date.getUTCDay() === 5 || date.getUTCDay() === 6) why = 'Weekend evening rush, as usual.'
  return { i, sales, label, rain, payday, offer, why, orders: Math.round(sales * 2.6), avg: Math.round((sales * 1000) / (sales * 2.6)) }
})
