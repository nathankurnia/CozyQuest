# CozyQuest Scheduling App + Game Prototype

This project is based on the uploaded nature-themed design `project (1).zip`, preserving its illustration assets, dashboard hero, navigation style, and forest/cream palette. Game prototype pages are integrated from the previous SchedulingApp prototype.

## Local start (no Vercel required)

Requires Node.js 20.9+ and npm or pnpm.

```sh
npm install
npm run dev
```

Open http://localhost:3000. For production, run `npm run build && npm start`.

## Features

- Scheduling: dashboard, calendar (from 2025 up to two years ahead), tasks, reminders, settings, built-in and custom categories.
- Events can last all day and repeat every week, month or year. Repeating tasks add the next one when completed.
- Search for events and tasks with **Ctrl+K**.
- The sidebar switches between a tip and the Bible verse of the day each minute or on click. Verses are from the World English Bible (public domain) and live in `lib/verses.json`.
- Notifications for event reminders and the focus timer. On a computer, CozyQuest must be open or minimized. On iOS the system shows them when the app is closed too.
- Game: character customizer, starter room and click-to-place grid editor, coins/XP from tasks, furniture shop, housing tiers, room palette themes, daily quests.
- Persistent demo state is saved to browser localStorage; it does not sync between devices or provide authenticated accounts.

## Backup

Every change is saved in the app and then copied to `cozyquest-backup.json` on the same device. The folder also keeps dated copies of the last 14 days with changes, and `cozyquest-backup-previous.json` from just before the last restore or clean-up. Spotify sign-ins are not included.

- **Windows app:** automatic, in `Documents\CozyQuest`.
- **iOS app:** automatic, in the Files app under On My iPhone › CozyQuest.
- **Chrome and Edge:** choose a folder once under **Settings → Backup**. The browser may ask for permission again after a restart.
- **Other browsers:** download a copy from **Settings → Backup**.

Restore a backup in Settings, or on the welcome screen of a new installation.

## Mail

The **Mail** page shows your Gmail and Outlook inboxes, with unread, important and starred messages; the dashboard shows the important ones. Important means marked by Gmail, or sent with high importance in Outlook. CozyQuest asks only for permission to read mail: it cannot send, change or delete anything. Messages open without scripts, and images from the internet stay hidden until you choose **Show images**, so senders cannot track when you read them. Mail is not stored in backups.

You can connect several accounts under **Settings → Mail accounts**. The Mail page shows them together or one at a time.

Select the star beside a message to keep it under **Starred**. Messages starred in Gmail or flagged in your Outlook inbox are there too. Stars you set in CozyQuest stay on this device: they do not change Gmail or Outlook, and are not in backups.

### Gmail setup

1. In the [Google Cloud console](https://console.cloud.google.com/), create a project and enable the **Gmail API**.
2. Under **Google Auth Platform**, set up the consent screen for **External** users, add the scope `https://www.googleapis.com/auth/gmail.readonly`, and add each Gmail address that may sign in under **Audience → Test users**. Without Google's verification, only test users (up to 100) can connect.
3. For the web app, create an OAuth client of type **Web application** with these **Authorized JavaScript origins**: `http://127.0.0.1:3000`, `http://localhost:3000`, and your own domain if you host it. Add its Client ID to `.env.local` and restart `npm run dev`:

   ```sh
   NEXT_PUBLIC_GOOGLE_CLIENT_ID=your_web_client_id
   ```

4. For the Windows app, also create an OAuth client of type **Desktop app**, add both values to `.env.local`, and run `npm run native:windows`. Google does not treat a desktop client's secret as confidential; it stays in the app's main process.

   ```sh
   GOOGLE_DESKTOP_CLIENT_ID=your_desktop_client_id
   GOOGLE_DESKTOP_CLIENT_SECRET=your_desktop_client_secret
   ```

In the browser, Google's sign-in lasts an hour; after that, select **Reconnect**. The Windows app renews it by itself, but while the Google app is in testing, Google ends that sign-in after 7 days. The iOS app cannot connect mail yet.

### Outlook setup (Windows app only)

1. In the [Microsoft Entra admin center](https://entra.microsoft.com/), open **Entra ID → App registrations → New registration**. Microsoft asks for an Azure account for this.
2. Under **Supported account types**, choose **Any Entra ID Tenant + Personal Microsoft accounts**, then register the app.
3. Under **Authentication**, add the platform **Mobile and desktop applications** with the redirect URI `http://localhost`, exactly like that.
4. Copy the **Application (client) ID** to `.env.local` and run `npm run native:windows`. There is no secret.

   ```sh
   MICROSOFT_DESKTOP_CLIENT_ID=your_application_client_id
   ```

CozyQuest asks for `Mail.Read` and `User.Read`. Work and school accounts may need approval from their administrator.

## Spotify player

Shows the current song with previous, play/pause and next. It controls Spotify on whichever device is already playing; it does not play audio itself. The player also has seek, shuffle, repeat and likes, with volume, devices and the queue under **Controls**. **Your songs** opens the Music page, where you can play your Liked Songs and playlists, search, see your recent and top music, and create a private focus playlist. Spotify may not share the songs of some playlists made by others.

**Focus sessions** (Focus, Dashboard and Music) run a timer that plays a playlist and pauses it for breaks. Start one from an event in today's schedule or from a task to use the playlist of its category. **More options** has long breaks, a number of rounds, a full screen view and holding event reminders until the break. In the Windows app you can also block apps: they are minimized, never closed, while a round runs.

The **Focus** page shows your focused time by day, your streak and recent rounds. Rounds of five minutes or more earn coins and XP while productivity rewards are on. The history is part of your backup. Choose playlists by category, or by theme and time of day, on the Music page. The daily planner can keep a **song of the day**.

 The owner of the Spotify developer app needs Premium, and so does anyone using the playback controls.

1. Create an app in the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) and select **Web API**.
2. Add the Redirect URIs you need, exactly as written (Spotify does not accept `localhost`):
   - `http://127.0.0.1:3000/spotify/callback` for local web and Windows
   - `com.cozyquest.planner://spotify/callback` for iOS
   - `https://your-domain/spotify/callback` if you host the web app
3. Add the Client ID to `.env.local`, then restart `npm run dev`. No client secret is needed.

   ```sh
   NEXT_PUBLIC_SPOTIFY_CLIENT_ID=your_client_id
   ```

4. Select **Connect Spotify** in the player or in Settings.

The Client ID is built into the app, so rebuild the Windows and iOS apps after changing it. To let someone else sign in, add their Spotify account under **User Management** in the dashboard. Spotify asks for a new sign-in after 180 days. Sign-ins made before likes and listening history were added must be renewed once, from **Find music** on the Music page.

## Limitations

- Room scene and character are SVG prototypes, not finished hand-drawn sprite art.
- Room editor is grid-click placement, not full drag-and-drop.
- No working character walk/sit/sleep animations, server-backed economy, auth or multiplayer.
- Game rewards are for prototyping only and can be manipulated in local browser storage.
- No hosting provider dependency; self-host via Node.js.
