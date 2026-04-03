"""
ARIR Advance Ruling System — Full Integration Test Suite
Covers Phase 1–4 (S01–S20)
Run: python3 tests/run_tests.py
"""

import json
import sys
import time
import urllib.request as ur
import urllib.error as ue
from typing import Any

BASE = "http://localhost:3000/api/v1"
PASS = "\033[92m✓\033[0m"
FAIL = "\033[91m✗\033[0m"
SKIP = "\033[93m~\033[0m"
BOLD = "\033[1m"
RESET = "\033[0m"

results = {"passed": 0, "failed": 0, "skipped": 0}
tokens: dict[str, str] = {}
ids: dict[str, str] = {}

def _req(method: str, path: str, body: Any = None, token: str | None = None) -> tuple[bool, Any, int]:
    url = BASE + path
    data = json.dumps(body).encode() if body is not None else None
    req = ur.Request(url, data=data, method=method)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    try:
        resp = ur.urlopen(req)
        return True, json.loads(resp.read()), resp.status
    except ue.HTTPError as e:
        try:
            return False, json.loads(e.read().decode()), e.code
        except Exception:
            return False, {"message": str(e)}, e.code
    except Exception as e:
        return False, {"message": str(e)}, 0

def test(label: str, ok_expected: bool, ok_actual: bool, data: Any, status_code: int,
         checks: dict[str, Any] | None = None) -> bool:
    passed = ok_actual == ok_expected
    if passed and checks:
        for key_path, expected_val in checks.items():
            keys = key_path.split(".")
            val = data
            try:
                for k in keys:
                    val = val[k] if isinstance(val, dict) else val[int(k)]
                if callable(expected_val):
                    passed = passed and expected_val(val)
                else:
                    passed = passed and (val == expected_val)
            except Exception:
                passed = False
                break
    icon = PASS if passed else FAIL
    status_str = f"[HTTP {status_code}]"
    print(f"  {icon} {label} {status_str}")
    if not passed:
        print(f"       Expected ok={ok_expected}, got ok={ok_actual}")
        if checks:
            print(f"       Response: {json.dumps(data, indent=2)[:300]}")
        results["failed"] += 1
    else:
        results["passed"] += 1
    return passed

def section(title: str):
    print(f"\n{BOLD}{'═'*60}{RESET}")
    print(f"{BOLD} {title}{RESET}")
    print(f"{BOLD}{'═'*60}{RESET}")

# ─────────────────────────────────────────────────────────
# PHASE 1 — Auth & Registration (S01–S05)
# ─────────────────────────────────────────────────────────
section("PHASE 1 — Auth & Registration (S01–S05)")

# T01-T05: Sign in all roles
for user_id, pwd, role_code, key in [
    ("superadmin", "Admin@1234", "R001", "admin"),
    ("admin1",     "Test@1234",  "R002", "staff"),
    ("receiver1",  "Test@1234",  "R003", "receiver"),
    ("approver1",  "Test@1234",  "R004", "approver"),
    ("applicant1", "Test@1234",  "R005", "applicant"),
]:
    ok, data, code = _req("POST", "/auth/signin", {"user_id": user_id, "password": pwd})
    if ok and data.get("data", {}).get("access_token"):
        tokens[key] = data["data"]["access_token"]
    test(f"Sign in {user_id} ({role_code})", True, ok, data, code,
         {"data.access_token": lambda v: len(v) > 10,
          "data.role_code": role_code})

# T06: Sign in — wrong password
ok, data, code = _req("POST", "/auth/signin", {"user_id": "applicant1", "password": "wrong"})
test("Sign in — wrong password (should fail)", False, ok, data, code)

# T07: Sign in — unknown user
ok, data, code = _req("POST", "/auth/signin", {"user_id": "ghost", "password": "Test@1234"})
test("Sign in — unknown user (should fail)", False, ok, data, code)

# T08: Token refresh
ok, data, code = _req("POST", "/auth/signin", {"user_id": "applicant1", "password": "Test@1234"})
refresh_tok = data.get("data", {}).get("refresh_token", "")
if refresh_tok:
    ok2, data2, code2 = _req("POST", "/auth/refresh", {"refresh_token": refresh_tok})
    test("Token refresh", True, ok2, data2, code2,
         {"data.access_token": lambda v: len(v) > 10})
