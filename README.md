# Counter POS

A restaurant till for Windows, with a waiter page for phones and an admin page for the menu. It does counter orders, tables, kitchen tickets, receipts, a customer screen, themes and wallpapers. The till keeps working without internet.

## Try it

```
python pos-ui-source/build.py
```

Open `pos-app/app/index.html` in a browser. The sample passcode for every user is 1234: change them before real use. For the Windows app, run `npm install` and `npm start` in `pos-app`.

## Cloud sync (optional)

Make your own Firebase project and replace `YOUR-API-KEY` and `YOUR-PROJECT` in `pos-ui-source/src/sync.js`, `web/admin/index.html` and `web/waiter/index.html`.

The sample `firestore.rules` are for trying things out only. They let anyone read the admin profiles, and any signed-in visitor change them. Put real accounts and stricter rules in place before you use this in a shop.

Made by Yuwan Kavindu with Claude Code.
