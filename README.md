# SkillSwap

SkillSwap is a responsive student-to-student skill exchange platform built with React, Vite, Tailwind CSS, Lucide React, and LocalStorage. Students offer what they know and learn what they want through reciprocal exchanges.

DEMO VIDEO LINK : https://drive.google.com/file/d/1fToBxr5SkNGect3ntpdcX_ApFIzfcYZw/view?usp=sharing

## Features

1. **Student profiles** — create and edit a profile with required academic details, bio, and multiple offered and desired skills.
2. **Skill marketplace** — browse student cards, their skills, profile details, and start an exchange request.
3. **Search and filters** — search skill names and combine that search with Programming, Design, Marketing, Business, Academic, or Creative categories.
4. **Reciprocal skill matching** — recommendations require both sides to offer a skill the other wants. The current user is excluded; cards show both directions and a match score.
5. **Exchange requests** — send, accept, or decline requests; pending duplicates for the same pair and skill combination are prevented. Accepted requests display the partner's email.
6. **Exchange dashboard** — review pending, accepted, and completed exchanges, mark accepted exchanges complete, and see exchange statistics.
7. **Responsive SaaS UI** — responsive sidebar/navigation, demo account switching, skill tags, toast feedback, empty states, and a clean dashboard layout.

## How matching works

Each student's offered and wanted skill arrays are compared after trimming and case normalization. Common aliases are canonicalized (such as `Python` to `Python Programming` and `Graphic Design` to `Graphic Designing`). A recommendation is returned only when the student's wants intersect the other student's offers **and** the other student's wants intersect the student's offers.

## AI feature

Match insight and request icebreaker generation use the Gemini `generateContent` API when `VITE_AI_API_KEY` is configured. The request aborts after eight seconds. Missing keys, network/API errors, and timeouts use deterministic local templates instead, so these features remain available offline. Never commit a real API key.

## Setup

1. Install Node.js 18 or later.
2. Run `npm install`.
3. Optional: copy `.env.example` to `.env` and set `VITE_AI_API_KEY`.
4. Run `npm run dev`, then open the local Vite URL.
5. Run `npm run build` to create the production bundle.

Student profiles, the active demo account, and exchange requests persist in browser LocalStorage. Use **Switch account** in the sidebar to try both sides of a request.

