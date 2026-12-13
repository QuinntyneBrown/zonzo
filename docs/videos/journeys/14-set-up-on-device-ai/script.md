# 14 · Set up on-device AI

## Introduction

Zonzo has your listings. What has to happen before Chrome can summarize them on this device?

## The download prompt

Start with an event that still needs a summary. Check the message above the cards. In this example Chrome offers a model download. You can keep browsing the originals for as long as you like before starting.

## Ask Chrome about AI

The extension page schedules a capability check while the browser is idle. The service asks Chrome’s Prompt API about English text input and output. This check runs separately from loading your library.

## Four possible states

Look at the four possible states. A ready model lets you summarize immediately. A downloadable one needs your action. An active download can show progress. If the service is unavailable, Zonzo leaves the original listings accessible.

## From setup to summaries

Choose Download and run when you’re ready. Chrome manages the model files. Zonzo listens for progress, converts it to a percentage and ignores updates that would move the bar backwards. Keep this view open for the run.

## Watch the progress bar

Our simulated download is at forty five percent. Choose Cancel to stop this run, or wait and the processor will start on your visible pending events. The model does that work locally in Chrome.
