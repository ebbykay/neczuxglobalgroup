# Store test reports

Run `bash store/scripts/check-store.sh` from the repository root after installing
the application dependencies. This writes the frontend and backend check logs
here; generated logs are ignored by Git. GitHub Actions attaches the logs to
the Store quality workflow run, including failing checks.

Record verified results only. Browser screenshots belong in `.screenshots/`;
production/customer data and credentials must not be recorded here.