else:
    print(f"  {SKIP} Token refresh (no refresh token in response)")
    results["skipped"] += 1

# ─────────────────────────────────────────────────────────
# PHASE 2 — Applications CRUD (S06–S10)
# ─────────────────────────────────────────────────────────
section("PHASE 2 — Applications CRUD (S06–S10)")

# T09: Create application
ok, data, code = _req("POST", "/applications", {
    "applicantType": "Company",
    "contactPersonName": "Test User",
    "designation": "Director",
    "companyName": "Test Co Ltd",
    "firmCompanyPersonAddress": "123 Test Street, Dhaka",
    "mobile": "01700000001",
    "productName": "Plastic Container",
    "productUsage": "Food storage",
    "importExport": "Import",
    "customsStation": "Chittagong Port",
}, token=tokens.get("applicant"))
test("Create application", True, ok, data, code,
     {"data.id": lambda v: len(v) > 5})
if ok and data.get("data", {}).get("id"):
    ids["draft"] = data["data"]["id"]

# T10: Create without auth (should fail)
ok, data, code = _req("POST", "/applications", {"applicantType": "Individual"})
test("Create application — no auth (should fail)", False, ok, data, code)

# T11: Get application by ID
if ids.get("draft"):
    ok, data, code = _req("GET", f"/applications/{ids['draft']}", token=tokens.get("applicant"))
    test("Get application by ID", True, ok, data, code,
         {"data.id": ids["draft"]})

# T12: List applications (applicant sees own)
ok, data, code = _req("GET", "/applications", token=tokens.get("applicant"))
test("List applications (applicant)", True, ok, data, code,
     {"data.applications": lambda v: isinstance(v, list)})

# T13: List — role isolation (receiver sees nothing for applicant endpoint? Actually receiver uses different endpoint)
ok, data, code = _req("GET", "/applications", token=tokens.get("receiver"))
test("List applications (receiver) — allowed", True, ok, data, code)

# T14: Update application
if ids.get("draft"):
    ok, data, code = _req("PATCH", f"/applications/{ids['draft']}", {
        "productName": "Updated Plastic Container",
        "productBrandModelNo": "Brand X",
    }, token=tokens.get("applicant"))
    test("Update application (Draft)", True, ok, data, code)

# T15: Submit application
if ids.get("draft"):
    ok, data, code = _req("POST", f"/applications/{ids['draft']}/submit", token=tokens.get("applicant"))
    test("Submit application (Draft → Submitted)", True, ok, data, code,
         {"data.status": "Submitted"})
    if ok:
        ids["submitted"] = ids["draft"]

# T16: Submit guard — already submitted
if ids.get("submitted"):
    ok, data, code = _req("POST", f"/applications/{ids['submitted']}/submit", token=tokens.get("applicant"))
    test("Submit guard — already Submitted (should fail)", False, ok, data, code)

# T17: Withdraw
ok_c, data_c, code_c = _req("POST", "/applications", {
    "applicantType": "Individual",
    "contactPersonName": "Withdraw Test",
    "productName": "Item to withdraw",
    "importExport": "Export",
}, token=tokens.get("applicant"))
if ok_c:
    wid = data_c["data"]["id"]
    _req("POST", f"/applications/{wid}/submit", token=tokens.get("applicant"))
    ok2, data2, code2 = _req("POST", f"/applications/{wid}/withdraw", token=tokens.get("applicant"))
    test("Withdraw application (Submitted → Withdrawn)", True, ok2, data2, code2)

# T18: Request review (APPROVED app needed — find or skip)
# We'll test this after approval flow

# ─────────────────────────────────────────────────────────
# PHASE 3 — Receiver Queue (S11–S15)
# ─────────────────────────────────────────────────────────
section("PHASE 3 — Receiver Queue (S11–S15)")

# T19: Receiver queue — new submissions
ok, data, code = _req("GET", "/receiver/queue?queue=new", token=tokens.get("receiver"))
test("Receiver queue — new submissions", True, ok, data, code,
     {"data.applications": lambda v: isinstance(v, list),
      "data.pagination": lambda v: "total" in v})

