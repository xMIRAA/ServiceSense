# AI feature: service recommendations

Jira: DE-20, DE-21, DE-59, DE-63

## What it does

It looks at a customer's car and suggests up to two service packages, with a priority and a reason in simple English. The model is Google Gemini (`gemini-3.5-flash-lite` by default), a pre-trained large language model used through its API.

## How a recommendation is made

1. **Website** (`frontend/src/utils/aiEngine.js`) asks the backend about one of the customer's own cars.
2. **Backend** (`backend/routes/recommendations.js`) reads the car and its service history from the database and checks them (`readInput`).
3. **Remove unsuitable packages** (`allowedPackages`):
   - no engine or oil services for electric cars
   - nothing completed in the last 90 days
   - nothing that is already booked
4. **Ask Gemini** (`buildRequest`, `askGemini`). Gemini gets today's date, the car, the history, and only the packages that are left with how often each one is usually due. It must answer in a fixed JSON format.
5. **Check the answer** (`checkAnswer`). Unknown, unsuitable or repeated packages are removed, and oil is removed if a full service is suggested.
6. **Save it.** The same car with the same history gets the saved answer for one day, so a page refresh does not use the Gemini quota.
7. **Website** shows the package, priority, reason and the facts used.

## What Gemini uses

| Data | Example |
|---|---|
| Car name and year | Toyota Prius 2021 |
| Fuel type | Hybrid |
| Mileage | 42,600 km |
| Driving pattern | Mostly City Driving |
| Service history | Oil & Filter Change, 2026-12-16, Completed |

The customer's name, email and number plate are not sent. On Gemini's free tier, Google may use submitted content to improve its products.

## If Gemini is not available

Each customer can ask Gemini 40 new questions a day. After that, the backup below is used.

If Gemini is busy, the service tries once more. If that fails too, the backup below is used.

The service uses four simple mileage rules (`ruleBackup`). The website then says "Basic rules", so customers are never told that a rule is AI.

## Why we made these choices

- **A pre-trained model, not our own:** we have no real service records to train a model with.
- **Rules before and after the AI:** language models can make mistakes, so the code controls what can be suggested.
- **No "Urgent" label from the AI:** mileage and dates alone cannot prove that a car is unsafe.
- **No confidence percentage:** Gemini does not give a reliable one, so we do not show a made-up number.
- **The API key stays on the server:** anything inside the website's code can be read by visitors.

## Limits

- It is general advice, not a mechanical inspection.
- Reasons can be worded differently each time.
- History comes only from bookings made on this website.
- The 90-day limit, mileage limits and usual service times are our own estimates, not manufacturer schedules.
