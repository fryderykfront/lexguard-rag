# LexGuard — EU GDPR & EU AI Act Compliance RAG

LexGuard is an online-hostable legal RAG web application for lawyers and compliance teams. It pairs a **pre-indexed EU GDPR & EU AI Act corpus** with **isolated client workspaces** so lawyers can upload a client's privacy policy, DPA, or AI governance policy and immediately generate a **citation-backed compliance gap audit** and ask **grounded legal Q&A**.

---

## Features

- **Dual-Index Hybrid RAG:** Combines `pgvector` cosine similarity (Gemini `gemini-embedding-001`, 768 dims) with Postgres full-text search via Reciprocal Rank Fusion (RRF) across both statutory articles and client policies.
- **Isolated Client Workspaces:** Each client/matter workspace scopes retrieval strictly by `workspace_id`.
- **Automated Compliance Gap Audit:** Evaluates 10 core GDPR & EU AI Act obligations, returning `Compliant`, `Partial`, `Missing`, or `Conflict` status, risk severity, side-by-side statutory & client quotes, and paste-ready remediation wording.
- **Grounded Citation Q&A + Source Drawer:** Every answer cites numbered statutory (`[R1]`) and client (`[C1]`) sources that open in a verbatim Source Inspector drawer.
- **Built-in Sample Policy:** One-click loader for a realistic fictional SaaS policy (`NovaHire_Privacy_and_AI_Policy_Draft.md`) containing intentional GDPR & AI Act violations so you can test immediately.
- **Exports:** Download audit findings as **CSV**, **Markdown**, or **Print/PDF**.

---

## 1. Prerequisites

1. A free **Supabase** project: [supabase.com](https://supabase.com)
2. A **Google Gemini API** key: [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
3. Node.js 20+

---

## 2. Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env.local
```

Edit `.env.local` and fill in:
- `GEMINI_API_KEY`
- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

### Create the Database Schema
1. Open your Supabase Dashboard → **SQL Editor**.
2. Paste the entire contents of `supabase/schema.sql` and click **Run**.

### Seed the EU GDPR & EU AI Act Corpus
```bash
npm run seed
```

*(Optional)* To ingest full official EUR-Lex PDF or TXT regulation files into your corpus:
```bash
npx tsx scripts/ingest-regulation-file.ts --code GDPR --file ./path/to/gdpr.pdf
npx tsx scripts/ingest-regulation-file.ts --code EU_AI_ACT --file ./path/to/eu-ai-act.pdf
```

### Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

---

## 3. Deploy Online (Vercel)

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the repository at [vercel.com/new](https://vercel.com/new).
3. Add the environment variables from `.env.example`:
   - `GEMINI_API_KEY`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Click **Deploy**.

> **Note on Multi-Tenant Auth:** Before onboarding external law firms in production, enable Supabase Auth and add Row-Level Security (RLS) policies tying `workspaces`, `client_documents`, `client_chunks`, `audit_runs`, and `chat_messages` to `auth.uid()`.