# T20: Receiver queue — search
ok, data, code = _req("GET", "/receiver/queue?queue=all&search=plastic", token=tokens.get("receiver"))
test("Receiver queue — search filter", True, ok, data, code)

# T21: Receiver queue — role guard (applicant should fail)
ok, data, code = _req("GET", "/receiver/queue?queue=new", token=tokens.get("applicant"))
test("Receiver queue — role guard (applicant, should fail)", False, ok, data, code)

# T22: Accept application
if ids.get("submitted"):
    ok, data, code = _req("POST", f"/applications/{ids['submitted']}/accept", token=tokens.get("receiver"))
    test("Accept application (Submitted → ACCEPTED)", True, ok, data, code)
    if ok:
        ids["accepted"] = ids["submitted"]

# T23: Accept guard — wrong status
if ids.get("accepted"):
    ok, data, code = _req("POST", f"/applications/{ids['accepted']}/accept", token=tokens.get("receiver"))
    test("Accept guard — already ACCEPTED (should fail)", False, ok, data, code)

# T24: Request documents
if ids.get("accepted"):
    ok, data, code = _req("POST", f"/applications/{ids['accepted']}/request-documents", {
        "remarks": "Please provide the original purchase invoice and product catalog."
    }, token=tokens.get("receiver"))
    test("Request documents (ACCEPTED → DOCUMENT_REQUIRED)", True, ok, data, code)
    if ok:
        ids["doc_required"] = ids["accepted"]

# T25: Resubmit (applicant)
if ids.get("doc_required"):
    ok, data, code = _req("POST", f"/applications/{ids['doc_required']}/resubmit", token=tokens.get("applicant"))
    test("Resubmit documents (DOCUMENT_REQUIRED → RECEIVED_DOCUMENTS)", True, ok, data, code)
    if ok:
        ids["received_docs"] = ids["doc_required"]

# T26: Send for approval
if ids.get("received_docs"):
    ok, data, code = _req("POST", f"/applications/{ids['received_docs']}/send-for-approval", token=tokens.get("receiver"))
    test("Send for approval (RECEIVED_DOCUMENTS → FOR_APPROVAL)", True, ok, data, code)
    if ok:
        ids["for_approval"] = ids["received_docs"]

# T27: Request review documents path (create a separate app for review)
ok_r, data_r, _ = _req("POST", "/applications", {
    "applicantType": "Company",
    "contactPersonName": "Review Test",
    "productName": "Review Product",
    "importExport": "Import",
}, token=tokens.get("applicant"))
if ok_r:
    rid = data_r["data"]["id"]
    _req("POST", f"/applications/{rid}/submit", token=tokens.get("applicant"))
    _req("POST", f"/applications/{rid}/accept", token=tokens.get("receiver"))
    _req("POST", f"/applications/{rid}/send-for-approval", token=tokens.get("receiver"))
    ids["for_approval_2"] = rid

# T28: Activity log
ok, data, code = _req("GET", "/receiver/activity?page=1&limit=10", token=tokens.get("receiver"))
test("Receiver activity log", True, ok, data, code)

# ─────────────────────────────────────────────────────────
# PHASE 4 — Approver Core (S16–S20)
# ─────────────────────────────────────────────────────────
section("PHASE 4 — Approver Core (S16–S20)")

# T29: Approver queue — pending
ok, data, code = _req("GET", "/approver/queue?queue=pending", token=tokens.get("approver"))
test("Approver queue — pending", True, ok, data, code,
     {"data.applications": lambda v: isinstance(v, list),
      "data.pagination": lambda v: "total" in v})

# T30: Approver queue — all
ok, data, code = _req("GET", "/approver/queue?queue=all", token=tokens.get("approver"))
test("Approver queue — all tab", True, ok, data, code)

# T31: Approver queue — role guard (receiver, should fail)
ok, data, code = _req("GET", "/approver/queue?queue=pending", token=tokens.get("receiver"))
test("Approver queue — role guard (receiver, should fail)", False, ok, data, code)

