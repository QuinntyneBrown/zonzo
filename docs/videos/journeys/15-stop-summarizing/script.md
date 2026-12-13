# 15 · Stop summarizing

## Introduction

One summary is ready, but you have to go. What happens if you stop now?

## One summary finished

Here Zonzo is processing three sample listings in Chrome. Wait for the counter to show one completed event. The Cancel button next to the progress bar controls the active AI run.

## One write per event

Follow the loop in the design. The processor handles each listing in its own model conversation, checks the reply and saves the result in local storage before advancing the counter. Completed work is already in local storage by the time you see progress.

## Release the session

Select Cancel. The controller sends an abort signal and releases the model sessions it holds. It also handles a session that finishes opening late, destroying it if the run has already been cancelled.

## What cancellation keeps

The finished summary stays with its event. The other listings still have their original text. Even closing the extension view triggers cancellation, so keep that page open whenever you want the entire batch to finish.

## Resume when ready

Check the cancellation message and the number beside Summarize. In this example, two visible cards still need attention. Next time you select that button, Zonzo can skip the card that already has a summary.
