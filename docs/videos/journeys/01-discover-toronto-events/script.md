# 01 · Discover Toronto events

## Introduction

What happens between clicking Scan events and seeing your first Toronto listings in Zonzo?

## Start on blogTO

Open blogTO Events in Chrome. Once you see the listings, click Zonzo in the toolbar. That click gives the extension temporary access to this tab. Choose Scan events in the popup.

## A scan inside Chrome

Follow the request through the design. The popup sends the window and tab numbers to the extension’s service worker. The worker arranges for a small piece of code to read the page inside Chrome.

## Check the active tab

Look at the tab check here. The worker asks Chrome which tab is active again. Switch tabs before that check, and the numbers won’t match. Zonzo stops instead of reading the wrong page.

## From page to library

On a supported page, the parser reads rendered cards in an isolated environment. It removes common tracking parameters and keeps up to a hundred unique event links. It can do all of that without opening each listing or running AI.

## Three events in Zonzo

In this fictional example, we found three events. Chrome stores the originals locally. See the pending badges? Choose Summarize if you want Chrome’s on-device model to add a sentence and a category to each visible card.
