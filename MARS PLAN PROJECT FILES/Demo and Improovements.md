# 1. ✅ What Was Demoed – Dispatch Module

## A. Ticket Creation Flow (Emergency Call Intake)

* Ability to raise a **new emergency ticket (“call”)** with:
  * Caller details (including option to **leave blank if anonymous/bystander**)
  * Incident details (location, condition, distress indicators)
  * Hospital destination (optional)
  * **Mandatory payment method capture** (cash / medical aid / subscription)

## B. Multi-Patient Capture

* System supports:
  * **Multiple patients per incident**
  * Individual data per patient:
    * Name, age, gender
    * Level of consciousness
    * Symptoms / condition

## C. Dispatching Workflow

* Dispatcher:
  * Selects ambulance + crew
  * Dispatches to incident
* System:
  * Shows ambulance location on map
  * Provides **real-time tracking + GPS tagging of incident location**

## D. Ambulance Team Workflow (Field Side)

* Crew can:
  * Accept job → go on route → arrive on scene
  * Fill medical form:
    * Patient details (pre-populated)
    * Vitals
    * Treatment/medication administered

## E. Timeline + Audit Trail

* Ticket logs:
  * Full timeline of actions
  * Who handled what
  * Destination hospital
  * Incident progression

## F. Transfer Workflow (Non-emergency)

Separate flow for scheduled transfers:

* Capture:
  * Origin and destination hospitals (dropdown)
  * Booking date/time
  * Clinical summary & reason
  * Payment method
  * Requesting doctor + contacts
* Ambulance assignment:
  * Can be done **immediately or on the day of transfer**

# 2. 🔧 Requested Adjustments & Changes

## A. Core Dispatch Improvements (Already Implemented / Highlighted)

These were explicitly addressed in the demo:

* ✅ Payment method made **mandatory**
* ✅ Support for **multiple patients**
* ✅ Additional detail fields for transfers
* ✅ Ability to handle **anonymous callers** without blocking ticket creation

## B. New Requirements / Feedback from MARS Team

### 1. Medical Aid Pre-Authorization

* Need to capture:
  * **Pre-authorization requirement**
  * **Pre-authorization code**
* Especially for:
  * Long-distance transfers or specific medical aid schemes

### 2. Multiple Casualty Handling Simplification

Current:

* Requires entering each patient individually

Requested:

* Ability to:
  * Mark incident as**“Multiple Casualty”**
  * Allow **unknown/estimated number of patients**
* Reason:
  * Not practical to capture full details during emergencies

### 3. Ambulance Recommendation / Intelligence

Requested enhancement:

* System should:
  * Suggest **best ambulance (closest/available)**
  * Use GPS/coordinates for optimization
* Today:
  * Dispatcher manually selects ambulance

### 4. Clinical Decision Support (Vitals Alerts)

Requested:

* Add **visual warnings/alerts** for abnormal vitals:
  * e.g. high temperature, low oxygen levels
* Purpose:
  * Assist crew in making **real-time medical decisions**

### 5. Medical Reporting Approach (Open Question)

Discussion point:

* Clarify:
  * Should medical reports be:
    * Fully digital?
    * Or minimal + supplemented by paper report?
* Not yet finalized

### 6. Hardware / Device Considerations

Raised:

* Need clarity on:
  * Devices for driver
  * Devices for medical team
* Impacts usability in field

# 3. ⚠️ Integration Constraint (Important for Architecture)

* Dispatch **cannot currently happen via Talkdesk**
* Final model:
  * Talkdesk → call intake & recording
  * EMS system → **actual dispatch execution**
* Implication:
  * Dispatchers must use **both systems in parallel**

# 4. 🧠 Executive Takeaway (Your style)

**Where we are:**

* Dispatch module is **functionally complete for core operations**
* Key EMS workflow (call → dispatch → treatment → closure) is working end-to-end

**Where the gaps are:**

* Intelligent automation (ambulance suggestion)
* Emergency realism (multi-casualty simplification)
* Clinical support (vitals alerts)
* Integration UX (Talkdesk split workflow)

**What this means:**

> We’ve solved the **digitization layer**, but not yet the **decision-support + operational optimization layer** — which is where real impact (response time + outcomes) will come from.
