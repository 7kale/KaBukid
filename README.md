# KaBukid web app (front-end prototype)

Open `index.html` in a browser, or use VS Code Live Server.

Demo accounts (password `kabukid123`): buyer@demo.ph, ramon@demo.ph (farmer), admin@demo.ph.
Other farmers: rosa@demo.ph, ben@demo.ph. pedro@demo.ph is waiting for verification.

## Styles
`styles.css`, `community.css`, `forms.css` and `polish.css` are the original KaBukid stylesheets, unchanged.
`app.css` adds styles for the new features. `css/tailwind.css` holds Tailwind layout classes; rebuild it with:

    npx tailwindcss@3 -i src/input.css -o css/tailwind.css --minify

## Not real yet
Data lives in this browser's localStorage. There is no server: login, passwords, ID checks and
privacy rules are only simulated, so do not enter real personal information.
Laravel, Livewire and Supabase still have to be built; `js/store.js` holds the data model.
All names, prices and orders are sample data.
