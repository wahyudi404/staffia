# Staffia

Human resource information system for companies: employee
records, attendance, leave, overtime, monthly payroll with
printable payslips, and reports computed from real data.

![Staffia dashboard](docs/screenshots/dashboard.png)

## Features

- **Dashboard** — present today with a 7-day chart, attendance
  donut, total payroll for the current period, pending leave and
  overtime, employees by department, and the latest activity.
- **Employees & departments** — search, department and status
  filters, pagination, base salary, allowance, and leave balance
  per employee, with CSV export.
- **Attendance** — employee check-in and check-out with late
  detection, admin corrections, and a monthly recap per employee.
- **Leave & time off** — annual leave, excused absence, and sick
  requests with HR approval; approved annual leave reduces the
  employee's balance.
- **Overtime** — employees record overtime, HR approves it, and
  approved hours are paid at the configured hourly rate.
- **Payroll** — monthly periods calculated from base salary,
  allowance, and approved overtime, with manual deductions,
  draft/paid status, recalculation, and printable payslips.
- **Reports** — payroll by department and by month, attendance
  recap, CSV exports, and print.
- **Employee self-service** — employees sign in to a simple home:
  check in and out, attendance history, leave requests, overtime,
  payslips, and profile.
- **Accounts & security** — username and password sign-in. The
  admin creates and deletes accounts, and employees only ever see
  their own data. Permissions are enforced on the server.
- **Dark mode** — light and dark themes, remembered on your device.

## Screenshots

<table>
  <tr>
    <th width="50%">Dashboard</th>
    <th width="50%">Employees</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/dashboard.png" alt="Staffia dashboard" width="100%"></td>
    <td><img src="docs/screenshots/employees.png" alt="Staffia employee list" width="100%"></td>
  </tr>
  <tr>
    <th width="50%">Attendance</th>
    <th width="50%">Leave &amp; Time Off</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/attendance.png" alt="Staffia attendance" width="100%"></td>
    <td><img src="docs/screenshots/leave.png" alt="Staffia leave requests" width="100%"></td>
  </tr>
  <tr>
    <th width="50%">Overtime</th>
    <th width="50%">Payroll</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/overtime.png" alt="Staffia overtime" width="100%"></td>
    <td><img src="docs/screenshots/payroll.png" alt="Staffia payroll" width="100%"></td>
  </tr>
  <tr>
    <th width="50%">Reports</th>
    <th width="50%">Settings</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/reports.png" alt="Staffia reports" width="100%"></td>
    <td><img src="docs/screenshots/settings.png" alt="Staffia company and account settings" width="100%"></td>
  </tr>
  <tr>
    <th width="50%">Sign in</th>
    <th width="50%">Dark mode</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/login.png" alt="Staffia sign-in screen" width="100%"></td>
    <td><img src="docs/screenshots/dashboard-dark.png" alt="Staffia dashboard in dark mode" width="100%"></td>
  </tr>
</table>

## Tech stack

- **Laravel 13** (PHP 8.3) for the backend, auth, and permissions
- **React 19** with **Inertia** for the interface, in one repo
- **Tailwind CSS 4** for styling, **Vite** for the frontend build
- **SQLite** by default for the database

## Run locally

You need PHP 8.2+ with the usual Laravel extensions, Composer, and
Node.js.

```bash
git clone https://github.com/wahyudi404/staffia.git
cd staffia
composer install
npm install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed
npm run build
php artisan serve
```

Open <http://127.0.0.1:8000> and sign in with the seeded admin
account:

- Username: `admin`
- Password: `admin`

Change the admin password in Settings after the first sign in, add
your departments and employees, and create employee accounts there
under Manage Accounts.

For local development with hot reload, run `npm run dev` in a
second terminal instead of `npm run build`.

If the admin password is lost, reset it from the server:

```bash
php artisan staffia:reset-admin-password
```

## Production

Build the frontend and run migrations against your database:

```bash
npm run build
php artisan migrate --seed
```

Set `APP_ENV=production` and `APP_DEBUG=false` in `.env`, and
point your web server at the `public` directory. SQLite works for
a single company; switch `DB_CONNECTION` in `.env` if you prefer
another database. Serve the app over HTTPS in production so
session cookies stay secure.

When deploying behind a domain or proxy, set `APP_URL` and
`ASSET_URL` in `.env` to the public URL, then run
`php artisan config:clear` and restart the app. Otherwise the
page can load blank because the CSS and JavaScript URLs point at
the internal address (for example `127.0.0.1:8000`) that visitors'
browsers cannot reach.

## Environment variables

| Variable        | Required | Description                                  |
| --------------- | -------- | -------------------------------------------- |
| `APP_KEY`       | Yes      | Generated by `php artisan key:generate`.     |
| `APP_URL`       | No       | Public app URL (default localhost:8000).     |
| `ASSET_URL`     | No       | Public asset URL (set behind a proxy).       |
| `APP_TIMEZONE`  | No       | Timezone for attendance dates (default Jakarta). |
| `DB_CONNECTION` | No       | Database driver (default `sqlite`).          |

See [`.env.example`](.env.example). Never commit a real `.env` file.

## Commands

| Command                                | What it does                          |
| -------------------------------------- | ------------------------------------- |
| `php artisan serve`                    | Start the development server          |
| `npm run dev`                          | Frontend dev server with hot reload   |
| `npm run build`                        | Build the frontend for production     |
| `php artisan migrate --seed`           | Create tables and the admin account   |
| `php artisan staffia:reset-admin-password` | Reset the admin password          |
| `php artisan test`                     | Run the test suite                    |

## Project structure

```text
staffia/
├── app/                # controllers, models, console commands
├── database/           # migrations and seeders
├── resources/js/       # React pages (Login, App) via Inertia
├── routes/             # web routes
├── tests/              # feature tests
└── docs/screenshots/   # README screenshots
```

## Testing

```bash
php artisan test
```

The feature tests cover sign-in, role permissions, employee and
department management, check-in and check-out, leave approval and
balance, overtime approval, payroll calculation and deductions,
payslip access, account management and its limits, and CSV export.

## License

[MIT](LICENSE) © Wahyudi
