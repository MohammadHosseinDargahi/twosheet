# 🚀 Setting up TwoSheet in 5 steps

[فارسی](SETUP.fa.md) | **English**

Two ways to use it:

- **Just for daily use:** open the app link — nothing to install:
  https://mohammadhosseindargahi.github.io/twosheet/
  (First visit shows **sample** memories; clear them via ⚙️ Settings → “Clear all data”.)
- **Permanent storage + sync between two phones (Google Sheets):** follow the steps below (about 5 minutes, once).

> The same flow lives inside the app: ⚙️ Settings → **“Set up Google Sheets in 5 steps”**.
> The steps below mirror that wizard exactly.

---

## Step 1: Copy the app code 📋

In the wizard, tap **“📋 Copy Apps Script code”**. The full code is also visible/selectable
in the box below it, and on GitHub: [`js/apps-script/Code.gs`](../js/apps-script/Code.gs)

![Wizard step 1](setup/app-wizard-en-step1.png)

## Step 2: Open Apps Script ↗️

Tap **“↗ Open Apps Script”** in the wizard (or go to https://script.google.com/home/start).
A new project is created. If you already made one, open that instead.

## Step 3: Paste the code and run setup

1. Delete the sample code on the left and paste yours (`Ctrl+V`)
2. Pick the **`setup`** function from the dropdown above and press ▶️ **Run** ①②
3. Got Google’s permission screen? Don’t worry — it’s the standard screen for every script:

![Apps Script editor (schematic)](setup/google-editor.png)

Tap **Advanced** ← **Go to TwoSheet (unsafe)** ← **Allow** (exactly as shown):

![Google consent screen (schematic)](setup/google-auth.png)

Running `setup` creates a spreadsheet named **TwoSheet DB** in your Google Drive.

## Step 4: Deploy the web app 🚀

1. **Deploy ← New deployment**
2. Click ⚙️ and choose **Web app** ①
3. **Execute as = Me**, **Who has access = Anyone** ②③
4. **Deploy** ④ — if asked again tap **Allow**, then copy the URL ending in **`/exec`**

![Deploy dialog (schematic)](setup/google-deploy.png)

## Step 5: Connect it to the app 🔗

Back in TwoSheet, paste that URL in wizard step 5 and tap **“💾 Save & send everything”**:

![Wizard final step](setup/app-wizard-en-step5.png)

To verify, open the same `/exec` URL in your browser — you should see `{"ok":true,"data":{...}}`.

## Second phone / your partner 📱

1. Open the app on the second phone and put the same `/exec` URL in ⚙️ Settings, then save
2. Set **“My name”** to your own name
3. Tap **“☁️ Fetch from server”** (after confirming) — shared data loads

> ⚠️ Fetching replaces the current browser’s data with the server’s; make sure there’s
> nothing important stored only in that browser first.

## Troubleshooting 🔧

- **`setup` won’t run?** Make sure `setup` is selected in the dropdown and *all* sample code was replaced; send a screenshot of the red error at the bottom.
- **Wrong URL copied?** The right one ends with `/exec` and comes from the Deploy dialog (step 4), not the editor’s address bar.
- **Copy button didn’t work?** The code in step 1’s box is selectable, or copy it from GitHub: [`js/apps-script/Code.gs`](../js/apps-script/Code.gs)
- **Sample data showed up?** ⚙️ Settings → “Clear all data (start empty)”, then add your real dates — they sync automatically from then on.
