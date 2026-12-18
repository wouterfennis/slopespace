# Security policy

## Supported versions

Only the latest commit on `main` is supported. There are no releases or backports.

## What counts as a security issue

The generator only reads your own `dimensions.json`, so most security issues will be in the website (`site/server.ts`)
that people can run themselves or in Docker, for example:

- a way to read or overwrite files outside a result directory;
- script injection in a page, or a way around the Content-Security-Policy;
- a request that crashes the server or exhausts memory, disk or CPU despite the request size and rate limits.

The physical safety of a build (load capacity, slides, fixings) is not a security issue. The drawings have not been
physically tested; see "The design and its limitations" in the [README](README.md#the-design-and-its-limitations) and
open a normal issue for a mistake in them.

## Reporting a vulnerability

Please do not open a public issue. Report it privately through
[GitHub's vulnerability reporting](https://github.com/wouterfennis/slopespace/security/advisories/new) (the
"Report a vulnerability" button on the Security tab), with the steps to reproduce it and what an attacker could do.

This is a hobby project maintained in spare time, so there is no fixed response time. You will get an answer as soon
as possible, and credit in the fix unless you prefer not to be named.
