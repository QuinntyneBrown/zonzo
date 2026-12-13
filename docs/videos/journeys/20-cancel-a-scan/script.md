# 20 · Cancel a scan

## Introduction

Started a scan on the wrong date? You can stop it before import.

## Stop a scan in progress

In the Zonzo popup or side panel, Scan events changes to Cancel scan while the request is running. Select it while you can still see it. That window can be short on a small page.

## One connection per scan

Every scan opens its own connection to Chrome’s extension service worker. The interface sends a request and waits for a batch of results. Individual cards don’t trickle into your library as the page is read.

## Disconnect and restore

Look at the cancellation handler. It disconnects that request, announces the cancellation and restores the controls. On the worker side, losing the connection triggers an abort signal for this particular scan.

## Where the import stops

The parser can stop when it receives the signal. Even if it was already finishing, the closed connection can’t deliver the batch to the interface. No new cards reach storage or become candidates for AI summaries.

## Scan controls restored

Check for Scan cancelled. The library you had before the scan is still there. If results had already arrived and import had started, use the card’s delete control for anything you want to remove.
