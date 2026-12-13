# 01 · Zonzo — A Saturday in Toronto

## The weekend

It’s Friday in Toronto. You’ve got twenty dollars, a friend who loves live music, and rain in the forecast. What can you do together on Saturday?

Meet Zonzo. It’s a Chrome extension you can build and try right alongside this video. You pick the event pages. Zonzo collects the listings, and Chrome’s built-in AI helps you choose a plan on your own computer.

Here’s our test weekend. There’s a free print fair at eleven, a patio set at two, and a soul matinee at three. All three are fictional, so you can follow along even after the weekend’s over.

## Local installation

Start in the video folder. Inside the demo directory, you’ll find four files. The manifest tells Chrome what to load. The popup has a page, a stylesheet, and a JavaScript file that does the work. You can edit them directly.

In desktop Chrome, open the Extensions menu and choose Manage Extensions. Turn on Developer mode. Click Load unpacked and choose the demo folder itself. You’ll know you’ve got the right one when you see the manifest inside it.

Pin Zonzo from the puzzle piece menu. Now, from the project root, run the Python command on screen. It serves just the sample page on your own machine. Open the local address in Chrome. You should see Saturday in Toronto.

## Collect events

Open Zonzo and click Scan this page. The counter should say three saved. Look at the first card. You’ve got the time, the venue, the price, and a short description. Select Source to jump back to the original listing.

Try the same scan again. The count stays at three because the link, title, and start time match. Scan another supported page and new events join the list. This demo holds twenty. Delete a card to make room, or clear everything and start fresh.

Now try a permitted public listing on blogTO. Open the event itself, let it load, then scan. Zonzo looks for structured event data embedded in the page. On some blogTO indexes it can also save titles and links. The layout can change, so results will vary.

If you see Check price, that means the price is unknown. Free admission needs evidence. If nothing turns up, try another public detail page. Respect the site’s rules and access limits. You can always go back to the sample.

## Plan with AI

Back on the sample, try planning by hand first. Choose Add to plan on the print fair and the soul matinee. Close the popup and open it again. Both picks should stick. You can remove a stop from the plan and still keep its card.

For help choosing, Zonzo checks whether Chrome can run Gemini Nano. As of December twenty twenty-six, availability depends on your device and free disk space. If Chrome offers a model download, click Download model on an unmetered connection. Keep the popup open through setup.

With the model ready, ask for two indoor stops on Saturday, under twenty dollars per person in total. Click Plan with AI. Here’s a simulated response so you can see what to expect. Your device might make different choices.

The print fair at Paper Hall is free. The band at Lake Theatre costs eighteen dollars. That leaves two dollars before transit or fees. The patio show fits the budget on its own, but it’s outdoors. That one word, indoors, changes the day.

What if the sun comes out? Ask for an outdoor set before three. Bringing someone who loves art? Try a free morning activity. A successful suggestion replaces your current picks. Check the source for changes, accessibility, and travel time before you head out.

Beyond this demo, the Zonzo roadmap includes short summaries, categories, and tags generated on your device. Imagine searching for Kensington, then choosing free music this weekend. You could narrow a long list to a few shows near your friends.

Another planned feature is exporting bookmarks. You could save a shortlist as a spreadsheet file to share with the group, or keep a copy for yourself. The design also calls for keyboard navigation and a way to cancel a long AI task without losing finished work.

## Inside the extension

Here’s how to build that flow. Start with a version three manifest. Request three permissions. Active tab gives temporary access when you invoke Zonzo. Scripting runs the reader in that tab. Storage keeps your cards and selections in this Chrome profile.

In the popup script, follow the scan button to the event reader. It parses structured data, keeps short fields, and checks that source links stay on the same origin. The popup displays titles as plain text. A listing can contain instructions, so treat every field as untrusted.

Next, create a session with Chrome’s Prompt API. Give each saved event a number. Send the model your request and just the details it needs. Ask for a list of numbers. That way, the app can show the original cards, with prices and links intact.

Suppose the model returns one and three. Both exist, so Zonzo marks those cards. Nine would be out of range here. Repeated numbers fail too. An empty list leaves your plan alone. Even a valid number can be a poor match, so check the picks yourself.

There’s no Zonzo backend. Visiting a site and downloading the model use the internet. Once the model is ready, you can plan from saved cards offline. The extension needs no cloud key, and the little server for our sample can be stopped.

## Test and release

What can you skip for personal testing? Loading unpacked lets you skip store registration, the fee, a public listing, a packaged upload, and store review. Edit a file, reload Zonzo on the Extensions page, then reopen the popup. You control when your copy changes.

Developer mode still enforces permissions and script restrictions. Protected browser pages stay off limits. Keep Chrome’s security settings on. Test with pages you’re allowed to use, and check permission warnings separately before release. The local installation experience can differ from the store.

Try breaking your own example. Remove the price from one offer, clear the saved cards, and refresh the sample. Scan again. Does the card say Check price? Restore the example, then test an empty page and a device without AI. Manual planning should still work.

Going public is optional. Before you do, test on supported devices, add icons, and explain each permission. Write a privacy policy covering the page data you read, what stays on the device, and how people can delete it.

Register as a Chrome Web Store developer. Zip the extension files with the manifest at the top level. Upload the package, add screenshots, complete the privacy and distribution details, then submit for review. For updates, raise the version and test again.

## Saturday

And there’s your Saturday. A morning of local art, an afternoon of live soul, and a plan you can change if the weather turns. Open Zonzo, pick a page, and see what your city has in store.
