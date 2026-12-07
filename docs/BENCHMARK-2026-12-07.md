# ICP scoring benchmark, 2026-12-07 (engine v4)

Real companies supplied by the Psycray stakeholder as expected moderate-to-high fits, plus four
contrasting companies, scored with the **original default ICP** (version 1: weights 20/15/30/25/10,
baseline 0, no hard requirements). All fresh results come from actual research runs through the
live n8n workflow on 2026-12-07 (Exa + OpenAI); nothing below is estimated. Raw data:
[benchmarks/2026-12-07.json](benchmarks/2026-12-07.json).

## Columns

- **A**: previous result, engine v3 on the evidence saved before this phase.
- **B**: engine v4 rules on the same old evidence (isolates the rule change).
- **C**: engine v4 on fresh research (second v4 pass, after the fixes below).

## Results

| Company | Role | A: previous (v3, old evidence) | B: v4 rules, old evidence | C: v4 rules, fresh research | Coverage | Industry | Size | Digital | Growth | Owner |
|---|---|---|---|---|---|---|---|---|---|---|
| Machines Italia (`machinesitalia.org`) | benchmark | 20 · Needs Review | 20 · Needs Review | **32 · Low Fit** | 75% | 20/20 | 0/15 | 12/30 | 0/25 | 0/10 |
| Law Offices of Tim Henderson (`timhendersonlaw.com`) | benchmark | 25 · Needs Review | 25 · Needs Review | **49 · Low Fit** | 65% | 10/20 | 15/15 | 24/30 | 0/25 | 0/10 |
| Physicians For Weight Loss → Physicians Weight Loss Centers (likely match) (`pwlc.com`) | benchmark | 20 · Low Fit | 17 · Low Fit | **29 · Low Fit** | 75% | 5/20 | 0/15 | 24/30 | 0/25 | 0/10 |
| Medical Network Management (`medicalnetworkmanagement.net`) | benchmark | 5 · Needs Review | 5 · Needs Review | **29 · Low Fit** | 50% | 5/20 | 0/15 | 24/30 | 0/25 | 0/10 |
| SquareStack (`squarestack.com`) | benchmark | 55 · Moderate Fit | 49 · Low Fit | **32 · Low Fit** | 75% | 20/20 | 0/15 | 12/30 | 0/25 | 0/10 |
| Italbooks (`italbooks.com`) | benchmark | 13 · Needs Review | 13 · Needs Review | **33 · Low Fit** | 75% | 5/20 | 0/15 | 24/30 | 3.8/25 | 0/10 |
| SupplyHive (`supplyhive.com`) | benchmark | 65 · Moderate Fit | 62 · Moderate Fit | **62 · Moderate Fit** | 85% | 20/20 | 0/15 | 12/30 | 25/25 | 5/10 |
| Morgan Olson (`morganolson.com`) | benchmark | 58 · Moderate Fit | 55 · Moderate Fit | **57 · Moderate Fit** | 75% | 20/20 | 0/15 | 12/30 | 25/25 | 0/10 |
| AllianceCo (`alliancecousa.com`) | benchmark | 35 · Needs Review | 35 · Needs Review | **48 · Low Fit** | 100% | 20/20 | 10.5/15 | 12/30 | 0/25 | 5/10 |
| Power Construction → POWER (Chicago; likely match) (`powerconstruction.net`) | benchmark | 75 · Moderate Fit | 69 · Moderate Fit | **52 · Low Fit** | 85% | 10/20 | 0/15 | 12/30 | 25/25 | 5/10 |
| NVIDIA (`nvidia.com`) | contrast: very large enterprise | — | — | **62 · Moderate Fit** | 85% | 20/20 | 0/15 | 12/30 | 25/25 | 5/10 |
| Elly's Tacos (`ellystacosbartlett.com`) | contrast: local B2C restaurant | — | — | **12 · Low Fit** | 50% | 0/20 | 0/15 | 12/30 | 0/25 | 0/10 |
| netflix.shop (`netflix.shop`) | contrast: consumer merchandise store | 0 · Needs Review | 0 · Needs Review | **42 · Low Fit** | 85% | 0/20 | 0/15 | 12/30 | 25/25 | 5/10 |
| Zapier (`zapier.com`) | contrast: sells automation | 75 · Moderate Fit | 69 · Moderate Fit | **61 · Moderate Fit** | 85% | 20/20 | 0/15 | 12/30 | 23.8/25 | 5/10 |
| Italian Private Label? (identity unresolved) (`modaprivatelabel.com`) | not re-run | 43 · Low Fit | 40 · Low Fit | **—** | — | — | — | — | — | — |

