# Fill the room! 🎓 PhD defense RSVP

A playful RSVP page. Guests type their name, make a little avatar, and drag it into one of three boxes:
**In person** (the room, with pica-pica), **Online** (the giant laptop) or the **Good vibes jar** (can't make it).
Everyone sees the room fill up.

- **Website:** plain HTML/CSS/JS on GitHub Pages. No build step, nothing to install.
- **Backend:** a Google Sheet plus a small Google Apps Script web app.
- **Languages:** English, Spanish and Catalan, picked automatically, with an EN / ES / CA switch.

| File | What it is | Edit it? |
|---|---|---|
| `config.js` | Backend URL, event date/time, your name, your default avatar | **Yes** |
| `i18n.js` | Every word on the site, in EN / ES / CA | Yes, to change wording |
| `styles.css` | Colours (top of the file), layout, animations | If you like |
| `index.html` | Page structure and the scene artwork | Rarely |
| `app.js` | How everything works | Rarely |
| `avatar.js` | The avatar drawings | Rarely |
| `apps-script/Code.gs` | The backend (you paste it into Apps Script) | Rarely |
| `guests.csv` | Your guest list with everyone's starting avatar. **Private:** import it into the Sheet, never upload it to GitHub | Yes |

> **Keep private files off GitHub.** `guests.csv` and the team PDF (with photos) stay on your computer.
> `.gitignore` already keeps them out if you use git; if you upload through the GitHub website, just don't
> select them.

---

## 1. Try it on your computer first (mock mode)

While `endpoint` in `config.js` is empty (`''`), the site runs in **mock mode**. It runs the real backend
code (`apps-script/Code.gs`) inside your browser, against a pretend spreadsheet saved only in that browser.
A striped yellow banner at the top tells you you're in mock mode.

The page has to be served by a small local web server. Double-clicking `index.html` won't work, because the
browser won't let the page load `Code.gs` from disk. Pick one:

- **VS Code:** install the *Live Server* extension, right-click `index.html` and choose **Open with Live Server**.
- **Terminal:** in this folder, run `python -m http.server 8000`, then open <http://localhost:8000>.

**Which guest list?** If there's a `guests.csv` in this folder, mock mode uses it: your real list, with
everyone's starting avatar. The banner then says "Guest list loaded from guests.csv". Type any first name
from your list, an alias, or your own name (the host). Nobody has answered yet, so there are no codes.

To try the built-in fake guests below instead, rename `guests.csv` for a moment (e.g. `guests.csv.off`) and
reload. Switching between the two lists clears the mock answers.

Things to try with the fake guests:

- `Ana`: two guests match, so you get "Which one are you?"
- `nuria`, `NÚRIA` or `Nuri`: accents and capitals don't matter, and aliases work.
- `Pua`: a typo, so it suggests "Pau Prova".
- `Zed`: not on the list, so you can "Join as Zed" as a walk-in.
- `Pau Prova` or `Sammy`: already answered, so they need their emoji code. The sample guests' code is 🎉🦄.
- `Smriti` (the `hostName` in `config.js`): sets **your** look on the stage.
- **Pretend I'm a new device:** forgets this browser's remembered guests, so you can test the emoji lock.
- **Reset mock data:** starts over with no answers.
- Add `?fill=40` to the address (e.g. `http://localhost:8000/?fill=40`) to see a full room.

---

## 2. Personalise `config.js`

```js
endpoint: '',                                // leave empty until step 4
hostName: 'Smriti Joshi',                    // exactly as in your row of the Guests tab
eventStart: '2027-01-15T11:00:00+01:00',     // +01:00 = Barcelona time in winter
eventEnd:   '2027-01-15T13:00:00+01:00',
hostAvatar: { skin: 4, hair: 'longcurly', hairColor: 0, eyes: 'sparkle', mouth: 'grin', acc: 'glasses', top: 0, bg: 1, beard: 'none' },
```

`hostAvatar` is only the default look on the stage. Once you save your look through the site (step 6),
the one stored in the Sheet wins.

---

## 3. Create the Google Sheet

1. Go to <https://sheets.new> and name the spreadsheet, e.g. `Defense RSVP`.
2. Rename the first tab (double-click its name at the bottom) to exactly **`Guests`**.
3. **Load the guest list from `guests.csv`** (it already has the whole team, you as host, and everyone's
   starting avatar):
   1. With the `Guests` tab open, click **File → Import → Upload** and choose `guests.csv` from this folder.
   2. **Import location:** **Replace current sheet**. **Separator type:** **Comma**.
      Untick **Convert text to numbers, dates, and formulas**. Click **Import data**.
   3. Check the tab is still called `Guests`, and that row 1 reads `name | aliases | role | avatar`.

   Or type the list by hand: put the headers `name`, `aliases`, `role` (and optionally `avatar`) in row 1,
   then one row per guest.

   The columns:
   - **name:** as it should appear on the board, e.g. `Núria Fernández`.
   - **aliases:** optional nicknames, separated by commas, e.g. `Nuri, Nu`.
   - **role:** `host` in **your own** row only. Empty for everyone else.
   - **avatar:** optional starting look, as JSON, e.g.
     `{"skin":1,"hair":"curly","hairColor":1,"eyes":"dots","mouth":"smile","acc":"none","top":6,"bg":0,"beard":"none"}`.
     The guest sees it when they first open the editor and can change all of it. Leave it empty for a
     random look. A value the script doesn't understand is ignored (random look instead).

   | name | aliases | role | avatar |
   |---|---|---|---|
   | Smriti Joshi | | host | {"skin":4,"hair":"longcurly",…} |
   | Pau Garcia | Pauet, Paul | | {"skin":1,"hair":"curly",…} |
   | Núria Fernández | Nuri | | |

4. Add more people at any time, e.g. friends and family, as new rows. No redeploy needed.
5. Add a second tab (the **+** at the bottom left) and name it exactly **`Responses`**. Leave it empty:
   the script adds the columns itself (`id | publicId | name | onGuestList | showName | avatar | box |
   foodNotes | lockHash | deviceTokenHash | created | updated`).

Tips:

- **Matching:** guests can type just a first name. Case, accents and punctuation are ignored.
- **Extra columns:** you can add more columns (e.g. "notes"). The script finds its columns by header
  name and ignores the rest.
- **Privacy:** the Sheet stays private to you. Only the script reads it.

---

## 4. Add the script and deploy it as a web app

1. In the Sheet: **Extensions → Apps Script**. A new tab opens with a file called `Code.gs`.
2. Select everything in that file, delete it, and paste the whole content of `apps-script/Code.gs` from this
   folder. Click the 💾 **Save** icon.
3. **Run `setup` once.** This creates or fixes the tabs and asks for permission:
   1. In the toolbar, choose **`setup`** in the function dropdown, then click **▶ Run**.
   2. Click **Review permissions** and choose your Google account.
   3. Google says *"Google hasn't verified this app"*. That's normal for your own script. Click
      **Advanced → Go to … (unsafe) → Allow**.
4. **Deploy:**
   1. Click **Deploy → New deployment**.
   2. Click the ⚙️ gear next to "Select type" and choose **Web app**.
   3. **Description:** `RSVP v1`.
   4. **Execute as:** **Me**.
   5. **Who has access:** **Anyone**. It must be exactly "Anyone", not "Anyone with Google account".
   6. Click **Deploy**, then copy the **Web app URL**. It looks like `https://script.google.com/macros/s/AKfy…/exec`.
5. **Check it works:** open that URL with `?action=board` added to the end. You should see something like
   `{"ok":true,"host":{"label":"Your Name",…},"guests":[],…}`.

### Updating the script later (same URL)

If you change `Code.gs`, saving is not enough: you have to publish a new version.

1. Click **Deploy → Manage deployments**.
2. Select your deployment and click the ✏️ **pencil (Edit)**.
3. Under **Version**, choose **New version**, then click **Deploy**.

The URL stays the same. Don't use "New deployment" here, because that creates a **new URL**.

You don't need to redeploy when you only edit the **Sheet**, such as adding guests.

---

## 5. Connect the site and put it on GitHub Pages

1. Paste the web app URL into `config.js`:
   ```js
   endpoint: 'https://script.google.com/macros/s/AKfy…/exec',
   ```
   The mock banner disappears and the site now talks to your Sheet.
2. Create a **public** repository on GitHub (e.g. `defense-rsvp`) and upload the site files, keeping the
   `apps-script` folder. **Not** `guests.csv` or the PDF. Either:
   - **On the website:** click **Add file → Upload files**, drag in `index.html`, `styles.css`, `app.js`,
     `avatar.js`, `i18n.js`, `config.js`, `README.md`, `.gitignore`, `.nojekyll` and the `apps-script` folder,
     then **Commit**.
   - **With git, in this folder:**
     ```bash
     git init
     git add .
     git commit -m "RSVP site"
     git branch -M main
     git remote add origin https://github.com/YOUR-USERNAME/defense-rsvp.git
     git push -u origin main
     ```
3. In the repo, go to **Settings → Pages**. Under *Build and deployment*, set **Source: Deploy from a branch**,
   **Branch: `main`**, folder **`/ (root)`**, then click **Save**.
4. After a minute or two, the site is live at `https://YOUR-USERNAME.github.io/defense-rsvp/`.

The repo being public is fine: it contains no guest data. The guest list and the answers live only in your
private Sheet. The web app URL in `config.js` is meant to be public: it only answers the questions the
script allows (see section 8).

---

## 6. Claim the stage before you send the link

Open your live site and type **your own name**. You'll get the host editor: set your look, pick your two
secret emojis and save. Your avatar is now on the stage with the graduation cap.

Do this first. Until you do, anyone who types your name could set the host avatar.

Then put the link in the calendar invite. 🎉

---

## 7. Test checklist

Do these on the live site. Use a private/incognito window as the "second browser".

- [ ] **Your own name:** host editor opens with your look, saves, and the stage updates.
- [ ] **A guest from the list:** greeted by first name, makes an avatar, drags it into a box, picks 2
      emojis, sees confetti. A new row appears in **Responses** with `onGuestList = TRUE`.
- [ ] **Matching:** a guest's first name only, the name without accents, and an alias all find them.
- [ ] **An unknown walk-in:** a made-up name shows "Join as …", saves fine, and the row has
      `onGuestList = FALSE`. Typing the same name later finds them.
- [ ] **Anonymous toggle:** switch off "Show my name". The board shows a label like "Mystery guest 🎭".
      Open `YOUR-URL?action=board`: that guest has `"label":null` and the name appears nowhere.
- [ ] **Food notes:** visible in the Sheet (`foodNotes`), never on the site or in `?action=board`.
- [ ] **Same device:** reload the page. An "I'm … →" button gets the guest back in without the emojis.
- [ ] **Emoji lock from a second browser:** in an incognito window, type the same name. It asks for the
      emojis. The wrong order is refused; the right ones let you in.
- [ ] **Move a guest:** "Move me somewhere else" updates the box and the counts.
- [ ] **On a phone:** drag works with a finger, the "…or tap one" buttons work, and the EN / ES / CA switch is remembered.
- [ ] **Board refresh:** another person's change shows up within about 20–35 seconds without reloading.

---

## 8. Day-to-day: reading and managing RSVPs

**The Responses tab:**

- `box`: `inperson`, `online` or `vibes`. `host` is your own row.
- `foodNotes`: only for in-person guests. Only you can see these.
- `showName`: `FALSE` means the board shows a mystery label instead of the name.
- `onGuestList`: `FALSE` means a walk-in who wasn't in your Guests tab.

**Common tasks:**

- **Reset someone's emoji code** (they forgot it): clear their `lockHash` cell. Next time they type their
  name, they pick new emojis. To also forget all their remembered devices, clear `deviceTokenHash`.
- **Remove an RSVP:** delete the row in Responses.
- **Rename a guest who already answered:** change the name in **both** tabs. That's how the two rows are linked.
- **Counting people:** filter or sort Responses by `box`.

**What the public can and can't see:**

| Data | Public? |
|---|---|
| Avatars, box, counts | Yes, on the board. |
| Names | Only for guests who left "Show my name" on. Anonymous guests' names never leave the Sheet. |
| Starting avatars (`avatar` column) | Only to someone who types that person's name, and only until that person answers. |
| Food notes | Never public. |
| Emoji codes and device tokens | Never public. They're stored only as salted SHA-256 hashes. The salt lives in the script's properties (Project Settings → Script properties → `PEPPER`). Don't delete it, or every code stops working. |

**How lookups and codes are protected:**

- **Lookups** return display names and whether that person has already answered, nothing else.
  The "did you mean…?" suggestions do show names from your list to whoever types something close.
- **The emoji code** is a playful lock, not a bank vault: 2 emojis out of 16. After 5 wrong tries, that
  guest is locked out for 15 minutes.
- **Formulas:** text that starts with `=`, `+`, `-` or `@` is saved as plain text, so nobody can slip a
  formula into your Sheet.

---

## 9. Troubleshooting

| Problem | Fix |
|---|---|
| "Oops, I couldn't reach the server" | Open `YOUR-URL?action=board` in a browser. If Google shows a login or error page, check the deployment's access is **Anyone** and that the URL ends in **`/exec`** (not `/dev`). |
| You changed `Code.gs` but nothing changed | Publish a new version: Deploy → Manage deployments → ✏️ → New version → Deploy. |
| You changed `config.js` but the site didn't | GitHub Pages caches for a few minutes. Wait, then hard-refresh (Ctrl+Shift+R / Cmd+Shift+R). |
| A new guest in the Guests tab isn't found | Check spelling and the tab name (`Guests`, capital G). Changes are live right away. The board itself is cached for about 15 seconds. |
| Errors about `normalize` or `\p{…}` in Apps Script | Project Settings → tick **Enable Chrome V8 runtime**. |
| Mock mode says it needs a local server | Use Live Server or `python -m http.server` (section 1). |
| Want to start mock mode over | Click **Reset mock data** in the yellow banner. |

---

## 10. Changing things

- **Colours:** the `:root` block at the top of `styles.css`.
- **Text, in any language:** `i18n.js`. Keep the `{name}` / `{host}` / `{n}` placeholders.
- **Countdown messages after 11:00 and 13:00:** `cd.live` and `cd.done` in `i18n.js`.
- **Avatar options:** the lists at the top of `avatar.js`. If you add or remove options, update
  `AVATAR_SPEC` in `Code.gs` to match, then redeploy a new version. Add new options at the **end** of a
  list: avatars are stored by name, but colours are stored by position.
- **Someone's starting avatar:** edit their `avatar` cell in the Guests tab (same JSON as above). Hair
  colours: 0 black, 1 dark brown, 2 brown, 3 light brown, 4 auburn, 5 blonde, 6 grey, 7 pink, 8 turquoise.
  Skin: 0 lightest to 5 darkest. Facial hair (`beard`): `none`, `stubble`, `beard`, `moustache`, `goatee`.
- **Board refresh speed:** `refreshSeconds` in `config.js`.
- **Emoji grid:** `EMOJIS` in `app.js`. Keep exactly 16 emojis, and don't reorder them once people have
  picked codes: codes are stored by position.
