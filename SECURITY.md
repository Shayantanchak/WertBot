# Security Policy

## Reporting a vulnerability

Please **do not open a public issue**. Email `security@yourdomain.com` (replace with your
address) with steps to reproduce. You'll get a reply within 3 working days.

## Scope

In scope: the API, the signals service, the web app and their deployment configuration.
Out of scope: denial-of-service volume tests and findings in third-party services.

## Handling secrets

- Secrets live only in host secret managers and local, git-ignored `.env` files.
- Each environment (local, staging, production) has its own JWT key pair and database credentials.
- If a secret is ever committed or shared, rotate it immediately; deleting the commit is not enough.