Contrasts: Elly's Tacos (12) and the consumer store (42) are Low Fit; Zapier, which sells
automation, fell from 75 to 61 because its own product no longer counts as a need for Psycray.
NVIDIA (62) is not separated well; see Finding 1.

## What was wrong (root causes)

**Growth Signals**
1. *Vocabulary too narrow.* Only hiring, funding, expansion, acquisition, partnership and launch
   existed, so leadership changes, investments, new facilities and modernization were dropped or
   forced into the wrong type (Zapier investing in Scalestack became "funding"; Stripe buying
   OpenRouter became OpenRouter "acquisition" growth).
2. *Results skipped.* The classifier used 2 of Morgan Olson's 5 relevant articles.
3. *Search anchored on the name only.* "Medical Network Management" returned five other
   companies; small firms returned only their own pages.
4. *Ruled out:* normalization losses (0 of 11 runs dropped an item), source verification (no
   mismatches), date parsing, the recency window (SquareStack's news really is from 2022–23),
   missing cached fields.

**Digital Opportunity**
1. *Product capabilities counted as needs.* "SquareStack integrates all your business apps"
   (30/30), "Zapier provides no-code automation" (full marks).
2. *No notion of opportunity.* Traditional businesses without a published "need" got 0/30,
   systematically favouring software companies.
3. Found during the first v4 pass: the classifier proposed *website modernisation* for 11 of 14
   companies from page text alone, and a prompt rule did not stop "own product" readings.

## What changed

- **Growth:** 11 types (adds new facility, investment, modernization, leadership change, ownership
  change); each signal has significance (minor ×0.5) and basis (inferred ×0.5); leadership and
  ownership changes are reported as organisational change, not growth. The classifier reviews every
  result; the search includes the domain and returns 8 results.
- **Digital Opportunity:** confirmed need 100% · supported 80% · exploratory 40% · unknown 0.
  Deterministic rules on classified attributes: evidence describing *what they sell* never counts;
  a *general profile* supports at most an exploratory idea; *supported* requires evidence about
  operations or customer experience; website opportunities stay exploratory unless a source
  confirms them. Existing technology is recorded as context only.
- **Explainability:** every criterion stores classification, rule (with the configured numbers),
  attributes, evidence and what is missing; the scorecard shows them under "How this was scored"
  and lists per-criterion contributions when a score changes. Changes are labelled as research,
  configuration or algorithm, built from stored differences.
- **Compatibility:** engine 4.0.0. Older evidence is read conservatively (old "stated" needs count
  as supported, "inferred" as exploratory, labelled "refresh to re-assess"); published versions
  load with the new services and levels. 142 tests pass.

## Findings that rules cannot fix (recommendations)

1. **Company size is unknown for 12 of 14 companies** (15% of the score unassessed for each). Research
   reads the homepage and news; headcounts live on About, LinkedIn or directories. NVIDIA scores
   Moderate mainly because its size is unknown. *Recommend:* a headcount lookup step (Exa search
   for employee counts, or LinkedIn company data).
2. **Project Ownership is unknown or inferred for most** for the same reason (team pages are not
   read). *Recommend:* also extract the About/Team page.
3. **Industry Fit settings, not rules, hold back several benchmark companies:** healthcare and
   nonprofits earn 25%, legal and professional services 50% in the default ICP. If Psycray sees
   them as strong fits, raise them in ICP Studio (a configuration decision, so not changed here).
4. **Construction has no category** and was classified inconsistently (professional services for
   Power, industrial supplier for AllianceCo). *Recommend:* add a construction category with a fit
   level Psycray chooses.
5. **Residual classifier errors, now bounded:** some own-product sentences still arrive as
   exploratory ideas (Zapier, SupplyHive, NVIDIA: 12 of 30 points at most), and a few weak
   "supported" readings remain ("24/7 availability" at Tim Henderson). Parent-company news counted
   for netflix.shop. These cost at most 12–24 points and are visible in each scorecard.
6. **Variation between runs:** Power Construction's IT hiring was read as modernization in one pass
   and not reflected in Digital Opportunity in the other. Scoring is deterministic for the same
   evidence; the AI's reading of fresh research can still vary, and each change is explained.

## Identity

- *Physicians For Weight Loss* → `pwlc.com` (Physicians **Weight Loss Centers**): likely, not certain.
- *Power Construction* → `powerconstruction.net` (Chicago); `powerconstruction.com` is a different company.
- *Italian Private Label* → **unresolved.** `italianprivatelabel.com` exists but blocks automated
  access; `modaprivatelabel.com` (researched earlier) looks like a different business. Not re-run.

## Per-company detail (fresh research, default ICP)


### Machines Italia (`machinesitalia.org`): 32, Low Fit

- **Resolved as:** Machines Italia; own industry: Trade and development agency (agency)
- **Previous → updated (default ICP):** 20 → 32 (first v4 pass: 44); coverage 75%, up to 57 if unknowns were met
- **industry fit** 20/20 (Core industry): Trade and development agency: core target industry
- **company size** 0/15 (unknown): No employee count found
- **digital opportunity** 12/30 (Exploratory opportunity, not a confirmed project): Exploratory opportunity: customer or partner portal, workflow automation. A portal could enhance B2B service delivery and customer engagement.
- **growth signals** 0/25 (No recent signals found): No relevant development in the last 18 months (1 older: latest 2025-03-25)
- **project ownership** 0/10 (unknown): No one identified who would own a technology project
- **Growth signals found:** partnership 2025-03-25: "Machines Italia partners with Xometry to boost visibility of Italian manufacturers across North America."
- **Digital opportunities found:** customer_portal [exploratory, own operations]: "Machines Italia connects Canadian manufacturers with top-tier Italian suppliers."; workflow_automation [exploratory, own operations]: "Machines Italia actively participates in numerous activities and programs."
- **Missing:** Company Size: No employee count found; Project Ownership: No one identified who would own a technology project; Employee count; Revenue; Specific business problems

### Law Offices of Tim Henderson (`timhendersonlaw.com`): 49, Low Fit

- **Resolved as:** Law Office of Timothy Henderson; own industry: Legal services (professional_services)
- **Previous → updated (default ICP):** 25 → 49 (first v4 pass: 34); coverage 65%, up to 84 if unknowns were met
- **industry fit** 10/20 (Partial-fit industry): Legal services: partial fit (50%)
- **company size** 15/15 (Preferred size): 11–50 employees: 10–50 employees
- **digital opportunity** 24/30 (Supported opportunity, not a confirmed project): Supported opportunity: workflow automation. Automating client intake and case management could improve efficiency and client service.
- **growth signals** 0/25 (unknown): No development about this company was found
- **project ownership** 0/10 (unknown): No one identified who would own a technology project
- **Growth signals found:** none about this company
- **Digital opportunities found:** workflow_automation [supported, own operations]: "The firm offers 24/7 availability and free consultations."
- **Missing:** Growth Signals: No development about this company was found; Project Ownership: No one identified who would own a technology project; Exact number of employees; Recent expansions or partnerships; Revenue

### Physicians For Weight Loss → Physicians Weight Loss Centers (likely match) (`pwlc.com`): 29, Low Fit

- **Resolved as:** Physicians Weight Loss Centers® of America, Inc.; own industry: Weight Loss Services (healthcare)
- **Previous → updated (default ICP):** 20 → 29 (first v4 pass: 29); coverage 75%, up to 54 if unknowns were met
- **industry fit** 5/20 (Partial-fit industry): Weight Loss Services: partial fit (25%)
- **company size** 0/15 (unknown): No employee count found
- **digital opportunity** 24/30 (Supported opportunity, not a confirmed project): Supported opportunity: customer or partner portal. A customer portal could enhance the online experience for users completing quizzes and accessing recommendations.
- **growth signals** 0/25 (No recent signals found): No relevant development in the last 18 months (1 older: latest 2023-07-18)
- **project ownership** 0/10 (unknown): No one identified who would own a technology project
- **Growth signals found:** partnership 2023-07-18: "PWLC has partnered with Newregen to offer telemedicine services."
- **Digital opportunities found:** customer_portal [supported, own operations]: "Users complete an intake/quiz to receive a guided recommendation."; workflow_automation [exploratory, own operations]: "Complete a quick quiz to help us understand your lifestyle and preferences."
- **Missing:** Company Size: No employee count found; Project Ownership: No one identified who would own a technology project; Current headquarters location; Exact number of employees; Recent financial performance

### Medical Network Management (`medicalnetworkmanagement.net`): 29, Low Fit

- **Resolved as:** Medical Network Management; own industry: Healthcare (healthcare)
- **Previous → updated (default ICP):** 5 → 29 (first v4 pass: 29); coverage 50%, up to 79 if unknowns were met
- **industry fit** 5/20 (Partial-fit industry): Healthcare: partial fit (25%)
- **company size** 0/15 (unknown): No employee count found
- **digital opportunity** 24/30 (Supported opportunity, not a confirmed project): Supported opportunity: customer or partner portal, workflow automation. A customer portal could streamline appointment scheduling and service access.
- **growth signals** 0/25 (unknown): No development about this company was found
- **project ownership** 0/10 (unknown): No one identified who would own a technology project
- **Growth signals found:** none about this company
- **Digital opportunities found:** customer_portal [supported, own operations]: "Call to schedule appointments and services."; workflow_automation [supported, own operations]: "Arranges doctor appointments within 24–48 hours."
- **Missing:** Company Size: No employee count found; Growth Signals: No development about this company was found; Project Ownership: No one identified who would own a technology project; Employee count; New partnerships or acquisitions; Revenue; Specific expansion plans

### SquareStack (`squarestack.com`): 32, Low Fit

- **Resolved as:** SquareStack; own industry: SaaS (saas)
- **Previous → updated (default ICP):** 55 → 32 (first v4 pass: 44); coverage 75%, up to 57 if unknowns were met
- **industry fit** 20/20 (Core industry): SaaS: core target industry
- **company size** 0/15 (unknown): No employee count found
- **digital opportunity** 12/30 (Exploratory opportunity, not a confirmed project): Exploratory opportunity: system integration. Integrating various business apps into a single platform could benefit from enhanced system integration.
- **growth signals** 0/25 (No recent signals found): No relevant development in the last 18 months (4 older: latest 2023-03-23)
- **project ownership** 0/10 (unknown): No one identified who would own a technology project
- **Growth signals found:** funding 2023-03-23: "Charleston Angel Partners invested in SquareStack to support its growth."; leadership_change 2022-08-20 (minor): "Bill Drohan joined SquareStack to expand partnerships within trade associations."; partnership 2022-03-28 (minor): "SquareStack announced a partnership with G2 to provide access to software reviews."; product_launch 2022-12-01: "SquareStack launched App$Tracker to help SMBs manage app subscriptions."
- **Digital opportunities found:** system_integration [exploratory, own operations]: "SquareStack provides SMB owners with an all-in-one dashboard to organize and access all your apps."
- **Missing:** Company Size: No employee count found; Project Ownership: No one identified who would own a technology project; Exact revenue figures; Specific business challenges; Total number of employees

### Italbooks (`italbooks.com`): 33, Low Fit

- **Resolved as:** Italbooks; own industry: Nonprofit (nonprofit)
- **Previous → updated (default ICP):** 13 → 33 (first v4 pass: 48); coverage 75%, up to 58 if unknowns were met
- **industry fit** 5/20 (Partial-fit industry): Nonprofit: partial fit (25%)
- **company size** 0/15 (unknown): No employee count found
- **digital opportunity** 24/30 (Supported opportunity, not a confirmed project): Supported opportunity: customer or partner portal. A customer portal could enhance user registration and interaction with the platform.
- **growth signals** 3.8/25 (Verified growth signals): Verified growth: partnership (2026-06-03, minor)
- **project ownership** 0/10 (unknown): No one identified who would own a technology project
- **Growth signals found:** partnership 2026-06-03 (minor): "Involvement with the 38th Salone Internazionale del Libro di Torino."; partnership 2026-06-29 (minor): "Italbooks reports Italia’s participation at the ALA Annual Conference & Exhibition 2026."; partnership 2026-11-13 (minor): "ITA Chicago & the Publishing Desk are highlighted at ACTFL Conference & Expo 2026."
- **Digital opportunities found:** customer_portal [supported, own operations]: "Register now to showcase your publications, connect globally, and discover new opportunities."
- **Missing:** Company Size: No employee count found; Project Ownership: No one identified who would own a technology project; Specific details on company expansions, new facilities, investments, acquisitions, partnerships, hiring, leadership changes, or new products.

### SupplyHive (`supplyhive.com`): 62, Moderate Fit

- **Resolved as:** SupplyHive; own industry: Supplier Management Software (saas)
- **Previous → updated (default ICP):** 65 → 62 (first v4 pass: 74); coverage 85%, up to 77 if unknowns were met
- **industry fit** 20/20 (Core industry): Supplier Management Software: core target industry
- **company size** 0/15 (unknown): No employee count found
- **digital opportunity** 12/30 (Exploratory opportunity, not a confirmed project): Exploratory opportunity: system integration, workflow automation. Integrating various data sources could improve supplier insights.
- **growth signals** 25/25 (Verified growth signals): Verified growth: expansion (2026-01-07), hiring (2026-01-12)
- **project ownership** 5/10 (Implied owner): Likely (inferred): product leader
- **Growth signals found:** expansion 2026-01-07: "SupplyHive is expanding globally and hiring for enterprise roles."; funding 2021-07-27: "SupplyHive announced a $2 million seed round."; hiring 2026-01-12: "SupplyHive is hiring an Enterprise Customer Success Manager."
- **Digital opportunities found:** system_integration [exploratory, own operations]: "SupplyHive provides Supplier Performance Management software leveraging AI/ML/NLP."; workflow_automation [exploratory, own operations]: "SupplyHive provides Supplier Performance Management software leveraging AI/ML/NLP."
- **Missing:** Company Size: No employee count found; Exact revenue figures; Specific details on recent partnerships or acquisitions; Total number of employees

### Morgan Olson (`morganolson.com`): 57, Moderate Fit

- **Resolved as:** Morgan Olson; own industry: Manufacturing (manufacturing)
- **Previous → updated (default ICP):** 58 → 57 (first v4 pass: 69); coverage 75%, up to 82 if unknowns were met
- **industry fit** 20/20 (Core industry): Manufacturing: core target industry
- **company size** 0/15 (unknown): No employee count found
- **digital opportunity** 12/30 (Exploratory opportunity, not a confirmed project): Exploratory opportunity: system integration, workflow automation. Integrating systems could streamline operations and improve service delivery.
- **growth signals** 25/25 (Verified growth signals): Verified growth: new facility (2026-03-05), partnership (2026-03-11), new product or service (2026-05-07)
- **project ownership** 0/10 (unknown): No one identified who would own a technology project
- **Growth signals found:** new_facility 2026-03-05: "Morgan Olson's manufacturing facility in Pittsylvania County was sold."; partnership 2026-03-11: "Model 1 Commercial Vehicles expands its portfolio with Morgan Olson's Kestrel."; product_launch 2026-05-07: "Morgan Olson expanded into the Class 2 market with the Kestrel."
- **Digital opportunities found:** system_integration [exploratory, own operations]: "Morgan Olson collaborates with industry-leading alternative fuel powertrain chassis manufacturers."; workflow_automation [exploratory, own operations]: "Morgan Olson offers customizable solutions and collaborates with industry-leading manufacturers."
- **Missing:** Company Size: No employee count found; Project Ownership: No one identified who would own a technology project; Exact revenue figures; Specific details on future product launches; Total number of employees

### AllianceCo (`alliancecousa.com`): 48, Low Fit

- **Resolved as:** Alliance Companies, Inc.; own industry: Construction (industrial_supplier)
- **Previous → updated (default ICP):** 35 → 48 (first v4 pass: 57); coverage 100%, up to 48 if unknowns were met
- **industry fit** 20/20 (Core industry): Construction: core target industry
- **company size** 10.5/15 (Acceptable size): 51–200 employees: 51–250 employees (70%)
- **digital opportunity** 12/30 (Exploratory opportunity, not a confirmed project): Exploratory opportunity: internal dashboards, workflow automation. Dashboards could enhance visibility into project progress and resource allocation.
- **growth signals** 0/25 (No recent signals found): No relevant development in the last 18 months (2 older: latest 2023-03-13)
- **project ownership** 5/10 (Implied owner): Likely (inferred): operations leader
- **Growth signals found:** leadership_change 2023-03-13 (minor): "Nathalie Fisher was appointed as Sales/Marketing Director."; new_facility 2017-08-31: "Alliance Companies, Inc. announces exciting growth and a move to a new facility this summer."
- **Digital opportunities found:** internal_dashboards [exploratory, own operations]: "Alliance Companies, Inc. is a full-service contractor focused on drywall, rough carpentry, acoustical ceilings, and door/hardware."; workflow_automation [exploratory, own operations]: "Alliance Companies, Inc. is a full-service contractor focused on drywall, rough carpentry, acoustical ceilings, and door/hardware."
- **Missing:** Details on any recent expansions or acquisitions; Exact revenue figures; Total number of employees

### Power Construction → POWER (Chicago; likely match) (`powerconstruction.net`): 52, Low Fit

- **Resolved as:** Power; own industry: Commercial Construction (professional_services)
- **Previous → updated (default ICP):** 75 → 52 (first v4 pass: 57); coverage 85%, up to 67 if unknowns were met
- **industry fit** 10/20 (Partial-fit industry): Commercial Construction: partial fit (50%)
- **company size** 0/15 (unknown): No employee count found
- **digital opportunity** 12/30 (Exploratory opportunity, not a confirmed project): Exploratory opportunity: system integration, workflow automation. Integrating systems could enhance efficiency in managing diverse construction projects.
- **growth signals** 25/25 (Verified growth signals): Verified growth: acquisition (as buyer) (undated), expansion (undated), operational modernisation (2026-10-06), partnership (undated)
- **project ownership** 5/10 (Implied owner): Likely (inferred): operations leader
- **Growth signals found:** acquisition undated: "United Insulated Structures joined Power Construction as a wholly-owned division in 2020."; expansion undated: "Power Construction is developing a residential project in Bozeman, Montana."; modernization 2026-10-06: "Power Construction is involved in a major data center modernization project in Chicago."; partnership undated: "Power Construction won its first federal project through a joint venture with BlindermanPower."
- **Digital opportunities found:** system_integration [exploratory, own operations]: "Creating the foundations for tomorrow’s technology to thrive."; workflow_automation [exploratory, own operations]: "Our teams thrive in environments where the work is sophisticated, the expectations are high."
- **Missing:** Company Size: No employee count found; Exact revenue figures; Specific details on future expansion plans; Total number of employees

### NVIDIA (`nvidia.com`): 62, Moderate Fit

- **Resolved as:** NVIDIA; own industry: Artificial Intelligence Computing (manufacturing)
- **Previous → updated (default ICP):** no evidence-based score → 62 (first v4 pass: 62); coverage 85%, up to 77 if unknowns were met
- **industry fit** 20/20 (Core industry): Artificial Intelligence Computing: core target industry
- **company size** 0/15 (unknown): No employee count found
- **digital opportunity** 12/30 (Exploratory opportunity, not a confirmed project): Exploratory opportunity: system integration. Integrating various AI and computing platforms could streamline operations.
- **growth signals** 25/25 (Verified growth signals): Verified growth: acquisition (as buyer) (2026-09-03), expansion (2026-12-01), operational modernisation (2026-11-30)
- **project ownership** 5/10 (Implied owner): Likely (inferred): technical leader
- **Growth signals found:** acquisition 2026-09-03: "NVIDIA to acquire Hugging Face for $12.93 billion."; expansion 2026-12-01: "NVIDIA and partners are expanding U.S. manufacturing and infrastructure."; modernization 2026-11-30: "NVIDIA announces expanded national security and export controls compliance programs."
- **Digital opportunities found:** system_integration [exploratory, own operations]: "NVIDIA offers a wide range of products and services including cloud services, data center solutions, and gaming graphics cards."
- **Missing:** Company Size: No employee count found; Current revenue figures; Exact headquarters locations; Total number of employees

### Elly's Tacos (`ellystacosbartlett.com`): 12, Low Fit

- **Resolved as:** Elly's Mexican Tacos; own industry: Restaurants (retail_consumer)
- **Previous → updated (default ICP):** no evidence-based score → 12 (first v4 pass: 24); coverage 50%, up to 62 if unknowns were met
- **industry fit** 0/20 (Not a target industry): Restaurants: not a target industry
- **company size** 0/15 (unknown): No employee count found
- **digital opportunity** 12/30 (Exploratory opportunity, not a confirmed project): Exploratory opportunity: website modernisation. Improving the website could enhance customer engagement and streamline online ordering.
- **growth signals** 0/25 (unknown): No development about this company was found
- **project ownership** 0/10 (unknown): No one identified who would own a technology project
- **Growth signals found:** none about this company
- **Digital opportunities found:** website_modernization [exploratory, own operations]: "The restaurant may not have a strong online presence."
- **Missing:** Company Size: No employee count found; Growth Signals: No development about this company was found; Project Ownership: No one identified who would own a technology project; Acquisitions; Expansion plans; Hiring; Investments; Leadership changes; New facilities; New products; Partnerships; Value proposition

### netflix.shop (`netflix.shop`): 42, Low Fit

- **Resolved as:** Netflix, Inc.; own industry: Retail & Consumer Goods (retail_consumer)
- **Previous → updated (default ICP):** 0 → 42 (first v4 pass: 49); coverage 85%, up to 57 if unknowns were met
- **industry fit** 0/20 (Not a target industry): Retail & Consumer Goods: not a target industry
- **company size** 0/15 (unknown): No employee count found
- **digital opportunity** 12/30 (Exploratory opportunity, not a confirmed project): Exploratory opportunity: workflow automation. Automating order processing and inventory management could enhance operational efficiency.
- **growth signals** 25/25 (Verified growth signals): Verified growth: expansion (2026-05-30), new facility (2026-11-19). Organisational change: leadership change (2026-11-05)
- **project ownership** 5/10 (Implied owner): Likely (inferred): operations leader
- **Growth signals found:** expansion 2026-05-30: "Netflix expands consumer products with new partnerships and a strong growth outlook."; leadership_change 2026-11-05: "Netflix hired Roberto Stanichi to lead Consumer Products and Experiences."; new_facility 2026-11-19: "Netflix purchased the former Fort Monmouth site to build a production facility."
- **Digital opportunities found:** workflow_automation [exploratory, own operations]: "Netflix is expanding its consumer products business through new partnerships."
- **Missing:** Company Size: No employee count found; Exact headquarters location for Netflix's merchandising operations.; Specific technologies used on the netflix.shop domain.

### Zapier (`zapier.com`): 61, Moderate Fit

- **Resolved as:** Zapier; own industry: SaaS (saas)
- **Previous → updated (default ICP):** 75 → 61 (first v4 pass: 55); coverage 85%, up to 76 if unknowns were met
- **industry fit** 20/20 (Core industry): SaaS: core target industry
- **company size** 0/15 (unknown): No employee count found
- **digital opportunity** 12/30 (Exploratory opportunity, not a confirmed project): Exploratory opportunity: workflow automation. Exploring further workflow automation could enhance internal efficiencies.
- **growth signals** 23.8/25 (Verified growth signals): Verified growth: acquisition (as buyer) (undated), partnership (2026-06-17, minor), new product or service (2026-12-01). Organisational change: leadership change (2025-10-30)
- **project ownership** 5/10 (Implied owner): Likely (inferred): technical leader
- **Growth signals found:** acquisition undated: "Zapier acquired NoCodeOps."; leadership_change 2025-10-30: "Zapier appoints first-ever AI Transformation Officer."; partnership 2026-06-17 (minor): "WEX FSM announces a formal partnership with Zapier."; product_launch 2026-12-01: "Zapier opens public beta of Zaps built and maintained by AI agents."
- **Digital opportunities found:** workflow_automation [exploratory, own operations]: "Zapier is a leading automation company offering AI-powered automation across over 10,000 apps."
- **Missing:** Company Size: No employee count found; Detected technologies; Headquarters locations
