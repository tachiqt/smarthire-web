# SmartHire Hub — Demo / Test Data Guide

Seeded against Cloud Run / Firestore for demos and QA.

## Live app
- Web: https://smarthire-web-i3gelz4h6a-as.a.run.app
- API: https://smarthire-api-i3gelz4h6a-as.a.run.app

## What the seed creates
1. **Verified companies** across industries (healthcare, education, finance, marketing, HR, logistics, government, IT demo company)
2. **Diverse active job postings** (nurse, teacher, developer, accountant, logistics, LGU roles, etc.)
3. **E2E hiring pipeline**
   - Demo job: `E2E Pipeline Demo — Multi-Role Associate`
   - **50 applicants** with resumes
   - Applications moved through: applied → screening → interview → offered → hired (and some rejected)
   - Applicant rankings for admin/employer ranking views

## Demo logins

| Role | Email | Password |
| --- | --- | --- |
| Employer (demo co.) | `employer.e2e@intellihire.test` | `Employer@123` |
| Applicant 01 | `applicant.e2e.01@intellihire.test` | `Applicant@123` |
| Applicant 02…50 | `applicant.e2e.02@intellihire.test` … `applicant.e2e.50@intellihire.test` | `Applicant@123` |

Use your normal admin account for `/dashboard/admin`.

## Re-run seed (GCP)
From the **SmartJob** repo root:

```bash
gcloud config set project project-0c52cd6b-9a55-42dd-a1c
gcloud builds submit --config=cloudbuild.seed-e2e.yaml
```

## Automated tests

**Client (Vitest)** — from `IntelliHire-Client`:

```bash
npm test                 # unit tests
npm run test:report      # refresh docs/test-results.md
npm run test:live        # live Cloud Run smoke (public + demo logins)
npm run test:all         # unit + report + live smoke
```

**API (Jest)** — from `SmartJob`:

```bash
npm test                 # auth, RBAC, hiring flows, rankings, ODM expr
```

Latest client unit report: `docs/test-results.md`  
Latest live smoke: `docs/live-smoke-results.md`

## Suggested walkthrough
1. **Public jobs** → browse seeded openings and categories
2. **Login as applicant.e2e.01** → applications, recommendations, profile docs
3. **Login as employer.e2e** → company jobs, applicants, ranking
4. **Admin** → reports, applications, ranking, companies (verified list for job create)
