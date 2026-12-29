# Lapor GO Executive Dashboard API

Notes for the executive dashboard team. Written on December 29, 2026; currently live in production (`nawasara/aspirations` v0.9.26).

This document responds to the *Executive Dashboard API Proposal* (draft dated December 28, 2026). The response structure follows that proposal, with several definitions adjusted so the numbers match the SLA rules already running in the Lapor GO panel. The differences are summarized in [section 7](#7-differences-from-the-proposal).

| Page | Endpoint |
|---|---|
| Dashboard and Delay Focus | `GET /api/v1/staff/aspirations/dashboard/overview` |
| Monthly Report | `GET /api/v1/staff/aspirations/dashboard/monthly` |
| Yearly Report | `GET /api/v1/staff/aspirations/dashboard/yearly` |

All three are read-only.

---

## 1. Authentication

Same as Panel GO: **employee JWT** from Keycloak Kisara (`asn-productions` realm).

```
Authorization: Bearer <employee-jwt>
Accept: application/json
```

There is no special dashboard token and no new "executive" role. What determines the contents of the response is the caller's role:

| Caller | What is visible |
|---|---|
| Cross-agency (PD) roles: `admin-kabupaten`, `pengawas-sla`, `inspektorat` | All agencies (PD) |
| Agency (PD) staff (`lapor-opd-admin`, `lapor-opd-kabid`, operator) | Only their own agency (PD) |

So leadership accounts viewing the dashboard need one of the cross-agency roles. Agency staff accessing the same endpoint will not see other agencies; the numbers are automatically scoped to their own agency.

| Code | Meaning |
|---|---|
| `200` | Success. Payload is inside `data` |
| `401` | Token is missing or expired |
| `403` | Employee is not yet registered as staff in Nawasara |
| `422` | `days`, `month`, or `year` is invalid. Details are in `errors` |

Example:

```bash
curl "https://nawasara.ponorogo.go.id/api/v1/staff/aspirations/dashboard/overview?days=15" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Accept: application/json"
```

---

## 2. Statuses

The API returns database values. Display labels are handled by the dashboard.

| Value | Suggested Label | Description |
|---|---|---|
| `submitted` | Pending Forwarding | Not yet forwarded to an agency (PD): flagged by the filter, or its category does not yet have an assigned agency. The SLA clock keeps running |
| `dispatched` | Incoming Report | Already at the agency (PD), not yet handled |
| `in_progress` | In Progress | |
| `awaiting_verification` | Awaiting Verification | The agency (PD) has submitted a resolution, Division Head (Kabid) has not yet verified it |
| `resolved` | Resolved | |
| `rejected` | Rejected | Not a valid complaint (spam, wrong address). Excluded from backlog |

`by_status` in all responses includes the four open statuses: `submitted`, `dispatched`, `in_progress`, `awaiting_verification`.

⚠️ Do not merge `submitted` into "Incoming Report". Those reports have not reached any agency yet, so the backlog sits on the regency admin's desk, not the agency's.

---

## 3. Metric definitions

| Term | Meaning |
|---|---|
| Unresolved (`unresolved`) | Status is one of the four open statuses |
| Late response (open) | Not yet responded to and `response_due_at` has passed |
| Late resolution (open) | Resolution not yet submitted by the agency (PD) and `sla_due_at` has passed |
| Late (`late`) | **Open** report that is late to respond or late to resolve |
| Resolved late (`resolved_late`) | Resolved report whose resolution was submitted by the agency (PD) after `sla_due_at` |
| Days late (`days_late`) | Time since the missed deadline, rounded up. One hour past = 1 day |
| Received in period | Counted by `received_at` |
| Resolved in period | Status is `resolved` and `verified_at` falls within the period |
| Resolution rate (`resolution_rate`) | Of the reports received in the period, **excluding rejected ones**, what percentage are now resolved |
| On-time percentage (`on_time_pct`) | Of the reports resolved in the period, what percentage had their resolution submitted before `sla_due_at` |
| Response time | `first_responded_at` minus `received_at`, in hours |
| Resolution time | Time the agency (PD) submitted the resolution minus `received_at`, in hours |
| Verification time | `verified_at` minus time the agency (PD) submitted the resolution, in hours |
| Late response (`late_response`) | Responded after the deadline, or not yet responded even though the deadline has passed |
| Rating (`rating`) | Average citizen rating (1 to 5) on reports **resolved** in the period |

General rules:

- Days, months, and years follow **WIB (UTC+7)**. Timestamps are returned in ISO 8601 with `+07:00`.
- Percentages range from 0 to 100 as integers.
- Averages are rounded to one decimal place.
- Averages or percentages without data return `null`, not `0`. Display them as "-" or "no data yet", not as zero.
- Per-agency (PD) figures use the **report's current agency**. Reports transferred between agencies are counted under the destination agency, and their SLA clock does not reset upon transfer.
- Reports without an assigned agency appear as a row with `opd_id: null` and name `"Belum diteruskan ke PD"` ("Not yet forwarded to PD").
- `name` can be `null` if its parent record (agency/PD, category, village) no longer exists.

---

## 4. `GET /dashboard/overview`

Page 1: current backlog.

| Parameter | Description | Default |
|---|---|---|
| `days` | Daily trend length, 1 to 90 | 15 |

`days` only limits `daily` and `category_trend`. Backlog and delay figures always cover **all** open reports regardless of age: a report overdue since last month is still overdue today.

```json
{
  "data": {
    "generated_at": "2026-12-29T09:00:00+07:00",
    "days": 15,
    "summary": {
      "unresolved": 46,
      "late": 29,
      "late_by_kind": { "response": 3, "resolution": 26 },
      "by_status": { "submitted": 2, "dispatched": 29, "in_progress": 1, "awaiting_verification": 14 },
      "late_by_age": { "d1_7": 8, "d8_30": 17, "over_30": 4 }
    },
    "daily": [
      { "date": "2026-12-15", "received": 3 },
      { "date": "2026-12-29", "received": 4 }
    ],
    "category_trend": [
      { "date": "2026-12-29", "category_id": "uuid", "name": "Penerangan Jalan", "total": 2 }
    ],
    "unresolved_by_opd": [
      {
        "opd_id": 14,
        "name": "Dinas Pekerjaan Umum dan Penataan Ruang",
        "unresolved": 20,
        "late": 12,
        "max_days_late": 34,
        "late_by_kind": { "response": 1, "resolution": 11 },
        "by_status": { "submitted": 0, "dispatched": 12, "in_progress": 1, "awaiting_verification": 7 },
        "late_by_age": { "d1_7": 4, "d8_30": 6, "over_30": 2 }
      },
      {
        "opd_id": null,
        "name": "Belum diteruskan ke PD",
        "unresolved": 2,
        "late": 1,
        "max_days_late": 3,
        "late_by_kind": { "response": 1, "resolution": 0 },
        "by_status": { "submitted": 2, "dispatched": 0, "in_progress": 0, "awaiting_verification": 0 },
        "late_by_age": { "d1_7": 1, "d8_30": 0, "over_30": 0 }
      }
    ],
    "unresolved_by_category": [
      {
        "category_id": "uuid",
        "name": "Jalan & Jembatan",
        "unresolved": 9,
        "late": 4,
        "max_days_late": 21,
        "late_by_kind": { "response": 0, "resolution": 4 },
        "by_status": { "submitted": 0, "dispatched": 6, "in_progress": 0, "awaiting_verification": 3 },
        "late_by_age": { "d1_7": 1, "d8_30": 3, "over_30": 0 }
      }
    ],
    "oldest_late": [
      {
        "code": "LB-2026-11-0012",
        "opd_id": 19,
        "opd_name": "Agency Name",
        "category": "Pemerintahan",
        "village": "Mangkujayan",
        "status": "dispatched",
        "late_kind": "resolution",
        "due_at": "2026-12-03T14:30:55+07:00",
        "days_late": 26
      }
    ]
  }
}
```

Notes:

- `daily` always contains `days` rows, including days with no reports (`received: 0`), sorted from oldest to today.
- `category_trend` only includes date-and-category pairs that have reports.
- `unresolved_by_opd` and `unresolved_by_category` are sorted by the highest backlog (`unresolved`). For delay charts, sort by `late` on the client side.
- `oldest_late` contains the 10 reports with the largest `days_late`. `late_kind` indicates which deadline was missed, and `due_at` is that deadline. If both are missed, `resolution` is reported.
- `late_by_age`: `d1_7` = 1 to 7 days, `d8_30` = 8 to 30 days, `over_30` = more than 30 days.

---

## 5. `GET /dashboard/monthly`

Monthly Report.

| Parameter | Description | Default |
|---|---|---|
| `month` | `YYYY-MM` | Current month (WIB) |

```json
{
  "data": {
    "month": "2026-12",
    "summary": {
      "current": {
        "received": 39,
        "rejected": 1,
        "resolved": 11,
        "resolution_rate": 26,
        "resolved_late": 5,
        "on_time_pct": 55,
        "late_response": 4,
        "avg_response_hours": 6.2,
        "avg_resolution_hours": 96.4,
        "avg_verification_hours": 20.1,
        "rating": 4.1
      },
      "previous": { "...": "same shape as current, for the previous month" }
    },
    "daily": [
      { "date": "2026-12-01", "received": 2, "resolved": 0 }
    ],
    "sla": {
      "resolved_on_time": 6,
      "resolved_late": 5,
      "open_within_sla": 10,
      "open_late": 17
    },
    "opd": [
      {
        "opd_id": 14,
        "name": "Agency Name",
        "received": 12,
        "rejected": 0,
        "resolved": 4,
        "resolution_rate": 33,
        "resolved_late": 1,
        "on_time_pct": 75,
        "late_response": 1,
        "avg_response_hours": 5.0,
        "avg_resolution_hours": 88.2,
        "avg_verification_hours": 18.5,
        "rating": 4.3
      }
    ],
    "categories": [
      { "category_id": "uuid", "name": "Sosial", "current": 12, "previous": 9 }
    ],
    "villages": [
      { "village_id": 251, "name": "Tonatan", "total": 5 }
    ]
  }
}
```

Notes:

- `received` and `resolved` are counted by different dates. A report received in November and resolved in December is counted in November's `received` and December's `resolved`. Therefore, `resolved` can be greater than `received`.
- `daily` contains one row for every day in that month.
- `sla`: the first two numbers are from reports **resolved** this month; the last two are from reports **received** this month that are still open, reflecting their current state.
- `opd` is sorted by the highest `received`, and includes agencies that either received OR resolved reports that month.
- `categories` is sorted by the highest `current`. `villages` only includes reports whose village is known.

---

## 6. `GET /dashboard/yearly`

Yearly Report.

| Parameter | Description | Default |
|---|---|---|
| `year` | `YYYY`, 2020 to 2100 | Current year (WIB) |

```json
{
  "data": {
    "year": 2026,
    "summary": {
      "current": { "...": "same shape as monthly.summary.current" },
      "previous": { "...": "previous year" }
    },
    "months": [
      {
        "month": "2026-01",
        "received": 0,
        "rejected": 0,
        "resolved": 0,
        "resolution_rate": null,
        "resolved_late": 0,
        "on_time_pct": null,
        "late_response": 0,
        "avg_response_hours": null,
        "avg_resolution_hours": null,
        "avg_verification_hours": null,
        "rating": null
      }
    ],
    "category_by_month": [
      { "category_id": "uuid", "name": "Air & Drainase", "totals": [0, 0, 0, 0, 0, 0, 0, 0, 9, 14, 18, 12] }
    ],
    "opd": [ { "...": "same shape as monthly.opd" } ]
  }
}
```

Notes:

- `months` always has 12 rows, January through December. Months without data contain `0` and `null`.
- `category_by_month[].totals` contains 12 counts of received reports, index 0 = January. Sorted by categories with the highest total.
- Lapor GO only started operating in August 2026, so earlier months and `previous` for 2026 are expectedly empty.

---

## 7. Differences from the proposal

| Proposal | What applies | Reason |
|---|---|---|
| `/api/dashboard/...` | `/api/v1/staff/aspirations/dashboard/...`, payload wrapped in `data` | Follows existing Nawasara API conventions |
| Resolution time and "late" use `verified_at` | Uses when the agency (PD) **submits** the resolution. Verification duration is its own metric (`avg_verification_hours`) | The deadline is the agency's commitment. Using `verified_at`, an agency that finished on time would be flagged late if the verifier was slow |
| `late` means backlog in overview, but also "resolved late" in monthly and yearly reports | `late` is strictly for open reports; those resolved past deadline are in `resolved_late` | One term should not have two meanings |
| Resolution deadline only | Added response deadline (`late_by_kind`, `late_response`) | The Lapor GO panel counts both as late. Without this, dashboard and panel figures would differ |
| Average response ignores unresponded reports | Average remains the same, plus `late_response` | Without `late_response`, an agency that never responds would look fast |
| Four statuses, `submitted` suggested to be merged into "Incoming Report" | Six statuses, `submitted` stands alone, `rejected` counted separately | `submitted` has not reached the agency yet. `rejected` is excluded from the resolution rate denominator |
| Open agency names (no agency/PD table in the dump) | Agency names are returned by the API in `name` / `opd_name` | The agency table resides in the Nawasara Registry module |

The per-agency delay chart example from the proposal still works; just adjust the URL and `data` wrapper:

```js
async function getDashboard(path, token) {
  const res = await fetch(`/api/v1/staff/aspirations/dashboard/${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()).data;
}

const data = await getDashboard('overview?days=15', token);
const rows = [...data.unresolved_by_opd].sort((a, b) => b.late - a.late);
```

---

## 8. For Nawasara developers

- Code: `packages/nawasara-aspirations/src/Services/Dashboard/`. Per-report rules in `ExecutiveMetrics`, period calculations in `PeriodStats`, response assembly in `OverviewReport` and `PeriodReport`, queries in `ExecutiveDashboard`.
- WIB grouping is performed in PHP after loading 13 columns rather than in SQL, so it does not depend on MySQL timezone tables and can be tested without a database. This is inexpensive for thousands of reports per year; move it to SQL or a summary table if it ever reaches hundreds of thousands.
- Indexes on `received_at` and `verified_at` were added for time-range filtering (migration `2026_12_29_100000`).
- Tests: `packages/nawasara-aspirations/tests/ExecutiveDashboardTest.php`.