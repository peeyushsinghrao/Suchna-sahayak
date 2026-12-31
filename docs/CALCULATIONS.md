# Calculation rules

All rules live in `src/domain/` and are covered by tests
in the same folder. Version 2 ports them **unchanged** from version 1
(`public/web-portal.js`, commit `ab06a15`); `legacy-oracle.test-helper.ts` keeps a
verbatim copy of the v1 formulas and the tests compare both on thousands of random
inputs.

> **Verification status: unverified.** These rules come from the author's
> specification and the v1 implementation. They have not been compared with a
> government order or circular. If you have the source document, please open an
> issue with a reference to it.

Changing any rule here changes amounts on payment documents. A change needs: the
source it is based on, updated tests with worked examples, and a note in the pull
request.

## PLP (`plp.ts`)

For each of the 10 indicators:

```
percent = round(prapti / lakshya × 100, 2 decimals)     (0 if either is empty or 0)

amount  = ₹0                      if percent < 31
        = round(percent% × ₹500)  if 31 ≤ percent ≤ 50     (₹155 – ₹250)
        = ₹375                    if 50 < percent ≤ 70
        = ₹500                    if percent > 70
```

```
total amount     = sum of the 10 amounts                     (max ₹5,000)
performance %    = round(total ÷ 5,000 × 100, 2 decimals)
staff payment    = min(round(performance% × base), base)
base by post     = AMO ₹5,000 · ANM ₹2,000 · नर्स/कम्पा ₹2,000 · ASHA ₹1,000
```

Worked example (from `plp.test.ts`): 5 indicators at 100 %, 3 at 60 %, 2 at 40 % →
5×500 + 3×375 + 2×200 = ₹4,025 → 80.5 % → AMO ₹4,025, ANM ₹1,610, ASHA ₹805.

Month records (`plpMonths.ts`): a new month's Table 1 is blank. Staff details (name,
post, bank account, bank name, IFSC, mobile) are copied from the nearest earlier month.
Payments are never copied; they are recalculated from the new month's figures.

Open questions:
- Percentages from 30.01 to 30.99 pay ₹0 (the slab starts at 31, not 30).
- Achievement above 100 % is not capped; it simply falls in the top slab.

## Yoga instructor honorarium (`yoga.ts`)

```
days         = days in the selected month (leap years handled)
general hrs  = clamp(entered, 0, days)
IEC hrs      = female: 0 · male: clamp(entered, 0, 2)
total hrs    = general + IEC
payment      = min(total × ₹250, cap)      cap: male ₹8,000 · female ₹5,000
```

Open question: the v1 product notes say hours are rounded down to whole hours
(`Math.floor`), but the v1 code accepted decimals (e.g. 10.5 h → ₹2,625). v2 keeps
the code's behaviour. Confirm which is correct.

## Staff attendance (`attendance.ts`)

- Period: inclusive From–To range, at most 31 days. A longer range is cut to 31 days.
- Each staff/date cell holds one of 12 fixed options; an empty cell means `उपस्थित`.
- Total CL (previous + current) may never exceed 15; a change that would exceed it is refused.
- `स्वेच्छा से अनुपस्थिति` days are listed by name and date range in the certificate, in bold.
- Options "अवकाश पर" and "कार्यमुक्त" were removed (v4); old entries load as `--`.
- `CL (वर्तमान)` counts cells set exactly to `CL` within the period
  (`Child Care Leave` is not counted). `कुल CL` = current + previous-period CL.

Fixed in v2: v1 built date keys from UTC, so in IST every key was the previous
calendar day and the 31-day limit actually allowed only 30 days. The stored data was
internally consistent, so v2 migrates old drafts and history entries to the correct
dates on load (`migrateV1Keys`, tested in the IST time zone).