# T32: Approve application
if ids.get("for_approval"):
    import time as _t
    ruling_no = f"RUL-{int(_t.time())}"
    ok, data, code = _req("POST", f"/applications/{ids['for_approval']}/approve", {
        "rulingNo": ruling_no,
        "hsCode": "3923.10.00",
        "decisionText": "Product classified under HS 3923.10.00 — plastic containers.",
        "conditions": "Ruling valid for 3 years from issue date.",
    }, token=tokens.get("approver"))
    test("Approve application (FOR_APPROVAL → APPROVED)", True, ok, data, code)
    if ok:
        ids["approved"] = ids["for_approval"]
        ids["ruling_no"] = ruling_no

# T33: Approve guard — duplicate ruling no
if ids.get("for_approval_2") and ids.get("ruling_no"):
    ok, data, code = _req("POST", f"/applications/{ids['for_approval_2']}/approve", {
        "rulingNo": ids["ruling_no"],
    }, token=tokens.get("approver"))
    test("Approve guard — duplicate ruling no (should fail)", False, ok, data, code)

# T34: Approve guard — missing rulingNo
if ids.get("for_approval_2"):
    ok, data, code = _req("POST", f"/applications/{ids['for_approval_2']}/approve", {},
                          token=tokens.get("approver"))
    test("Approve guard — missing rulingNo (should fail)", False, ok, data, code)

# T35: Reject application — need a FOR_APPROVAL app; use for_approval_2
if ids.get("for_approval_2"):
    ok, data, code = _req("POST", f"/applications/{ids['for_approval_2']}/reject", {
        "cause": "Product description is insufficient to determine correct HS classification.",
    }, token=tokens.get("approver"))
    test("Reject application (FOR_APPROVAL → REJECTED)", True, ok, data, code)
    if ok:
        ids["rejected"] = ids["for_approval_2"]

# T36: Reject guard — cause too short
# Need fresh FOR_APPROVAL — create one
ok_n, data_n, _ = _req("POST", "/applications", {
    "applicantType": "Individual",
    "contactPersonName": "Pending Test",
    "productName": "Pending Item",
    "importExport": "Import",
}, token=tokens.get("applicant"))
if ok_n:
    nid = data_n["data"]["id"]
    _req("POST", f"/applications/{nid}/submit", token=tokens.get("applicant"))
    _req("POST", f"/applications/{nid}/accept", token=tokens.get("receiver"))
    _req("POST", f"/applications/{nid}/send-for-approval", token=tokens.get("receiver"))
    ids["for_approval_3"] = nid

    ok, data, code = _req("POST", f"/applications/{nid}/reject", {"cause": "Short"},
                          token=tokens.get("approver"))
    test("Reject guard — cause too short (should fail)", False, ok, data, code)

# T37: Pending — request additional documents
if ids.get("for_approval_3"):
    ok, data, code = _req("POST", f"/applications/{ids['for_approval_3']}/pending", {
        "remarks": "Provide the original Import Permit and customs entry declaration.",
    }, token=tokens.get("approver"))
    test("Pending — request additional docs (FOR_APPROVAL → PENDING)", True, ok, data, code)
    if ok:
        ids["pending"] = ids["for_approval_3"]

# T38: Pending guard — remarks too short
if ids.get("for_approval_3"):
    ok, data, code = _req("POST", f"/applications/{ids['for_approval_3']}/pending", {
        "remarks": "short",
    }, token=tokens.get("approver"))
    test("Pending guard — remarks too short (should fail)", False, ok, data, code)

# T39: Submit pending documents (applicant)
if ids.get("pending"):
    ok, data, code = _req("POST", f"/applications/{ids['pending']}/submit-pending-documents",
                          token=tokens.get("applicant"))
    test("Submit pending docs (PENDING → FOR_APPROVAL)", True, ok, data, code)
    if ok:
        ids["back_to_approval"] = ids["pending"]

