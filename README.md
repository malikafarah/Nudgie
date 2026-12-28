# Nudgie

Nudgie answers one question: what should I do right now?

You tell it how many minutes and how much energy you have. It picks one task from everything on your plate: DSA, GATE, system design, college, workouts and people. It also brings topics back for revision and stays in sync between laptop and phone.

## Set it up

You need Node 22 and a free [Supabase](https://supabase.com) project.

1. Install the packages:

   ```bash
   npm install
   ```

2. In Supabase, open the SQL editor. Run each file in the `supabase` folder once, in number order.
3. Copy `.env.example` to `.env.local`. Fill in your project URL and **publishable** key. Never use the secret key here, because anything named `NEXT_PUBLIC_` is visible in the browser.
4. Start it:

   ```bash
   npm run dev
   ```

5. Open http://localhost:3000 and create your account. Then create a second test account and check that it sees none of your data.
6. In Supabase's authentication settings, turn off new sign-ups.

## Put it online and on your phone

1. Import this repository in Vercel and add the same two environment variables.
2. In Supabase's authentication settings, set the site URL to your Vercel address, so confirmation emails link to the right place.
3. Open the Vercel address on your phone and choose Add to Home Screen.

## Let it plan your week

On Today, open Weekly plan. Say how many topics you want each day in each area, and which days you work out or see people. Nudgie then adds the day's tasks the first time you open it.

- Topics come in the order of your list, skipping any you've started.
- Unfinished topics carry over, up to that day's number. The rest go back in the queue.
- In the week before a college exam, you get daily preparation for it, and GATE, DSA and system design drop to one topic a day, an hour at most.
- It never moves or deletes tasks you added or edited yourself.

When you add tasks, type or paste them one per line: `DBMS assignment by friday 2h !`. Nudgie works out the area, time, date and must-do.

## Import a topic list

On the Topics screen, choose an area, then Add topics. Paste cells from a spreadsheet or choose a CSV file. The first row must name the columns:

```csv
section,title,url,gate
Arrays,Two Sum,https://example.com/two-sum,yes
Arrays,"Sort 0s, 1s and 2s",,
```

`url` and `gate` are optional. `yes` under `gate` makes a DSA topic count for GATE too. Add a `revise` column with `no` for study sessions that should not come back for revision. Topics you already have are left out, so importing twice is safe.

## How it works

| Where | What it does |
| --- | --- |
| `supabase/` | The tables, and the rules that keep each user's rows private |
| `components/DataProvider.tsx` | Loads the data, listens for changes from other devices, and saves |
| `lib/pickNext.ts` | Scores every task and explains the choice |
| `lib/planDay.ts` | Turns the weekly plan into a day's tasks |
| `lib/parseTask.ts` | Sorts what you type in Add tasks |
| `lib/revision.ts` | Decides when a topic comes back: 2 days after a hint, or 3, 7, then 21 days when solved alone |
| `lib/importTopics.ts` | Reads CSV files and pasted cells |
| `app/(app)/` | The screens behind the login |

## Before you merge

```bash
npm run lint
npm test
npm run build
```

GitHub runs the same three checks on every pull request.
