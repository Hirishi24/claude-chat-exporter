# 🚀 Claude Chat Exporter (Context Continuity Tool)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![JavaScript](https://img.shields.io/badge/Language-JavaScript-blue.svg)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Maintenance](https://img.shields.io/badge/Maintained%3F-yes-brightgreen.svg)](https://github.com/akashsaladi)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/akashsaladi/claude-chat-exporter/pulls)

A powerful, lightweight, zero-dependency JavaScript tool designed to extract and export your complete **Anthropic Claude (`claude.ai`)** conversation histories into cleanly formatted, highly readable **Markdown (`.md`)** files. 

Built specifically to help developers and researchers overcome free-tier rate limits by enabling seamless **context continuity** across chat sessions.

---

## 📖 Table of Contents
- [🌟 The Killer Use Case: Overcoming Rate Limits](#-the-killer-use-case-overcoming-rate-limits)
- [✨ Key Features](#-key-features)
- [🚀 Usage Instructions](#-usage-instructions)
  - [Method 1: Browser Console (Quickest)](#method-1-browser-console-quickest)
  - [Method 2: Bookmarklet (One-Click Setup)](#method-2-bookmarklet-one-click-setup)
- [🛠️ How It Works (Technical Details)](#-how-it-works-technical-details)
- [❓ Troubleshooting & FAQ](#-troubleshooting--faq)
- [🤝 Contributing](#-contributing)
- [📄 License](#-license)
- [👨‍💻 About the Author](#-about-the-author)

---

## 🌟 The Killer Use Case: Overcoming Rate Limits

### ❌ The Problem: Rate Limit Lockouts
Claude is an exceptional AI assistant for complex software engineering and deep research. However, free-tier users frequently hit strict message caps (e.g., *"You have 3 messages left until 4:00 PM"*). 

When you get rate-limited in the middle of a critical coding or brainstorming session, you lose your momentum. Starting a brand new chat means losing all your cumulative project context, custom instructions, and previous code iterations. Manually copy-pasting dozens of previous prompts and responses to restore context is incredibly tedious and prone to missing crucial details.

### 💡 The Solution: Instant Context Continuity
`claude_export.js` solves this bottleneck entirely:
1. **Instant Export**: The moment you hit a rate limit, run the script to instantly export your entire conversation history into a pristine, structured Markdown (`.md`) file.
2. **Seamless Continuation**: Start a new Claude chat (when your limit resets or on a secondary account) or open a chat in another AI platform like ChatGPT or Google Gemini.
3. **Upload & Resume**: Simply attach/upload the exported `.md` file to the new chat with a prompt like: *"Attached is the markdown export of our conversation history. Please review the context so we can continue exactly where we left off."*

The AI instantly reads the markdown file, absorbing your complete project history in seconds. You get to resume your workflow immediately without skipping a beat or manually copying a single line!

---

## ✨ Key Features

- 🔄 **Instant Context Continuity**: Bypass rate-limit interruptions by exporting and re-uploading your complete chat history to maintain perfect project context.
- ⚡ **Zero Dependencies & No Installation**: Pure Vanilla JavaScript. No browser extensions, third-party plugins, Python environments, or API keys required.
- 📑 **Flawless Markdown Formatting**: Automatically converts `<pre>` code blocks (preserving language syntax tags), bulleted/numbered lists, bold/italic formatting, and web links into perfect Markdown syntax.
- 🧹 **Intelligent UI Cleaning**: Automatically strips out distracting DOM elements such as copy buttons, toolbars, action bars, avatars, SVGs, and feedback icons, ensuring only the true conversation text remains.
- ⏱️ **Metadata & Timestamp Extraction**: Captures conversation titles, export dates, source URLs, and precise per-message ISO timestamps utilizing Claude's internal API tree.
- 🛡️ **100% Secure & Privacy-First**: Runs entirely locally within your browser's memory. Your conversation data is never transmitted to any external servers.

---

## 🚀 Usage Instructions

You can use `claude_export.js` either directly via your browser's Developer Console or by setting it up as a permanent Bookmarklet for 1-click exporting.

### Method 1: Browser Console (Quickest)

1. Open your browser and navigate to the specific **Claude (`claude.ai`)** conversation page you wish to export.
2. Open the **Browser Developer Tools**:
   - **Windows / Linux**: Press `F12` or `Ctrl + Shift + I`
   - **macOS**: Press `Cmd + Opt + I`
3. Select the **Console** tab.
4. Copy the entire contents of `claude_export.js`.
5. Paste the script into the console prompt and press `Enter`.(if first please type allow pasting to enable pasting scripts in console)
6. A floating blue status badge will appear in the top-right corner of the window showing the real-time extraction progress. Once finished, your browser will automatically download the cleanly formatted `.md` file!

---

### Method 2: Bookmarklet (One-Click Setup)

If you export conversations frequently to manage rate limits, you can turn this script into a convenient 1-click bookmarklet:

1. Create a new bookmark in your browser's bookmarks bar (Right-click -> **Add Page / Add Bookmark**).
2. Set the **Name** to something memorable (e.g., `📥 Export Claude Chat`).
3. In the **URL / Location** field, paste the script wrapped in an IIFE (Immediately Invoked Function Expression) with a `javascript:` prefix. 

*Example Bookmarklet format:*
```javascript
javascript:(function(){ /* PASTE ENTIRE claude_export.js SCRIPT CODE HERE */ })();
```
4. Click **Save**. Now, whenever you hit a rate limit on Claude, simply click the bookmark in your bar to instantly download your context!

---

## 🛠️ How It Works (Technical Details)

Claude's web UI dynamically virtualizes long conversation threads, meaning off-screen messages are often detached from the immediate DOM. To capture every single turn with 100% accuracy, `claude_export.js` combines API metadata with clipboard interception:

1. **API Metadata Tree**: Silently queries Claude's internal `/api/organizations/` endpoint for the active chat session. This constructs a precise map of human prompts and extracts exact ISO timestamps for every message turn.
2. **Clipboard Interception**: Temporarily overrides `navigator.clipboard.writeText` to catch text streams directly in browser memory rather than overwriting your operating system's actual clipboard.
3. **Automated UI Orchestration**: Programmatically scrolls to and triggers the native "Copy" buttons for both human and assistant turns in the DOM, routing the high-fidelity markdown directly into the export buffer before restoring your normal clipboard functions.

---

## ❓ Troubleshooting & FAQ

#### ⚠️ "Why does the exporter take a few seconds to finish?"
To prevent browser UI freezing and ensure Claude's virtualized DOM containers scroll and render properly, `claude_export.js` includes a deliberate `100ms` delay between simulated button clicks (`DELAYS.copy`). You will see the floating tracker update in real-time as each message is copied.

#### ⚠️ "Can I upload the exported `.md` file to ChatGPT or Google Gemini?"
Yes! The exported file uses standard GitHub Flavored Markdown (GFM). You can upload it directly to ChatGPT (GPT-4o), Google Gemini (1.5 Pro), or another Claude account. They will parse the document perfectly and adopt the persona/context of the chat.

#### ⚠️ "Can I use this on mobile browsers?"
Yes! You can use the **Bookmarklet method** (Method 2) on mobile browsers like Chrome or Safari for iOS/Android by syncing your desktop bookmarks or manually creating a bookmarklet on your mobile device.

---

## 🤝 Contributing

Contributions, feature requests, and bug reports are warmly welcomed! Since AI platforms frequently adjust their DOM structures, community pull requests help keep this exporter functioning flawlessly for everyone.

1. Fork the repository.
2. Create a feature branch (`git checkout -b feature/amazing-feature`).
3. Commit your changes (`git commit -m 'Add amazing feature'`).
4. Push to the branch (`git push origin feature/amazing-feature`).
5. Open a **Pull Request**.

---

## 📄 License

This project is licensed under the **MIT License**. See the [LICENSE](LICENSE) file for details. You are completely free to modify, distribute, and use this script in your own personal or commercial projects.

---

## 👨‍💻 About the Author

**Harsha Siva Akash Saladi (Hirishi)**  
*B.Tech in Computer Science Engineering | SRM University AP*  
*Full Stack Developer, AI Automation Engineer & Open Source Enthusiast*

* 🌐 **Portfolio & Website**: [https://portfolio.hirishi.co.in/](https://portfolio.hirishi.co.in/)
* 🐙 **GitHub**: [@akashsaladi](https://github.com/akashsaladi)
* 💼 **LinkedIn**: [https://www.linkedin.com/in/akashsaladi/](https://www.linkedin.com/in/akashsaladi/)
* ✉️ **Email**: [harshasivaakashsaladi@gmail.com](mailto:harshasivaakashsaladi@gmail.com)

---
*⭐️ If you found this export script helpful for managing your AI workflows, please consider giving this repository a star on GitHub! ⭐️*
