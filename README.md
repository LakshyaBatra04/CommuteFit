# 🏠 CommuteFit: Real Estate Commute Optimizer

**CommuteFit** is a powerful Google Chrome Extension designed to simplify your house-hunting process. By seamlessly integrating with popular real estate platforms like **NoBroker** and **MagicBricks**, CommuteFit automatically calculates and displays the daily commute time from listed properties to your specified office locations—directly on the property cards!

Never guess your morning commute again. Let CommuteFit do the math while you browse.

---

## ✨ Key Features

*   **⚡ Live Commute Injection:** Dynamically overlays travel time and distance onto property listing cards as you scroll through real estate websites.
*   **🏢 Multi-Destination Support:** Add multiple addresses (e.g., your office, your partner's office, your child's school) to evaluate the commute viability for the entire household.
*   **📊 CommuteFit Score:** Instantly evaluate a property with a color-coded "Commute Score" (0-100). The algorithm accounts for both the average commute time and the maximum commute time across all your saved destinations.
*   **🗺️ Powered by Ola Maps API:** Leverages the robust Ola Maps Routing and Geocoding APIs for highly accurate, localized transit data.
*   **🚀 Highly Optimized:** Uses local Chrome storage caching for geocoded addresses and `MutationObserver` APIs to handle dynamically loaded elements and infinite scrolling without lagging your browser.

---

## 🏗️ How It Works (Architecture)

CommuteFit is built using Chrome Extension Manifest V3. Here is a brief overview of its components:

1.  **Popup Interface (`popup.html` & `popup.js`):** A clean, user-friendly interface where users input their Ola Maps API key and define their daily destinations (offices). These preferences are saved securely in `chrome.storage.local`.
2.  **Content Scripts (`content.js` & `inject.css`):** This script runs in the context of the real estate websites. It observes the webpage for new property cards, extracts the property's address text, and calculates the CommuteFit score. It then injects a beautifully styled HTML badge into the DOM.
3.  **Background Service Worker (`background.js`):** Acts as the middleman for all API requests. Because modern browsers enforce strict CORS (Cross-Origin Resource Sharing) policies, the content script passes the raw addresses to the background script, which safely communicates with the Ola Maps API to fetch geocoding and routing data.

---

## 🛠️ Supported Platforms

Currently, CommuteFit automatically detects and injects commute data on:
*   [NoBroker.in](https://www.nobroker.in)
*   [MagicBricks.com](https://www.magicbricks.com)

*(Note: The current version is optimized for properties and offices located in Bangalore, India, but can easily be adapted for other cities).*

---

## 🚀 Installation Guide

Since the extension is currently in beta and not yet published on the Chrome Web Store, you can install it locally in "Developer Mode".

### Prerequisites
*   Google Chrome Browser.         
*   An active **Ola Maps API Key**. (You can generate a free one by signing up at the [Ola Maps Developer Portal](https://maps.olawebservices.com/)).

### Steps to Install
1. **Clone the repository to your local machine:**
bash git clone [https://github.com/lakshyabatra04/commutefit.git](https://github.com/lakshyabatra04/commutefit.git)

Open Chrome Extension Management:

Open Google Chrome.

Type chrome://extensions/ into your URL bar and press Enter.

Enable Developer Mode:

Toggle the Developer mode switch in the top-right corner of the page.

Load the Extension:

Click the Load unpacked button that appears in the top-left menu.

Select the commutefit folder from the repository you cloned in Step 1.

The CommuteFit icon should now appear in your browser's extension toolbar!

⚙️ Setup & Usage
Pin the Extension: Click the puzzle piece icon in Chrome and "pin" CommuteFit for easy access.

Configure Settings:

Click the CommuteFit icon to open the popup.

Paste your Ola Maps API Key into the designated field.

Add your primary destinations under Manage Offices. Include detailed names/areas (e.g., "Embassy Tech Village, Bellandur, Bangalore").

Click Save & Activate.

Start House Hunting!

Visit a supported site like NoBroker or MagicBricks.

Search for properties as you normally would.

Watch as the CommuteFit Badges magically appear on each property card, revealing exactly how long it will take to get to work!

🧑‍💻 Contributing
Contributions, issues, and feature requests are highly welcome! If you'd like to help expand CommuteFit to support more real estate websites (like 99acres or Housing.com) or improve the scoring algorithm:

Fork the Project

Create your Feature Branch (git checkout -b feature/AmazingFeature)

Commit your Changes (git commit -m 'Add some AmazingFeature')

Push to the Branch (git push origin feature/AmazingFeature)

Open a Pull Request

📝 License
Distributed under the MIT License. See LICENSE for more information.
