# X-Tweet Deleter 🧹

A Google Chrome extension to automatically clean up your X.com (Twitter) profile. It safely and reliably deletes your tweets, retweets, and unlikes posts.

**[🇷🇺 Русский язык (Russian Version)](README.ru.md)**

## Why this extension?

X.com has strict rate limits and often blocks third-party applications or hidden API requests that attempt to delete content in bulk. 
**X-Tweet Deleter** works differently: it acts as a **UI Bot**. It visually navigates your profile and physically clicks the "Delete" and "Unlike" buttons on the screen, exactly like a real human would. This makes it incredibly reliable and immune to API-based blocking.

## Features
- **Delete Tweets & Reposts:** Automatically scrolls through your profile and removes your posts.
- **Remove Likes:** Unlikes posts you've previously liked.
- **Smart Scrolling:** Automatically scrolls down to load older tweets.
- **Human-like Delays:** Introduces random pauses between actions to mimic real user behavior and avoid triggering spam filters.
- **Adjustable Speed:** Choose between Safe (slowest), Normal, and Fast modes.

## Installation

Since this extension is not available in the Chrome Web Store (to ensure it remains free and unblocked), you need to install it manually:

1. Download or clone this repository to your computer.
2. Open Google Chrome and go to `chrome://extensions/` (or Menu > Extensions > Manage Extensions).
3. Enable **Developer mode** in the top right corner.
4. Click the **Load unpacked** button.
5. Select the folder where you saved this extension (e.g., the `x_tweet` folder).
6. The extension is now installed! You can pin it to your toolbar for easy access.

## How to Use

1. Make sure you are logged into your account on [x.com](https://x.com).
2. Click the X-Tweet Deleter icon in your Chrome toolbar.
3. Choose what you want to delete: **Tweets & Reposts** or **Likes**.
4. Select the **Speed** (Normal is recommended).
5. Click **Start**.
6. The extension will automatically open your profile and start deleting. **Do not close the tab or interact with the page while it is running.** You can watch it work!

To stop the process at any time, click the extension icon again and click **Stop**.

## Disclaimer & Safety
Use this tool responsibly. While the UI bot approach is the safest method available, aggressive deletion of thousands of tweets at maximum speed might still trigger X.com's automated security checks. It is recommended to use the **Safe** or **Normal** speed settings for large cleanups. This tool is provided "as is" without warranty of any kind.