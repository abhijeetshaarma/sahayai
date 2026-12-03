# Contributing to SahayAI

Thank you for your interest in contributing to **SahayAI**!

## Development Workflow
1. Create a short-lived branch from `main` using Conventional Prefixes:
   - `feat/<topic>`
   - `fix/<topic>`
   - `docs/<topic>`
   - `test/<topic>`
   - `chore/<topic>`
2. Follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`).
3. Ensure all checks pass before opening a Pull Request:
   - `core-service`: `mvn verify`
   - `ai-service`: `ruff check .` and `pytest`
   - `frontend`: `npm run lint` and `npm run build`
4. Never commit `.env`, API keys, tokens, or secrets.
5. Never modify an already-applied Flyway SQL migration; always add a new `V<n>__description.sql`.
