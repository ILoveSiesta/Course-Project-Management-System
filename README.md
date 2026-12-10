# Course Project Management System

CPE334 Software Engineering — Group Project, Theme 6 (Semester 1/2026)

ระบบให้ทีมนักศึกษาส่งงานตาม milestone และให้ supervisor ติดตามและตรวจงาน:

- **Student:** ดูทีมและ milestone ของทีมตัวเอง, ส่งงาน (title/description/link) ได้สูงสุด 3 version ต่อ milestone (ส่งช้าได้ไม่เกิน 7 วันหลัง deadline), ดู revision history, feedback, คะแนนที่ release แล้ว และ progress board ของทีม
- **Supervisor:** สร้างทีมและจัดการสมาชิก (นักศึกษาอยู่ได้ทีมเดียว), สร้าง milestone ให้ทีมเดียวหรือหลายทีม, แก้ milestone และเลื่อน deadline ออกไป (เลื่อนเข้าไม่ได้), ให้ feedback ราย version, บันทึกและ release คะแนน, ดู progress board, summary report และรายการ submission ที่กรองตามทีม/milestone/สถานะ
- สถานะของงาน (Not submitted, Overdue, Submitted, Submitted late, Reviewed) คำนวณจากข้อมูลจริงทุกครั้ง; สิทธิ์ตาม role และขอบเขตทีมบังคับที่ backend

Release ล่าสุด: ดู [Releases](https://github.com/ILoveSiesta/Course-Project-Management-System/releases) (footer ของทุกหน้าแสดง version เช่น `CPMS v1.0.0`) · Demo บน GCP: https://cpms-6pjdhtz32a-as.a.run.app

- Requirements: [docs/srs.md](docs/srs.md)
- Features / traceability: [docs/features.md](docs/features.md), [docs/traceability.md](docs/traceability.md)
- Change and defect register: [docs/change-register.md](docs/change-register.md)
- Design: [docs/system-sds.md](docs/system-sds.md)
- Sprint plan & contracts: [docs/sprints/](docs/sprints/)

## Tech stack

| Layer | Technology |
|---|---|
| Client | React 18, Vite, TypeScript, React Router |
| Server | Node.js, Express, TypeScript |
| Database | PostgreSQL 16, Prisma ORM |
| Tests | Vitest + Supertest (server), Vitest + Testing Library (client), Playwright (E2E) |

## Project structure

```
client/          React UI (src/, tests/)
server/          Express API (src/, prisma/, tests/)
e2e/             Playwright end-to-end tests
docs/            SRS, features, traceability, SDS, sprint contracts, labs
.github/         Issue and PR templates
Dockerfile          Production image (API + built client, one container)
docker-compose.yml  PostgreSQL for development; full app stack (db, migrate, app)
```

## Prerequisites

- Node.js 20+ (ทดสอบกับ v24)
- Docker Desktop (สำหรับ PostgreSQL)
- Git

## Local setup

1. ติดตั้ง dependencies
   ```bash
   npm install
   npm install --prefix server
   npm install --prefix client
   npx playwright install chromium
   ```
2. สร้างไฟล์ environment (ห้าม commit `.env`) แล้วตั้งค่าของตัวเอง — ต้องมี `SEED_DEMO_PASSWORD` (seed ไม่ยอมรันถ้าไม่มี)
   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```
3. เปิดฐานข้อมูล
   ```bash
   npm run db:up
   ```
4. Migrate และ seed ข้อมูลตัวอย่าง (apply migration ทั้งหมดใน `server/prisma/migrations/` แล้วสร้างบัญชี ทีม และ supervisor assignment ตามตารางใน `docs/system-sds.md` §2.4; seed รันซ้ำได้และไม่เขียนทับสมาชิกทีมที่ supervisor แก้ผ่านหน้าเว็บ — ถ้าต้องการคืนข้อมูล demo เดิมใช้ `npx prisma migrate reset` ใน `server/`)
   ```bash
   npm run prisma:migrate --prefix server
   npm run prisma:seed --prefix server
   ```
5. รันระบบ (สองเทอร์มินัล)
   ```bash
   npm run dev --prefix server   # http://localhost:3000/api/health
   npm run dev --prefix client   # http://localhost:5173
   ```

## Build and test

```bash
npm run build      # type-check server, build client
npm test           # server + client unit/API tests
npm run test:e2e   # Playwright (รันกับฐานข้อมูล dev ที่ migrate และ seed แล้วในข้อ 4; starts server and client automatically)
npm run test:perf --prefix server               # NFR-10: p95 ของ 4 endpoint บนข้อมูล 20 ทีม × 10 milestone × 3 version (ฐานข้อมูล cpms_test)
python -m unittest discover -s deploy/tests -p "test_*.py"   # tests ของสคริปต์ deploy (ไม่ต้องใช้ GCP)
```

- server tests และ `test:perf` ใช้ฐานข้อมูลแยก `cpms_test` (สร้างใหม่จาก migration ทุกครั้งที่รัน) ไม่แตะฐานข้อมูล dev
- E2E บางชุดสร้างข้อมูล (milestone/ทีม) ในฐานข้อมูล dev ที่ใช้รัน; ถ้าต้องการข้อมูล demo เดิมใช้ `npx prisma migrate reset` ใน `server/`
- `test:e2e` ใช้ server ที่เปิดอยู่แล้วที่ port 3000/5173 ถ้ามี (ปิดแอปอื่นที่ใช้ port นั้นก่อน)

## Run with Docker

ใช้ image เดียวกับที่ deploy บน Cloud Run (ปิด `npm run dev --prefix server` ก่อน เพราะใช้ port 3000)

```bash
docker compose up --build -d   # db + migrate (รันครั้งเดียว) + app ที่ http://localhost:3000
docker compose down            # ข้อมูลยังอยู่ใน volume cpms-db-data
```

รายละเอียด environment variables, คำสั่ง และการ deploy บน GCP: [docs/labs/lab-05/deployment.md](docs/labs/lab-05/deployment.md)

## Git workflow

1. สร้าง Issue ที่ผูกกับ feature/contract
2. แตก branch `feature/F-XX-short-name` (หรือ `fix/...`) จาก sprint staging branch (`sprint-1`, `sprint-2`, `sprint-3`)
3. Commit ตามลำดับนี้ใน branch (เป็นหลักฐาน TDD):
   1. `docs(F-XX): contract` — contract ใน `docs/sprints/sprint-N/` (ใช้ `_contract-template.md`)
   2. `test(F-XX): ...` — test ของพฤติกรรมที่ต้องการ ซึ่งยัง fail (red)
   3. `feat(F-XX): ...` — implement จน test ผ่าน (green) แล้วอัปเดต docs/traceability
4. เปิด PR เข้า sprint staging — เพื่อนในทีมรีวิว (ห้าม approve PR ตัวเอง)
5. รวม feature แล้วรัน integration/acceptance checks บน staging
6. เปิด release PR จาก staging → `main` แล้ว tag (`v0.1.0`, ..., `v0.3.0`, `v1.0.0`, `v1.0.1`); merge เข้า `main` = deploy อัตโนมัติ (Deploy demo)

## Demo accounts

สร้างจาก seed script ในเครื่อง (ข้อมูลสังเคราะห์เท่านั้น) — ดู `server/prisma/seed.ts`
รายชื่อทีมและบัญชีอยู่ใน `docs/system-sds.md` หัวข้อ 2.4 ส่วนรหัสผ่านกำหนดผ่าน `SEED_DEMO_PASSWORD` ใน `server/.env` (ไม่ commit)
