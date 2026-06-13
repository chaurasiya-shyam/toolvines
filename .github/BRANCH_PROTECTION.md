# Branch Protection Policy (main)

This repository should use strict branch protection for main.

## Required Settings

Enable all of the following for branch pattern: main

- Require a pull request before merging
- Require at least 1 approval
- Dismiss stale approvals when new commits are pushed
- Require review from code owners (if CODEOWNERS file is configured)
- Require status checks to pass before merging
- Require branches to be up to date before merging
- Require conversation resolution before merging
- Do not allow force pushes
- Do not allow deletions

## Required Status Checks

Select this exact check from workflow .github/workflows/pipeline.yml:

- Typecheck, Lint, Build

## Push Permissions

Recommended:

- Restrict direct push access to repository administrators only
- All other contributors must merge via pull requests

## Deployment Safety

The deploy job runs only when:

- event is push
- branch is main
- quality job completed successfully

This creates a safe release path: PR checks -> approved merge -> automated production deployment.
