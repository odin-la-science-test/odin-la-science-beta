---
title: Reporting a bug
description: How to report a bug on the OLS platform — no Git or code knowledge needed.
---

Guide for reporting a bug on the OLS platform. No need to know Git or the code.

## How to report a bug

1. **Open the issue tracker**: the OLS project on Forgejo
   - [OLS issues](https://forgejo.odinlascience.fr/Odin-La-Science/OLS/issues)
   - Label by area when you can (frontend / backend) — when in doubt, leave it unlabeled
2. **Click "New Issue"**
3. **Choose "Bug report"**
4. **Fill in the form**:
   - **Description**: clearly explain the problem
   - **Steps to reproduce**: list the exact steps to reach the bug
   - **Expected behaviour**: what should normally happen
   - **Screenshots**: drag and drop screenshots (very helpful!)
   - **Device**: PC or phone
   - **Browser**: Chrome, Firefox, etc.
   - **Severity**: blocking, annoying, or minor
5. **Click "Submit new issue"**

## How to add a screenshot

- **On PC**: `Windows + Shift + S` to capture a zone, then paste into the screenshot field
- **On Mac**: `Cmd + Shift + 4` to capture a zone
- **On phone**: take a screenshot (power + volume down button), then drag and drop it into the field

## What to include in a good bug report

- **Be precise**: "The 'Save' button is unresponsive on the Notes page" rather than "it's not working"
- **Give context**: on which page, with which account, at what moment
- **Include a screenshot**: a picture is worth a thousand words
- **Indicate the device**: some bugs only appear on phones

## Examples

### Good report

> **Description**: When I open the filters in overlay mode then go back to normal mode, the filters no longer display.
> **Steps**: 1. Open a module (e.g.: Bacteriology) 2. Open the filters 3. Switch to overlay mode 4. Go back to normal mode → the filters disappear
> **Expected**: The filters should remain visible
> **Device**: PC, Chrome

### Bad report

> "The filters don't work"
