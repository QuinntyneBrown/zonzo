# 19 · Recover from an empty scan

## Introduction

Zonzo recognizes the site but finds zero events. What should you check before trying again?

## A scan finds nothing

Read the message next to the scan controls. No events found means the scan finished without collecting a usable listing. That’s different from an unsupported page, where you can’t start the scan at all.

## What the browser can see

The worker runs an event parser inside the active Chrome tab. That parser looks at the page as it exists when you click. A calendar that’s still loading may have dates and navigation but no event cards yet.

## Read the scan report

Here the interface counts the returned records. Zero triggers a suggestion to wait or change the date. If the parser skipped a card without a usable link, the message can also show how many it skipped.

## Choose when to retry

Look back at blogTO. Wait for event titles to appear, or choose a date with listings. Open Zonzo again and select Scan events. With nothing imported on the first try, there was nothing new for AI to summarize.

## A successful second scan

Our example now shows three events. Check the count and the titles before you start summarizing. If a page still returns nothing, try opening one event directly and scanning its detail page.