# T40: Submit pending docs — wrong role (approver, should fail)
if ids.get("for_approval_3"):
    # First set it back to pending
    ok_p, _, _ = _req("POST", f"/applications/{ids['for_approval_3']}/pending", {
        "remarks": "Need original Import Permit and entry declaration again.",
    }, token=tokens.get("approver"))
    if ok_p:
        ok, data, code = _req("POST", f"/applications/{ids['for_approval_3']}/submit-pending-documents",
                              token=tokens.get("approver"))
        test("Submit pending docs — wrong role R004 (should fail)", False, ok, data, code)

# T41: Schedule hearing
# Need fresh FOR_APPROVAL
ok_h, data_h, _ = _req("POST", "/applications", {
    "applicantType": "Company",
    "contactPersonName": "Hearing Test",
    "productName": "Hearing Product",
    "importExport": "Export",
}, token=tokens.get("applicant"))
if ok_h:
    hid = data_h["data"]["id"]
    _req("POST", f"/applications/{hid}/submit", token=tokens.get("applicant"))
    _req("POST", f"/applications/{hid}/accept", token=tokens.get("receiver"))
    _req("POST", f"/applications/{hid}/send-for-approval", token=tokens.get("receiver"))
    ids["for_hearing"] = hid

    ok, data, code = _req("POST", f"/applications/{hid}/schedule-hearing", {
        "scheduledDate": "2026-06-15T10:00:00.000Z",
        "venue": "ARIR Conference Room, 3rd Floor, NBR HQ",
        "note": "Please bring all original documents.",
    }, token=tokens.get("approver"))
    test("Schedule hearing (FOR_APPROVAL → HEARING)", True, ok, data, code,
         {"data.hearingId": lambda v: len(v) > 5})
    if ok:
        ids["hearing"] = hid

# T42: Schedule hearing guard — missing venue
if ids.get("for_approval_3"):
    # put it back to FOR_APPROVAL first via submit-pending-docs
    _req("POST", f"/applications/{ids['for_approval_3']}/submit-pending-documents",
         token=tokens.get("applicant"))
    ok, data, code = _req("POST", f"/applications/{ids['for_approval_3']}/schedule-hearing", {
        "scheduledDate": "2026-06-15T10:00:00.000Z",
    }, token=tokens.get("approver"))
    test("Schedule hearing guard — missing venue (should fail)", False, ok, data, code)

# T43: Complete hearing
if ids.get("hearing"):
    ok, data, code = _req("POST", f"/applications/{ids['hearing']}/complete-hearing",
                          token=tokens.get("approver"))
    test("Complete hearing (sets hearingCompletedOn)", True, ok, data, code)

# T44: Approve after hearing (HEARING → APPROVED)
if ids.get("hearing"):
    import time as _t2
    rn2 = f"RUL-H-{int(_t2.time())}"
    ok, data, code = _req("POST", f"/applications/{ids['hearing']}/approve", {
        "rulingNo": rn2,
        "decisionText": "Ruling issued after hearing — HS 8471.30.00.",
    }, token=tokens.get("approver"))
    test("Approve after hearing (HEARING → APPROVED)", True, ok, data, code)

# T45: Review flow — applicant requests review on APPROVED app
if ids.get("approved"):
    ok, data, code = _req("POST", f"/applications/{ids['approved']}/review", {
        "cause": "The HS code classification in the ruling does not match the actual product specifications.",
    }, token=tokens.get("applicant"))
    test("Request review (APPROVED → REVIEW)", True, ok, data, code)

# T46: Approver queue — approved tab
ok, data, code = _req("GET", "/approver/queue?queue=approved", token=tokens.get("approver"))
test("Approver queue — approved tab", True, ok, data, code)

# ─────────────────────────────────────────────────────────
# SUMMARY
# ─────────────────────────────────────────────────────────
total = results["passed"] + results["failed"] + results["skipped"]
print(f"\n{'═'*60}")
print(f"{BOLD} RESULTS: {results['passed']} passed  |  {results['failed']} failed  |  {results['skipped']} skipped  |  {total} total{RESET}")
print(f"{'═'*60}")
if results["failed"] > 0:
    print(f"\n{BOLD}App IDs collected:{RESET}")
    for k, v in ids.items():
        print(f"  {k}: {v}")
    sys.exit(1)
else:
    print(f"\n{PASS} All tests passed!")
    sys.exit(0)
